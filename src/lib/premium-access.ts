import crypto from 'node:crypto';
import { findGameBySlug } from '@/data/games.data';
import { AccountModel, type CachedSubscription } from '@/models/account.model';
import { getServerSessionUser, type ServerSessionUser } from '@/lib/session';

const FREE_PLAY_COOKIE_NAME = 'skyplay_free_play';
const FREE_PLAY_TTL_SECONDS = 60 * 60 * 2;

const EXCLUSIVE_PC_PATH_PREFIXES: Array<{ prefix: string; slug: string }> = [
    { prefix: '/games/gtasan/', slug: 'san-andreas' },
    { prefix: '/games/gta4/', slug: 'gta4' },
    { prefix: '/games/pes/', slug: 'pes-2011' },
    { prefix: '/eaglercraft/', slug: 'minecraft' },
    { prefix: '/revc/', slug: 'vice-city' },
    { prefix: '/vc-data/', slug: 'vice-city' },
    { prefix: '/gta3sky/', slug: 'gta3' },
    { prefix: '/gta3-assets/', slug: 'gta3' },
];

function getFreePlaySecret(): string {
    const secret = process.env.BETTER_AUTH_SECRET?.trim();
    if (secret && secret.length >= 32) {
        return secret;
    }
    if (process.env.NODE_ENV === 'production') {
        throw new Error('BETTER_AUTH_SECRET wajib diisi minimal 32 karakter di lingkungan production.');
    }
    return secret && secret.length > 0
        ? secret
        : 'dev-only-insecure-secret-change-in-production-32ch';
}

function signFreePlayPayload(payload: string): string {
    return crypto
        .createHmac('sha256', getFreePlaySecret())
        .update(payload)
        .digest('base64url');
}

function parseCookieValue(cookieHeader: string | null, name: string): string | undefined {
    if (!cookieHeader) {
        return undefined;
    }
    const pairs = cookieHeader.split(';');
    for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1) {
            continue;
        }
        const key = pair.slice(0, idx).trim();
        if (key === name) {
            return pair.slice(idx + 1).trim();
        }
    }
    return undefined;
}

export function createFreePlayCookieHeader(slug: string): string {
    const normalizedSlug = slug.trim().toLowerCase();
    const expiresAt = Math.floor(Date.now() / 1000) + FREE_PLAY_TTL_SECONDS;
    const payload = `${normalizedSlug}:${expiresAt}`;
    const signature = signFreePlayPayload(payload);
    const token = `${payload}.${signature}`;
    const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return `${FREE_PLAY_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${FREE_PLAY_TTL_SECONDS}${secureFlag}`;
}

export function verifyFreePlayCookie(request: Request): string | undefined {
    const raw = parseCookieValue(request.headers.get('cookie'), FREE_PLAY_COOKIE_NAME);
    if (!raw) {
        return undefined;
    }
    let decoded: string;
    try {
        decoded = decodeURIComponent(raw);
    } catch {
        return undefined;
    }
    const dotIndex = decoded.lastIndexOf('.');
    if (dotIndex <= 0) {
        return undefined;
    }
    const payload = decoded.slice(0, dotIndex);
    const signature = decoded.slice(dotIndex + 1);
    const expected = signFreePlayPayload(payload);

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return undefined;
    }

    const colonIndex = payload.lastIndexOf(':');
    if (colonIndex <= 0) {
        return undefined;
    }
    const slug = payload.slice(0, colonIndex).trim().toLowerCase();
    const expiresAt = Number.parseInt(payload.slice(colonIndex + 1), 10);
    if (!slug || !Number.isFinite(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
        return undefined;
    }

    return slug;
}

export function isFreeAssetAllowedForGame(targetPath: string, slug: string): boolean {
    const game = findGameBySlug(slug);
    if (!game || !game.runtimeType || !game.runtimeId) {
        return false;
    }

    const lowerPath = targetPath.toLowerCase();

    for (const rule of EXCLUSIVE_PC_PATH_PREFIXES) {
        if (lowerPath.startsWith(rule.prefix)) {
            return game.slug === rule.slug;
        }
    }

    if (lowerPath.startsWith('/flash/swf/')) {
        if (game.runtimeType !== 'flash') {
            return false;
        }
        const expectedSwf = `/flash/swf/${game.runtimeId.toLowerCase()}.swf`;
        let decodedPath = lowerPath;
        try {
            decodedPath = decodeURIComponent(lowerPath);
        } catch {
            // Keep raw lowerPath
        }
        return decodedPath === expectedSwf;
    }

    if (lowerPath.startsWith('/flash/')) {
        return game.runtimeType === 'flash';
    }

    if (lowerPath.startsWith('/emulation/roms/')) {
        if (game.runtimeType !== 'retro') {
            return false;
        }
        const expectedRom = `/emulation/roms/${game.runtimeId.toLowerCase()}.zip`;
        let decodedPath = lowerPath;
        try {
            decodedPath = decodeURIComponent(lowerPath);
        } catch {
            // Keep raw lowerPath
        }
        return decodedPath === expectedRom;
    }

    if (lowerPath.startsWith('/emulation/')) {
        return game.runtimeType === 'retro';
    }

    return game.runtimeType === 'pc';
}

export type PremiumBlockReason = 'unauthenticated' | 'subscription_required';

export type PremiumAccessResult =
    | {
          allowed: true;
          user: ServerSessionUser;
          isAdmin: boolean;
          subscription?: CachedSubscription;
      }
    | {
          allowed: false;
          reason: PremiumBlockReason;
          user?: ServerSessionUser;
      };

export async function checkPremiumAccess(): Promise<PremiumAccessResult> {
    const user = await getServerSessionUser();
    if (!user) {
        return { allowed: false, reason: 'unauthenticated' };
    }

    if (user.role === 'ADMIN') {
        return { allowed: true, user, isAdmin: true };
    }

    const subscription = await AccountModel.getActiveSubscription(user.id);
    if (subscription && new Date(subscription.endsAt).getTime() > Date.now()) {
        return { allowed: true, user, isAdmin: false, subscription };
    }

    return { allowed: false, reason: 'subscription_required', user };
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function buildPremiumBlockedHtml(
    reason: PremiumBlockReason,
    gameTitle?: string,
): Response {
    const isUnauthenticated = reason === 'unauthenticated';
    const status = isUnauthenticated ? 401 : 403;
    const heading = isUnauthenticated
        ? 'Login untuk Bermain'
        : 'Akses Khusus SkyPlay Premium';
    const safeTitle = gameTitle ? escapeHtml(gameTitle) : 'game ini';
    const description = isUnauthenticated
        ? `Silakan masuk ke akun SkyPlay kamu dan aktifkan paket Premium untuk memainkan ${safeTitle}.`
        : `Akun kamu belum memiliki paket SkyPlay Premium aktif. Aktifkan paket Harian, Mingguan, atau Bulanan untuk memainkan ${safeTitle}.`;
    const primaryHref = isUnauthenticated ? '/login?redirect=/pricing' : '/pricing';
    const primaryLabel = isUnauthenticated ? 'Masuk ke Akun' : 'Lihat Paket Premium';

    const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading} — SkyPlay Cloud</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #050811;
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .card {
    max-width: 440px;
    margin: 24px;
    padding: 32px;
    border: 1px solid rgba(56, 189, 248, 0.35);
    background: #0b1222;
    text-align: center;
  }
  .eyebrow {
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #38bdf8;
  }
  h1 {
    margin: 12px 0 0;
    font-size: 22px;
    line-height: 1.25;
    color: #ffffff;
  }
  p {
    margin: 12px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: #94a3b8;
  }
  .actions {
    margin-top: 24px;
    display: flex;
    gap: 10px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 42px;
    padding: 0 20px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-decoration: none;
  }
  .btn-primary {
    background: #38bdf8;
    color: #050811;
  }
  .btn-outline {
    border: 1px solid rgba(148, 163, 184, 0.35);
    color: #e2e8f0;
  }
</style>
</head>
<body>
  <div class="card">
    <p class="eyebrow">SKYPLAY PREMIUM REQUIRED</p>
    <h1>${heading}</h1>
    <p>${description}</p>
    <div class="actions">
      <a class="btn btn-primary" href="${primaryHref}" target="_top">${primaryLabel}</a>
      <a class="btn btn-outline" href="/games" target="_top">Kembali ke Katalog</a>
    </div>
  </div>
</body>
</html>`;

    return new Response(html, {
        status,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, private',
        },
    });
}

export function buildPremiumBlockedAssetResponse(reason: PremiumBlockReason): Response {
    const isUnauthenticated = reason === 'unauthenticated';
    return new Response(
        JSON.stringify({
            error: isUnauthenticated
                ? 'Authentication required to access SkyPlay game runtime.'
                : 'Active SkyPlay Premium subscription required.',
            code: isUnauthenticated ? 'UNAUTHORIZED' : 'PREMIUM_REQUIRED',
        }),
        {
            status: isUnauthenticated ? 401 : 403,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store, private',
            },
        },
    );
}
