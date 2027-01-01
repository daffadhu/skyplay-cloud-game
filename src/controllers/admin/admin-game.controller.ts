import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { invalidateGameCaches } from '@/lib/games';
import { buildSteamAssetUrls, slugifyGameTitle, validateGameSlug } from '@/lib/game-slug';
import { createGameSchema, GameModel, updateGameSchema } from '@/models/game.model';

export const AdminGameController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const { searchParams } = new URL(request.url);
        const result = await GameModel.listForAdmin({
            query: searchParams.get('q')?.trim() ?? '',
            status: searchParams.get('status')?.trim().toLowerCase() ?? 'all',
            section: searchParams.get('section')?.trim().toLowerCase() ?? 'all',
            genre: searchParams.get('genre')?.trim() ?? 'all',
        });

        return NextResponse.json(result);
    },

    async getById(id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const game = await GameModel.findById(id);
        if (!game) {
            return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
        }

        return NextResponse.json({ game });
    },

    async checkSlug(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const { searchParams } = new URL(request.url);
        const slug = (searchParams.get('slug') ?? '').trim().toLowerCase();
        const excludeId = searchParams.get('excludeId')?.trim();

        const validationError = validateGameSlug(slug);
        if (validationError) {
            return NextResponse.json({ available: false, slug, reason: validationError });
        }

        const existing = await GameModel.findBySlug(slug);
        if (existing && existing.id !== excludeId) {
            return NextResponse.json({
                available: false,
                slug,
                reason: `Sudah dipakai oleh "${existing.title}".`,
            });
        }

        return NextResponse.json({ available: true, slug });
    },

    async create(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = createGameSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        const data = parsed.data;
        const resolvedSlug = (data.slug && data.slug.length > 0 ? data.slug : slugifyGameTitle(data.title)).toLowerCase();
        const slugError = validateGameSlug(resolvedSlug);
        if (slugError) {
            return NextResponse.json({ error: slugError }, { status: 400 });
        }

        const existingSlug = await GameModel.findBySlug(resolvedSlug);
        if (existingSlug) {
            return NextResponse.json(
                { error: `Slug "${resolvedSlug}" sudah dipakai game "${existingSlug.title}".` },
                { status: 409 },
            );
        }

        const steamDefaults = data.steamAppId ? buildSteamAssetUrls(data.steamAppId) : undefined;
        const heroImage = data.heroImage ?? steamDefaults?.heroImage;
        const headerImage = data.headerImage ?? steamDefaults?.headerImage;
        const coverImage = data.coverImage ?? steamDefaults?.coverImage;
        const gameplayImage = data.gameplayImage ?? steamDefaults?.gameplayImage;

        if (!heroImage || !headerImage || !coverImage || !gameplayImage) {
            return NextResponse.json(
                { error: 'URL gambar (hero, header, cover, gameplay) wajib diisi atau gunakan Steam App ID untuk auto-fill.' },
                { status: 400 },
            );
        }

        const created = await GameModel.createWithRedirectCleanup({
            slug: resolvedSlug,
            data,
            heroImage,
            headerImage,
            coverImage,
            gameplayImage,
        });

        await invalidateGameCaches([created.slug]);
        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'GAME_CREATE',
            targetType: 'game',
            targetId: created.id,
            metadata: {
                slug: created.slug,
                title: created.title,
                tier: created.tier,
                isPublished: created.isPublished,
                sections: created.sections,
            },
            request,
        });

        return NextResponse.json({ ok: true, game: created }, { status: 201 });
    },

    async update(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = updateGameSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        const existing = await GameModel.findById(id);
        if (!existing) {
            return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
        }

        const data = parsed.data;
        const nextSlug = data.slug !== undefined ? data.slug.trim().toLowerCase() : existing.slug;
        const slugChanged = nextSlug !== existing.slug;

        if (slugChanged) {
            const slugError = validateGameSlug(nextSlug);
            if (slugError) {
                return NextResponse.json({ error: slugError }, { status: 400 });
            }
            const conflict = await GameModel.findBySlug(nextSlug);
            if (conflict && conflict.id !== existing.id) {
                return NextResponse.json(
                    { error: `Slug "${nextSlug}" sudah dipakai game "${conflict.title}".` },
                    { status: 409 },
                );
            }
        }

        const result = await GameModel.updateWithSlugSync({ existing, data, nextSlug, slugChanged });
        await invalidateGameCaches(slugChanged ? [existing.slug, result.updated.slug] : [result.updated.slug]);

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: slugChanged ? 'GAME_SLUG_CHANGE' : 'GAME_UPDATE',
            targetType: 'game',
            targetId: result.updated.id,
            metadata: {
                before: {
                    slug: existing.slug,
                    title: existing.title,
                    tier: existing.tier,
                    isPublished: existing.isPublished,
                    sections: existing.sections,
                    sortOrder: existing.sortOrder,
                },
                after: {
                    slug: result.updated.slug,
                    title: result.updated.title,
                    tier: result.updated.tier,
                    isPublished: result.updated.isPublished,
                    sections: result.updated.sections,
                    sortOrder: result.updated.sortOrder,
                },
                slugSync: slugChanged
                    ? { syncedFavorites: result.syncedFavorites, syncedRecents: result.syncedRecents }
                    : undefined,
            },
            request,
        });

        return NextResponse.json({
            ok: true,
            game: result.updated,
            slugChanged,
            syncedFavorites: result.syncedFavorites,
            syncedRecents: result.syncedRecents,
        });
    },

    async remove(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const existing = await GameModel.findById(id);
        if (!existing) {
            return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
        }

        const removed = await GameModel.deleteCascade(existing);
        await invalidateGameCaches([existing.slug, ...existing.previousSlugs]);

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'GAME_DELETE',
            targetType: 'game',
            targetId: existing.id,
            metadata: {
                slug: existing.slug,
                title: existing.title,
                deletedFavorites: removed.deletedFavorites,
                deletedRecents: removed.deletedRecents,
            },
            request,
        });

        return NextResponse.json({
            ok: true,
            deletedSlug: existing.slug,
            deletedFavorites: removed.deletedFavorites,
            deletedRecents: removed.deletedRecents,
        });
    },
};
