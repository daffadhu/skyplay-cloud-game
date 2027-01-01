import { handleArcadeProxy } from '@/lib/arcade-proxy';
import { isFreeGameTier } from '@/lib/game-slug';
import { getPublishedGames } from '@/lib/games';
import {
    buildPremiumBlockedAssetResponse,
    buildPremiumBlockedHtml,
    checkPremiumAccess,
    isFreeAssetAllowedForGame,
    verifyFreePlayCookie,
} from '@/lib/premium-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handleRequest(
    request: Request,
    context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
    const { path: segments } = await context.params;
    const rawPathname = new URL(request.url).pathname;
    const trailingSlash = rawPathname.endsWith('/') && segments.length > 0 ? '/' : '';
    const targetPath = `/${segments.join('/')}${trailingSlash}`;

    const access = await checkPremiumAccess();
    if (!access.allowed) {
        const freeSlug = verifyFreePlayCookie(request);
        let allowedViaFreeGame = false;

        if (freeSlug && isFreeAssetAllowedForGame(targetPath, freeSlug)) {
            const { games } = await getPublishedGames();
            const freeGame = games.find((item) => item.slug === freeSlug);
            allowedViaFreeGame = Boolean(freeGame && isFreeGameTier(freeGame.tier));
        }

        if (!allowedViaFreeGame) {
            const accept = request.headers.get('accept') ?? '';
            if (accept.includes('text/html')) {
                return buildPremiumBlockedHtml(access.reason);
            }
            return buildPremiumBlockedAssetResponse(access.reason);
        }
    }

    return handleArcadeProxy(request, targetPath);
}

export async function GET(
    request: Request,
    context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
    return handleRequest(request, context);
}

export async function HEAD(
    request: Request,
    context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
    return handleRequest(request, context);
}
