'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
    ArrowSquareOut,
    Check,
    Copy,
    Eye,
    EyeSlash,
    GameController,
    LinkSimple,
    LockSimple,
    LockSimpleOpen,
    MagicWand,
    MagnifyingGlass,
    PencilSimple,
    Plus,
    Trash,
    Warning,
} from '@phosphor-icons/react';
import {
    AdminExpandPanel,
    AdminFeedbackBanner,
    AdminFilterTabs,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';
import { StatusBadge } from '@/components/admin/status.badge';
import {
    buildSteamAssetUrls,
    GAME_GENRES,
    GAME_SECTIONS,
    slugifyGameTitle,
    validateGameSlug,
    type GameSection,
} from '@/lib/game-slug';
import type { GameGenre } from '@/data/games.data';

interface AdminGameRecord {
    id: string;
    slug: string;
    previousSlugs: string[];
    steamAppId?: number;
    title: string;
    genres: string[];
    releaseYear: number;
    developer: string;
    tier: string;
    summary: string;
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
    trailerUrl?: string;
    sections: string[];
    isPublished: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
    counts: {
        favorites: number;
        recentViews: number;
    };
}

interface GamesSummary {
    total: number;
    published: number;
    draft: number;
    heroFeatured: number;
}

interface GameFormState {
    title: string;
    slug: string;
    autoSlug: boolean;
    steamAppId: string;
    developer: string;
    releaseYear: string;
    tier: string;
    summary: string;
    genres: GameGenre[];
    sections: GameSection[];
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
    trailerUrl: string;
    isPublished: boolean;
    sortOrder: string;
}

interface SlugCheckState {
    checking: boolean;
    available?: boolean;
    reason?: string;
}

const STATUS_TABS = ['Semua', 'Published', 'Draft'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const SECTION_LABELS: Record<GameSection, string> = {
    hero: 'Hero',
    featured: 'Featured',
    popular: 'Popular',
    recent: 'Recent',
};

const FIELD_LABEL_CLASS = 'block font-mono-tech text-[11px] font-semibold uppercase tracking-wider';
const INPUT_CLASS = 'adm-input mt-1.5 h-10 w-full rounded-lg px-3.5 text-sm';
const MONO_INPUT_CLASS = 'adm-input mt-1.5 h-10 w-full rounded-lg px-3.5 font-mono-tech text-xs';
const TEXTAREA_CLASS = 'adm-input mt-1.5 w-full rounded-lg px-3.5 py-2.5 text-sm leading-relaxed';
const BTN_PRIMARY_CLASS =
    'adm-btn-primary chamfer-sm inline-flex min-h-10 items-center justify-center gap-2 px-4 py-2 font-mono-tech text-xs font-semibold uppercase tracking-wider';
const BTN_SECONDARY_CLASS =
    'adm-btn-secondary inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium';
const BTN_DANGER_CLASS =
    'adm-btn-danger inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold';

function createEmptyForm(defaultSortOrder: number): GameFormState {
    return {
        title: '',
        slug: '',
        autoSlug: true,
        steamAppId: '',
        developer: '',
        releaseYear: String(new Date().getFullYear()),
        tier: 'Premium',
        summary: '',
        genres: ['Action'],
        sections: ['recent'],
        heroImage: '',
        headerImage: '',
        coverImage: '',
        gameplayImage: '',
        trailerUrl: '',
        isPublished: true,
        sortOrder: String(defaultSortOrder),
    };
}

function gameToFormState(game: AdminGameRecord): GameFormState {
    return {
        title: game.title,
        slug: game.slug,
        autoSlug: false,
        steamAppId: game.steamAppId ? String(game.steamAppId) : '',
        developer: game.developer,
        releaseYear: String(game.releaseYear),
        tier: game.tier,
        summary: game.summary,
        genres: game.genres.filter((item): item is GameGenre =>
            (GAME_GENRES as readonly string[]).includes(item),
        ),
        sections: game.sections.filter((item): item is GameSection =>
            (GAME_SECTIONS as readonly string[]).includes(item),
        ),
        heroImage: game.heroImage,
        headerImage: game.headerImage,
        coverImage: game.coverImage,
        gameplayImage: game.gameplayImage,
        trailerUrl: game.trailerUrl ?? '',
        isPublished: game.isPublished,
        sortOrder: String(game.sortOrder),
    };
}

export default function AdminGamesPage() {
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
    const [form, setForm] = useState<GameFormState>(() => createEmptyForm(1));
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
            } else if (statusTab === 'Draft') {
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

    // Real-time slug availability check when form is open
    useEffect(() => {
        if (panelMode === 'closed') {
            return;
        }
        const normalized = form.slug.trim().toLowerCase();
        if (!normalized) {
            setSlugCheck({ checking: false, available: undefined, reason: undefined });
            return;
        }
        const localError = validateGameSlug(normalized);
        if (localError) {
            setSlugCheck({ checking: false, available: false, reason: localError });
            return;
        }
        if (panelMode === 'edit' && editingGame && normalized === editingGame.slug) {
            setSlugCheck({ checking: false, available: true, reason: 'Slug saat ini.' });
            return;
        }

        let cancelled = false;
        setSlugCheck({ checking: true });
        const timer = window.setTimeout(async () => {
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

    function openCreatePanel(): void {
        setDeletingGame(undefined);
        setEditingGame(undefined);
        setForm(createEmptyForm(summary.total + 1));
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

    function handleTitleChange(value: string): void {
        setForm((prev) => ({
            ...prev,
            title: value,
            slug: prev.autoSlug ? slugifyGameTitle(value) : prev.slug,
        }));
    }

    function handleSlugChange(value: string): void {
        const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
        setForm((prev) => ({
            ...prev,
            slug: cleaned,
            autoSlug: false,
        }));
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
            const next = exists ? prev.genres.filter((item) => item !== genre) : [...prev.genres, genre];
            return { ...prev, genres: next };
        });
    }

    function toggleSection(section: GameSection): void {
        setForm((prev) => {
            const exists = prev.sections.includes(section);
            const next = exists ? prev.sections.filter((item) => item !== section) : [...prev.sections, section];
            return { ...prev, sections: next };
        });
    }

    async function handleSubmitForm(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setBusy(true);
        setFeedback(undefined);

        try {
            const parsedSteamId = form.steamAppId.trim()
                ? Number.parseInt(form.steamAppId.trim(), 10)
                : undefined;
            const payload = {
                title: form.title.trim(),
                slug: form.slug.trim().toLowerCase(),
                steamAppId: Number.isFinite(parsedSteamId) ? parsedSteamId : (panelMode === 'edit' ? null : undefined),
                developer: form.developer.trim(),
                releaseYear: Number.parseInt(form.releaseYear, 10),
                tier: form.tier.trim() || 'Premium',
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
            const response = await fetch(`/api/admin/games/${deletingGame.id}`, {
                method: 'DELETE',
            });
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
            setDeletingGame(undefined);
            setDeleteConfirmSlug('');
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

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Katalog Game"
                subtitle="Kelola daftar game cloud, penempatan section, media Steam CDN, dan custom slug URL."
                actions={
                    <button
                        type="button"
                        onClick={panelMode === 'create' ? closeFormPanel : openCreatePanel}
                        className={BTN_PRIMARY_CLASS}
                    >
                        <Plus size={15} weight="bold" aria-hidden="true" />
                        <span>{panelMode === 'create' ? 'Tutup Form' : 'Tambah Game'}</span>
                    </button>
                }
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Total Game
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold">{summary.total}</p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Published
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-success)' }}>
                        {summary.published}
                    </p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Draft
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-warning)' }}>
                        {summary.draft}
                    </p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Hero / Featured
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-accent)' }}>
                        {summary.heroFeatured}
                    </p>
                </AdminSurface>
            </div>

            <AdminExpandPanel
                open={panelMode !== 'closed'}
                onClose={closeFormPanel}
                tone={isSlugChanging ? 'warning' : 'accent'}
            >
                <form onSubmit={(event) => void handleSubmitForm(event)} className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--adm-border)' }}>
                        <div className="flex items-center gap-2.5">
                            <span
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                                style={{
                                    borderColor: 'var(--adm-border)',
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    color: 'var(--adm-accent)',
                                }}
                            >
                                <GameController size={17} weight="bold" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="font-display text-base leading-tight">
                                    {panelMode === 'edit' ? `Edit Game: ${editingGame?.title}` : 'Tambah Game Baru'}
                                </h2>
                                <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                    Perubahan langsung tersinkron ke katalog publik dan membersihkan cache Redis.
                                </p>
                            </div>
                        </div>
                        <button type="button" onClick={closeFormPanel} className="adm-btn-secondary inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-medium">
                            Tutup
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-12">
                        <div className="lg:col-span-6">
                            <label htmlFor="game-title" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Judul Game *
                            </label>
                            <input
                                id="game-title"
                                type="text"
                                required
                                value={form.title}
                                onChange={(event) => handleTitleChange(event.target.value)}
                                placeholder="Contoh: Grand Theft Auto V"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-6">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="game-slug" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Custom Slug URL *
                                </label>
                                <button
                                    type="button"
                                    onClick={handleToggleAutoSlug}
                                    className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tech text-[11px] font-semibold transition-colors hover:opacity-85"
                                    style={{
                                        borderColor: 'var(--adm-border)',
                                        backgroundColor: 'var(--adm-bg-panel)',
                                        color: 'var(--adm-accent)',
                                    }}
                                >
                                    {form.autoSlug ? (
                                        <>
                                            <LockSimple size={11} weight="bold" aria-hidden="true" />
                                            <span>Auto dari judul</span>
                                        </>
                                    ) : (
                                        <>
                                            <LockSimpleOpen size={11} weight="bold" aria-hidden="true" />
                                            <span>Mode custom</span>
                                        </>
                                    )}
                                </button>
                            </div>
                            <div
                                className="adm-input mt-1.5 flex h-10 w-full items-center overflow-hidden rounded-lg p-0"
                            >
                                <span
                                    className="flex h-full shrink-0 items-center border-r px-3 font-mono-tech text-xs select-none"
                                    style={{
                                        borderColor: 'var(--adm-border)',
                                        backgroundColor: 'var(--adm-bg-panel)',
                                        color: 'var(--adm-muted)',
                                    }}
                                >
                                    /games/
                                </span>
                                <input
                                    id="game-slug"
                                    type="text"
                                    required
                                    value={form.slug}
                                    onChange={(event) => handleSlugChange(event.target.value)}
                                    placeholder="gta-5"
                                    className="h-full w-full bg-transparent px-3 font-mono-tech text-xs outline-none"
                                    style={{ color: 'var(--adm-text)' }}
                                />
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                                <span style={{ color: 'var(--adm-muted)' }}>
                                    URL: <strong style={{ color: 'var(--adm-text)' }}>/games/{form.slug || '...'}</strong>
                                </span>
                                {slugCheck.checking ? (
                                    <span style={{ color: 'var(--adm-muted)' }}>Mengecek slug...</span>
                                ) : slugCheck.available === true ? (
                                    <span style={{ color: 'var(--adm-success)' }}>
                                        {slugCheck.reason ?? 'Slug tersedia'}
                                    </span>
                                ) : slugCheck.available === false ? (
                                    <span style={{ color: 'var(--adm-danger)' }}>
                                        {slugCheck.reason ?? 'Slug tidak tersedia'}
                                    </span>
                                ) : undefined}
                            </div>
                        </div>

                        {isSlugChanging && (
                            <div
                                className="flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed lg:col-span-12"
                                style={{
                                    backgroundColor: 'var(--adm-warning-bg)',
                                    borderColor: 'var(--adm-warning-border)',
                                    color: 'var(--adm-warning)',
                                }}
                            >
                                <Warning size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                                <div>
                                    <strong>Perubahan Slug Terdeteksi:</strong> URL lama{' '}
                                    <code className="font-mono-tech">/games/{editingGame?.slug}</code> akan otomatis
                                    dialihkan (308 Permanent Redirect) ke{' '}
                                    <code className="font-mono-tech">/games/{form.slug}</code>, dan seluruh data favorit
                                    serta riwayat user akan disinkronkan dalam 1 transaksi.
                                </div>
                            </div>
                        )}

                        {panelMode === 'edit' && editingGame && editingGame.previousSlugs.length > 0 && (
                            <div className="lg:col-span-12">
                                <p className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Riwayat Slug Redirect Aktif (308)
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {editingGame.previousSlugs.map((prevSlug) => (
                                        <span
                                            key={prevSlug}
                                            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tech text-[11px]"
                                            style={{
                                                borderColor: 'var(--adm-border)',
                                                backgroundColor: 'var(--adm-bg-panel)',
                                                color: 'var(--adm-muted)',
                                            }}
                                        >
                                            <LinkSimple size={11} aria-hidden="true" />
                                            /games/{prevSlug}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="lg:col-span-4">
                            <label htmlFor="game-developer" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Developer *
                            </label>
                            <input
                                id="game-developer"
                                type="text"
                                required
                                value={form.developer}
                                onChange={(event) => setForm((prev) => ({ ...prev, developer: event.target.value }))}
                                placeholder="Rockstar North"
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="game-year" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Tahun Rilis *
                            </label>
                            <input
                                id="game-year"
                                type="number"
                                min={1980}
                                max={2035}
                                required
                                value={form.releaseYear}
                                onChange={(event) => setForm((prev) => ({ ...prev, releaseYear: event.target.value }))}
                                className={MONO_INPUT_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="game-tier" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Tier
                            </label>
                            <input
                                id="game-tier"
                                type="text"
                                value={form.tier}
                                onChange={(event) => setForm((prev) => ({ ...prev, tier: event.target.value }))}
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="game-sort" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Urutan (Sort)
                            </label>
                            <input
                                id="game-sort"
                                type="number"
                                min={0}
                                value={form.sortOrder}
                                onChange={(event) => setForm((prev) => ({ ...prev, sortOrder: event.target.value }))}
                                className={MONO_INPUT_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-2">
                            <span className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Status Tayang
                            </span>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={form.isPublished}
                                onClick={() => setForm((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
                                className="mt-1.5 flex h-10 w-full items-center justify-between rounded-lg border px-3 text-xs font-semibold transition-colors"
                                style={{
                                    borderColor: form.isPublished ? 'var(--adm-success-border)' : 'var(--adm-border)',
                                    backgroundColor: form.isPublished ? 'var(--adm-success-bg)' : 'var(--adm-bg-panel)',
                                    color: form.isPublished ? 'var(--adm-success)' : 'var(--adm-muted)',
                                }}
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    {form.isPublished ? (
                                        <Eye size={14} weight="bold" aria-hidden="true" />
                                    ) : (
                                        <EyeSlash size={14} weight="bold" aria-hidden="true" />
                                    )}
                                    <span>{form.isPublished ? 'Published' : 'Draft'}</span>
                                </span>
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{
                                        backgroundColor: form.isPublished ? 'var(--adm-success)' : 'var(--adm-muted)',
                                    }}
                                />
                            </button>
                        </div>

                        <div className="lg:col-span-12">
                            <label htmlFor="game-summary" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Deskripsi Singkat *
                            </label>
                            <textarea
                                id="game-summary"
                                rows={3}
                                required
                                value={form.summary}
                                onChange={(event) => setForm((prev) => ({ ...prev, summary: event.target.value }))}
                                placeholder="Ringkasan gameplay dan daya tarik utama game..."
                                className={TEXTAREA_CLASS}
                            />
                        </div>

                        <div className="lg:col-span-7">
                            <p className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Genre (pilih minimal 1) *
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {GAME_GENRES.map((genre) => {
                                    const active = form.genres.includes(genre);
                                    return (
                                        <button
                                            key={genre}
                                            type="button"
                                            onClick={() => toggleGenre(genre)}
                                            aria-pressed={active}
                                            className="rounded-lg border px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors"
                                            style={{
                                                backgroundColor: active ? 'var(--adm-accent)' : 'var(--adm-bg-panel)',
                                                borderColor: active ? 'var(--adm-accent)' : 'var(--adm-border)',
                                                color: active ? 'var(--adm-accent-ink)' : 'var(--adm-text)',
                                            }}
                                        >
                                            {genre}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="lg:col-span-5">
                            <p className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Penempatan Section Beranda
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {GAME_SECTIONS.map((section) => {
                                    const active = form.sections.includes(section);
                                    return (
                                        <button
                                            key={section}
                                            type="button"
                                            onClick={() => toggleSection(section)}
                                            aria-pressed={active}
                                            className="rounded-lg border px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors"
                                            style={{
                                                backgroundColor: active ? 'var(--adm-accent)' : 'var(--adm-bg-panel)',
                                                borderColor: active ? 'var(--adm-accent)' : 'var(--adm-border)',
                                                color: active ? 'var(--adm-accent-ink)' : 'var(--adm-text)',
                                            }}
                                        >
                                            {SECTION_LABELS[section]}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 border-t pt-5" style={{ borderColor: 'var(--adm-border)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5" style={{ borderColor: 'var(--adm-border)', backgroundColor: 'var(--adm-bg-panel)' }}>
                            <div>
                                <p className="font-display text-sm">Media & Steam CDN Helper</p>
                                <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                    Isi Steam App ID untuk auto-fill gambar, atau masukkan URL custom untuk game non-Steam.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="number"
                                    value={form.steamAppId}
                                    onChange={(event) => setForm((prev) => ({ ...prev, steamAppId: event.target.value }))}
                                    placeholder="Steam App ID (mis. 1245620)"
                                    aria-label="Steam App ID"
                                    className="adm-input h-9 w-52 rounded-lg px-3 font-mono-tech text-xs"
                                />
                                <button
                                    type="button"
                                    onClick={handleAutoFillSteam}
                                    className="adm-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
                                >
                                    <MagicWand size={14} weight="bold" aria-hidden="true" />
                                    <span>Auto-fill Steam</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="game-cover" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Cover Image (2:3) *
                                </label>
                                <input
                                    id="game-cover"
                                    type="url"
                                    required
                                    value={form.coverImage}
                                    onChange={(event) => setForm((prev) => ({ ...prev, coverImage: event.target.value }))}
                                    placeholder="https://..."
                                    className={MONO_INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label htmlFor="game-hero" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Hero Banner Image *
                                </label>
                                <input
                                    id="game-hero"
                                    type="url"
                                    required
                                    value={form.heroImage}
                                    onChange={(event) => setForm((prev) => ({ ...prev, heroImage: event.target.value }))}
                                    placeholder="https://..."
                                    className={MONO_INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label htmlFor="game-header" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Header Image (16:9) *
                                </label>
                                <input
                                    id="game-header"
                                    type="url"
                                    required
                                    value={form.headerImage}
                                    onChange={(event) => setForm((prev) => ({ ...prev, headerImage: event.target.value }))}
                                    placeholder="https://..."
                                    className={MONO_INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label htmlFor="game-gameplay" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Gameplay Screenshot *
                                </label>
                                <input
                                    id="game-gameplay"
                                    type="url"
                                    required
                                    value={form.gameplayImage}
                                    onChange={(event) => setForm((prev) => ({ ...prev, gameplayImage: event.target.value }))}
                                    placeholder="https://..."
                                    className={MONO_INPUT_CLASS}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="game-trailer" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                    Trailer HLS URL (.m3u8, opsional)
                                </label>
                                <input
                                    id="game-trailer"
                                    type="url"
                                    value={form.trailerUrl}
                                    onChange={(event) => setForm((prev) => ({ ...prev, trailerUrl: event.target.value }))}
                                    placeholder="https://video.akamai.steamstatic.com/.../hls_264_master.m3u8"
                                    className={MONO_INPUT_CLASS}
                                />
                            </div>
                        </div>

                        {(form.coverImage || form.heroImage) && (
                            <div className="flex flex-wrap items-center gap-4 pt-1">
                                {form.coverImage && (
                                    <div className="flex items-center gap-2.5">
                                        <img
                                            src={form.coverImage}
                                            alt="Preview cover"
                                            className="h-16 w-11 rounded-lg border object-cover"
                                            style={{ borderColor: 'var(--adm-border)' }}
                                        />
                                        <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            Preview Cover
                                        </span>
                                    </div>
                                )}
                                {form.heroImage && (
                                    <div className="flex items-center gap-2.5">
                                        <img
                                            src={form.heroImage}
                                            alt="Preview hero"
                                            className="h-16 w-32 rounded-lg border object-cover"
                                            style={{ borderColor: 'var(--adm-border)' }}
                                        />
                                        <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            Preview Hero
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t pt-4" style={{ borderColor: 'var(--adm-border)' }}>
                        <button type="button" onClick={closeFormPanel} className={BTN_SECONDARY_CLASS}>
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={busy || slugCheck.available === false || form.genres.length === 0}
                            className={BTN_PRIMARY_CLASS}
                        >
                            <span>
                                {busy
                                    ? 'Menyimpan...'
                                    : panelMode === 'edit'
                                      ? 'Simpan Perubahan'
                                      : 'Tambah ke Katalog'}
                            </span>
                        </button>
                    </div>
                </form>
            </AdminExpandPanel>

            <AdminExpandPanel
                open={deletingGame !== undefined}
                onClose={() => {
                    setDeletingGame(undefined);
                    setDeleteConfirmSlug('');
                }}
                tone="danger"
            >
                {deletingGame && (
                    <form onSubmit={(event) => void handleDeleteGame(event)} className="space-y-4">
                        <div className="flex items-start gap-3">
                            <Warning size={20} weight="fill" style={{ color: 'var(--adm-danger)' }} className="mt-0.5 shrink-0" aria-hidden="true" />
                            <div>
                                <h2 className="font-display text-base" style={{ color: 'var(--adm-danger)' }}>
                                    Konfirmasi Hapus Permanen: {deletingGame.title}
                                </h2>
                                <p className="mt-1 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                    Aksi ini akan menghapus game dari katalog beserta{' '}
                                    <strong>{deletingGame.counts.favorites} favorit</strong> dan{' '}
                                    <strong>{deletingGame.counts.recentViews} riwayat</strong> user. Jika hanya ingin
                                    menyembunyikan sementara, gunakan tombol Draft.
                                </p>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="confirm-delete-slug" className={FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Ketik slug <strong style={{ color: 'var(--adm-text)' }}>{deletingGame.slug}</strong> untuk konfirmasi
                            </label>
                            <input
                                id="confirm-delete-slug"
                                type="text"
                                value={deleteConfirmSlug}
                                onChange={(event) => setDeleteConfirmSlug(event.target.value)}
                                placeholder={deletingGame.slug}
                                className="adm-input mt-1.5 h-10 w-full max-w-md rounded-lg px-3.5 font-mono-tech text-xs"
                            />
                        </div>

                        <div className="flex items-center gap-2.5">
                            <button
                                type="submit"
                                disabled={busy || deleteConfirmSlug.trim().toLowerCase() !== deletingGame.slug}
                                className={BTN_DANGER_CLASS}
                            >
                                <Trash size={14} weight="bold" aria-hidden="true" />
                                <span>{busy ? 'Menghapus...' : 'Hapus Permanen'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDeletingGame(undefined);
                                    setDeleteConfirmSlug('');
                                }}
                                className={BTN_SECONDARY_CLASS}
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </AdminExpandPanel>

            <AdminSurface>
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b p-4"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <div className="flex flex-wrap items-center gap-3">
                        <AdminFilterTabs
                            tabs={STATUS_TABS}
                            value={statusTab}
                            onChange={setStatusTab}
                            layoutGroupId="admin-games-status-tabs"
                        />

                        <select
                            aria-label="Filter berdasarkan section"
                            value={sectionFilter}
                            onChange={(event) => setSectionFilter(event.target.value as 'all' | GameSection)}
                            className="adm-input h-9 rounded-lg px-3 text-xs"
                        >
                            <option value="all">Semua Section</option>
                            {GAME_SECTIONS.map((section) => (
                                <option key={section} value={section}>
                                    Section: {SECTION_LABELS[section]}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <MagnifyingGlass
                            size={15}
                            weight="bold"
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                            style={{ color: 'var(--adm-muted)' }}
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            placeholder="Cari judul, slug, developer..."
                            className="adm-input h-9 w-full rounded-lg pr-3 pl-9 text-xs"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr
                                className="border-b font-mono-tech text-[11px] uppercase tracking-wider"
                                style={{
                                    borderColor: 'var(--adm-border)',
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    color: 'var(--adm-muted)',
                                }}
                            >
                                <th className="px-4 py-3">Game</th>
                                <th className="px-4 py-3">Slug URL</th>
                                <th className="px-4 py-3">Genre & Section</th>
                                <th className="px-4 py-3">Urutan</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: 'var(--adm-border)' }}>
                            {loading ? (
                                <AdminTableSkeleton columns={6} rows={6} />
                            ) : paginatedGames.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Belum ada game yang cocok dengan filter saat ini.
                                    </td>
                                </tr>
                            ) : (
                                paginatedGames.map((game) => (
                                    <tr key={game.id} className="adm-row">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={game.coverImage}
                                                    alt={game.title}
                                                    className="h-12 w-8 shrink-0 rounded border object-cover"
                                                    style={{ borderColor: 'var(--adm-border)' }}
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold">{game.title}</p>
                                                    <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                        {game.developer} · {game.releaseYear}
                                                        {game.steamAppId ? ` · Steam #${game.steamAppId}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1.5">
                                                <code
                                                    className="rounded px-1.5 py-0.5 font-mono-tech text-[11px]"
                                                    style={{
                                                        backgroundColor: 'var(--adm-bg-panel)',
                                                        color: 'var(--adm-accent)',
                                                    }}
                                                >
                                                    /games/{game.slug}
                                                </code>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopySlug(game.slug)}
                                                    title="Salin URL publik"
                                                    aria-label={`Salin URL ${game.title}`}
                                                    className="inline-flex h-6 w-6 items-center justify-center rounded transition-opacity hover:opacity-75"
                                                    style={{ color: 'var(--adm-muted)' }}
                                                >
                                                    {copiedSlug === game.slug ? (
                                                        <Check size={13} weight="bold" style={{ color: 'var(--adm-success)' }} />
                                                    ) : (
                                                        <Copy size={13} />
                                                    )}
                                                </button>
                                                {game.isPublished && (
                                                    <Link
                                                        href={`/games/${game.slug}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        title="Buka halaman publik"
                                                        aria-label={`Buka halaman publik ${game.title}`}
                                                        className="inline-flex h-6 w-6 items-center justify-center rounded transition-opacity hover:opacity-75"
                                                        style={{ color: 'var(--adm-muted)' }}
                                                    >
                                                        <ArrowSquareOut size={13} />
                                                    </Link>
                                                )}
                                            </div>
                                            {game.previousSlugs.length > 0 && (
                                                <p className="mt-1 font-mono-tech text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                                    +{game.previousSlugs.length} redirect slug lama
                                                </p>
                                            )}
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1">
                                                {game.genres.slice(0, 3).map((genre) => (
                                                    <span
                                                        key={genre}
                                                        className="rounded border px-1.5 py-0.5 font-mono-tech text-[10px]"
                                                        style={{
                                                            borderColor: 'var(--adm-border)',
                                                            backgroundColor: 'var(--adm-bg-panel)',
                                                        }}
                                                    >
                                                        {genre}
                                                    </span>
                                                ))}
                                            </div>
                                            {game.sections.length > 0 && (
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {game.sections.map((section) => (
                                                        <span
                                                            key={section}
                                                            className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase"
                                                            style={{
                                                                backgroundColor: 'var(--adm-accent-soft, rgba(56, 189, 248, 0.14))',
                                                                color: 'var(--adm-accent)',
                                                            }}
                                                        >
                                                            {section}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </td>

                                        <td className="px-4 py-3 font-mono-tech">
                                            <div>#{game.sortOrder}</div>
                                            <div className="mt-0.5 text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                                {game.counts.favorites} fav · {game.counts.recentViews} view
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <StatusBadge status={game.isPublished ? 'ACTIVE' : 'INACTIVE'} />
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => void handleTogglePublish(game)}
                                                    title={game.isPublished ? 'Jadikan Draft' : 'Tayangkan (Publish)'}
                                                    className="adm-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
                                                >
                                                    {game.isPublished ? (
                                                        <EyeSlash size={13} weight="bold" aria-hidden="true" />
                                                    ) : (
                                                        <Eye size={13} weight="bold" aria-hidden="true" />
                                                    )}
                                                    <span className="hidden xl:inline">
                                                        {game.isPublished ? 'Draft' : 'Publish'}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditPanel(game)}
                                                    className="adm-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
                                                >
                                                    <PencilSimple size={13} weight="bold" aria-hidden="true" />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        closeFormPanel();
                                                        setDeletingGame(game);
                                                        setDeleteConfirmSlug('');
                                                    }}
                                                    title="Hapus game"
                                                    aria-label={`Hapus ${game.title}`}
                                                    className="adm-btn-danger inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-[11px]"
                                                >
                                                    <Trash size={13} weight="bold" aria-hidden="true" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {!loading && games.length > 0 && (
                    <AdminPagination
                        page={safePage}
                        pageSize={pageSize}
                        totalItems={games.length}
                        onPageChange={setPage}
                        onPageSizeChange={(nextSize) => {
                            setPageSize(nextSize);
                            setPage(1);
                        }}
                    />
                )}
            </AdminSurface>
        </div>
    );
}
