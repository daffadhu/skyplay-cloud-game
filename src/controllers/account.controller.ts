import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { getServerSessionUser } from '@/lib/session';
import { AccountModel, gameSlugSchema, sessionPreferenceSchema } from '@/models/account.model';

const MAX_FAVORITES_PER_USER = 200;

export const AccountController = {
    async getProfile(): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [subscription, favorites, recentGames, sessionPreference] =
            await AccountModel.getProfileRelations(user.id);

        return NextResponse.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                image: user.image,
                role: user.role,
                planLabel: subscription ? subscription.planName : 'No active plan',
            },
            subscription: subscription ?? undefined,
            favoriteSlugs: favorites.map((item) => item.gameSlug),
            recentSlugs: recentGames.map((item) => item.gameSlug),
            sessionPreference: sessionPreference ?? undefined,
        });
    },

    async addFavorite(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rate = await checkRateLimit('account:favorites', user.id, 60, 60);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const parsed = gameSlugSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
        }

        const currentCount = await AccountModel.countFavorites(user.id);
        if (currentCount >= MAX_FAVORITES_PER_USER) {
            return NextResponse.json(
                { error: `Batas maksimal ${MAX_FAVORITES_PER_USER} game favorit tercapai.` },
                { status: 400 },
            );
        }

        await AccountModel.addFavorite(user.id, parsed.data.slug);
        return NextResponse.json({ ok: true, slug: parsed.data.slug }, { status: 201 });
    },

    async removeFavorite(slug: string): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rate = await checkRateLimit('account:favorites', user.id, 60, 60);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let normalizedSlug: string;
        try {
            normalizedSlug = decodeURIComponent(slug).trim();
        } catch {
            return NextResponse.json({ error: 'Invalid game slug encoding' }, { status: 400 });
        }

        if (!normalizedSlug || normalizedSlug.length > 120) {
            return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
        }

        await AccountModel.removeFavorite(user.id, normalizedSlug);
        return NextResponse.json({ ok: true, slug: normalizedSlug });
    },

    async recordRecent(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rate = await checkRateLimit('account:recent', user.id, 60, 60);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const parsed = gameSlugSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
        }

        await AccountModel.recordRecentGame(user.id, parsed.data.slug);
        return NextResponse.json({ ok: true, slug: parsed.data.slug });
    },

    async getSessionPreference(): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const preference = await AccountModel.getSessionPreference(user.id);
        return NextResponse.json({ preference });
    },

    async updateSessionPreference(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rate = await checkRateLimit('account:preferences', user.id, 30, 60);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const parsed = sessionPreferenceSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: 'Invalid session preference payload', details: parsed.error.flatten() },
                { status: 400 },
            );
        }

        const saved = await AccountModel.upsertSessionPreference(user.id, parsed.data);
        return NextResponse.json({ preference: saved });
    },
};
