'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    buildSteamAssetUrls,
    normalizeGameTier,
    slugifyGameTitle,
    validateGameSlug,
    type GameSection,
} from '@/lib/game-slug';
import type { GameGenre } from '@/data/games.data';
import {
    createEmptyGameForm,
    gameToFormState,
    type AdminGameRecord,
    type GameFormState,
    type GamesSummary,
    type SlugCheckState,
    type StatusTab,
} from './admin-games.types';

export function useAdminGamesController() {
    const [games, setGames] = useState<AdminGameRecord[]>([]);
    const [summary, setSummary] = useState<GamesSummary>({
        total: 0,
        published: 0,
        draft: 0,
        heroFeatured: 0,
    });
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);

    const [searchQuery, setSearchQuery] = useState('');
    const [statusTab, setStatusTab] = useState<StatusTab>('Semua');
    const [sectionFilter, setSectionFilter] = useState<'all' | GameSection>('all');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [panelMode, setPanelMode] = useState<'closed' | 'create' | 'edit'>('closed');
    const [editingGame, setEditingGame] = useState<AdminGameRecord | undefined>(undefined);
    const [form, setForm] = useState<GameFormState>(() => createEmptyGameForm(1));
    const [slugCheck, setSlugCheck] = useState<SlugCheckState>({ checking: false });

    const [deletingGame, setDeletingGame] = useState<AdminGameRecord | undefined>(undefined);
    const [deleteConfirmSlug, setDeleteConfirmSlug] = useState('');
    const [copiedSlug, setCopiedSlug] = useState<string | undefined>(undefined);

    const loadGames = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (searchQuery.trim().length > 0) {
                params.set('q', searchQuery.trim());
            }
            if (statusTab === 'Published') {
                params.set('status', 'published');
            }
            if (statusTab === 'Draft') {
                params.set('status', 'draft');
            }
            if (sectionFilter !== 'all') {
                params.set('section', sectionFilter);
            }

            const queryString = params.toString();
            const response = await fetch(`/api/admin/games${queryString ? `?${queryString}` : ''}`, {
                cache: 'no-store',
            });
            const json = (await response.json()) as {
                games?: AdminGameRecord[];
                summary?: GamesSummary;
                error?: string;
            };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat katalog game.');
            }
            setGames(json.games ?? []);
            if (json.summary) {
                setSummary(json.summary);
            }
            setPage(1);
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat katalog game.',
            });
        } finally {
            setLoading(false);
        }
    }, [searchQuery, statusTab, sectionFilter]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void loadGames();
        }, 180);
        return () => window.clearTimeout(timer);
    }, [loadGames]);

    useEffect(() => {
        if (panelMode === 'closed') {
            return;
        }
        const normalized = form.slug.trim().toLowerCase();
        if (!normalized) {
            return;
        }
        const localError = validateGameSlug(normalized);
        if (localError) {
            return;
        }
        if (panelMode === 'edit' && editingGame && normalized === editingGame.slug) {
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            setSlugCheck({ checking: true });
            try {
                const params = new URLSearchParams({ slug: normalized });
                if (editingGame?.id) {
                    params.set('excludeId', editingGame.id);
                }
                const response = await fetch(`/api/admin/games/check-slug?${params.toString()}`, {
                    cache: 'no-store',
                });
                const json = (await response.json()) as { available?: boolean; reason?: string };
                if (!cancelled) {
                    setSlugCheck({
                        checking: false,
                        available: Boolean(json.available),
                        reason: json.reason,
                    });
                }
            } catch {
                if (!cancelled) {
                    setSlugCheck({ checking: false, available: undefined });
                }
            }
        }, 280);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [form.slug, panelMode, editingGame]);

    const derivedSlugCheck = useMemo<SlugCheckState>(() => {
        if (panelMode === 'closed') {
            return { checking: false };
        }
        const normalized = form.slug.trim().toLowerCase();
        if (!normalized) {
            return { checking: false, available: undefined, reason: undefined };
        }
        const localError = validateGameSlug(normalized);
        if (localError) {
            return { checking: false, available: false, reason: localError };
        }
        if (panelMode === 'edit' && editingGame && normalized === editingGame.slug) {
            return { checking: false, available: true, reason: 'Slug saat ini.' };
        }
        return slugCheck;
    }, [panelMode, form.slug, editingGame, slugCheck]);

    function openCreatePanel(): void {
        setDeletingGame(undefined);
        setEditingGame(undefined);
        setForm(createEmptyGameForm(summary.total + 1));
        setSlugCheck({ checking: false });
        setPanelMode('create');
    }

    function openEditPanel(game: AdminGameRecord): void {
        setDeletingGame(undefined);
        setEditingGame(game);
        setForm(gameToFormState(game));
        setSlugCheck({ checking: false, available: true, reason: 'Slug saat ini.' });
        setPanelMode('edit');
    }

    function closeFormPanel(): void {
        setPanelMode('closed');
        setEditingGame(undefined);
    }

    function openDeletePanel(game: AdminGameRecord): void {
        closeFormPanel();
        setDeletingGame(game);
        setDeleteConfirmSlug('');
    }

    function closeDeletePanel(): void {
        setDeletingGame(undefined);
        setDeleteConfirmSlug('');
    }

    function handleTitleChange(value: string): void {
        setForm((prev) => ({
            ...prev,
            title: value,
            slug: prev.autoSlug ? slugifyGameTitle(value) : prev.slug,
        }));
    }

    function handleSlugChange(value: string): void {
        const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
        setForm((prev) => ({ ...prev, slug: cleaned, autoSlug: false }));
    }

    function handleToggleAutoSlug(): void {
        setForm((prev) => {
            const nextAuto = !prev.autoSlug;
            return {
                ...prev,
                autoSlug: nextAuto,
                slug: nextAuto ? slugifyGameTitle(prev.title) : prev.slug,
            };
        });
    }

    function handleAutoFillSteam(): void {
        const appId = Number.parseInt(form.steamAppId.trim(), 10);
        if (!Number.isFinite(appId) || appId <= 0) {
            setFeedback({
                type: 'err',
                text: 'Masukkan Steam App ID yang valid terlebih dahulu (contoh: 1245620).',
            });
            return;
        }
        const urls = buildSteamAssetUrls(appId);
        setForm((prev) => ({
            ...prev,
            heroImage: urls.heroImage,
            headerImage: urls.headerImage,
            coverImage: urls.coverImage,
            gameplayImage: urls.gameplayImage,
        }));
        setFeedback({
            type: 'ok',
            text: `URL gambar Steam CDN untuk App ID ${appId} berhasil diisi otomatis.`,
        });
    }

    function toggleGenre(genre: GameGenre): void {
        setForm((prev) => {
            const exists = prev.genres.includes(genre);
            return {
                ...prev,
                genres: exists ? prev.genres.filter((item) => item !== genre) : [...prev.genres, genre],
            };
        });
    }

    function toggleSection(section: GameSection): void {
        setForm((prev) => {
            const exists = prev.sections.includes(section);
            return {
                ...prev,
                sections: exists ? prev.sections.filter((item) => item !== section) : [...prev.sections, section],
            };
        });
    }

    async function handleSubmitForm(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setBusy(true);
        setFeedback(undefined);

        try {
            const parsedSteamId = form.steamAppId.trim() ? Number.parseInt(form.steamAppId.trim(), 10) : undefined;
            const payload = {
                title: form.title.trim(),
                slug: form.slug.trim().toLowerCase(),
                steamAppId: Number.isFinite(parsedSteamId) ? parsedSteamId : (panelMode === 'edit' ? null : undefined),
                developer: form.developer.trim(),
                releaseYear: Number.parseInt(form.releaseYear, 10),
                tier: normalizeGameTier(form.tier),
                summary: form.summary.trim(),
                genres: form.genres,
                sections: form.sections,
                heroImage: form.heroImage.trim() || undefined,
                headerImage: form.headerImage.trim() || undefined,
                coverImage: form.coverImage.trim() || undefined,
                gameplayImage: form.gameplayImage.trim() || undefined,
                trailerUrl: form.trailerUrl.trim(),
                isPublished: form.isPublished,
                sortOrder: Number.parseInt(form.sortOrder, 10) || 0,
            };

            const isEdit = panelMode === 'edit' && editingGame !== undefined;
            const endpoint = isEdit ? `/api/admin/games/${editingGame.id}` : '/api/admin/games';
            const response = await fetch(endpoint, {
                method: isEdit ? 'PATCH' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const json = (await response.json()) as {
                error?: string;
                slugChanged?: boolean;
                syncedFavorites?: number;
                syncedRecents?: number;
            };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal menyimpan data game.');
            }

            if (isEdit && json.slugChanged) {
                setFeedback({
                    type: 'ok',
                    text: `Game "${form.title}" diperbarui dengan slug baru "/games/${payload.slug}". Redirect 308 aktif, ${json.syncedFavorites ?? 0} favorit & ${json.syncedRecents ?? 0} riwayat user otomatis tersinkron.`,
                });
            } else if (isEdit) {
                setFeedback({
                    type: 'ok',
                    text: `Game "${form.title}" berhasil diperbarui & cache katalog dibersihkan.`,
                });
            } else {
                setFeedback({
                    type: 'ok',
                    text: `Game "${form.title}" berhasil ditambahkan ke /games/${payload.slug}.`,
                });
            }

            closeFormPanel();
            await loadGames();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal menyimpan data game.',
            });
        } finally {
            setBusy(false);
        }
    }

    async function handleTogglePublish(game: AdminGameRecord): Promise<void> {
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/games/${game.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isPublished: !game.isPublished }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal mengubah status tayang.');
            }
            setFeedback({
                type: 'ok',
                text: `"${game.title}" kini ${!game.isPublished ? 'PUBLISHED (tayang di publik)' : 'DRAFT (disembunyikan)'}.`,
            });
            await loadGames();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal mengubah status tayang.',
            });
        } finally {
            setBusy(false);
        }
    }

    async function handleDeleteGame(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!deletingGame || deleteConfirmSlug.trim().toLowerCase() !== deletingGame.slug) {
            return;
        }
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/games/${deletingGame.id}`, { method: 'DELETE' });
            const json = (await response.json()) as {
                error?: string;
                deletedFavorites?: number;
                deletedRecents?: number;
            };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal menghapus game.');
            }
            setFeedback({
                type: 'ok',
                text: `Game "${deletingGame.title}" dihapus permanen (${json.deletedFavorites ?? 0} favorit & ${json.deletedRecents ?? 0} riwayat dibersihkan).`,
            });
            closeDeletePanel();
            await loadGames();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal menghapus game.',
            });
        } finally {
            setBusy(false);
        }
    }

    function handleCopySlug(slug: string): void {
        const url = `${window.location.origin}/games/${slug}`;
        void navigator.clipboard.writeText(url);
        setCopiedSlug(slug);
        window.setTimeout(() => {
            setCopiedSlug((prev) => (prev === slug ? undefined : prev));
        }, 1600);
    }

    const totalPages = Math.max(1, Math.ceil(games.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const paginatedGames = useMemo(
        () => games.slice((safePage - 1) * pageSize, safePage * pageSize),
        [games, safePage, pageSize],
    );

    const isSlugChanging =
        panelMode === 'edit' &&
        editingGame !== undefined &&
        form.slug.trim().toLowerCase() !== editingGame.slug;

    return {
        games,
        paginatedGames,
        summary,
        loading,
        busy,
        feedback,
        setFeedback,
        searchQuery,
        setSearchQuery,
        statusTab,
        setStatusTab,
        sectionFilter,
        setSectionFilter,
        safePage,
        pageSize,
        setPage,
        setPageSize,
        panelMode,
        editingGame,
        form,
        setForm,
        slugCheck: derivedSlugCheck,
        isSlugChanging,
        deletingGame,
        deleteConfirmSlug,
        setDeleteConfirmSlug,
        copiedSlug,
        openCreatePanel,
        openEditPanel,
        closeFormPanel,
        openDeletePanel,
        closeDeletePanel,
        handleTitleChange,
        handleSlugChange,
        handleToggleAutoSlug,
        handleAutoFillSteam,
        toggleGenre,
        toggleSection,
        handleSubmitForm,
        handleTogglePublish,
        handleDeleteGame,
        handleCopySlug,
    };
}
