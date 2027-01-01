'use client';

import { useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CaretLeft, CaretRight, MagnifyingGlass, SlidersHorizontal, XCircle } from '@phosphor-icons/react';
import { ALL_GENRES, GAMES_CATALOG, type GameGenre, type GameItem } from '../data/games.data';
import { GameCard } from '../components/ui/game.card';

type SortOption = 'title-asc' | 'year-desc' | 'year-asc';
type PageToken = number | 'ellipsis';

const GAMES_PER_PAGE = 12;

function getPaginationTokens(currentPage: number, totalPages: number): PageToken[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const tokens: PageToken[] = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
        tokens.push('ellipsis');
    }

    for (let page = start; page <= end; page += 1) {
        tokens.push(page);
    }

    if (end < totalPages - 1) {
        tokens.push('ellipsis');
    }

    tokens.push(totalPages);
    return tokens;
}

interface GamesPageProps {
    initialGames?: GameItem[];
}

export function GamesPage({ initialGames }: GamesPageProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname() ?? '/games';
    const catalogTopRef = useRef<HTMLDivElement>(null);

    const initialGenre = searchParams.get('genre');
    const validGenre = ALL_GENRES.find((genre) => genre === initialGenre);
    const initialPageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
    const initialPage = Number.isFinite(initialPageParam) && initialPageParam > 0 ? initialPageParam : 1;

    const [catalog, setCatalog] = useState<GameItem[]>(initialGames ?? GAMES_CATALOG);
    const [query, setQuery] = useState('');
    const [selectedGenre, setSelectedGenre] = useState<GameGenre | 'ALL'>(validGenre ?? 'ALL');
    const [sortBy, setSortBy] = useState<SortOption>('year-desc');
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [isRefreshing, setIsRefreshing] = useState(false);

    function syncUrl(genre: GameGenre | 'ALL', page: number): void {
        const params = new URLSearchParams();
        if (genre !== 'ALL') {
            params.set('genre', genre);
        }
        if (page > 1) {
            params.set('page', String(page));
        }
        const queryString = params.toString();
        router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    }

    function handleQueryChange(nextQuery: string): void {
        setQuery(nextQuery);
        setCurrentPage(1);
        syncUrl(selectedGenre, 1);
    }

    function handleSortChange(nextSort: SortOption): void {
        setSortBy(nextSort);
        setCurrentPage(1);
        syncUrl(selectedGenre, 1);
    }

    function handleGenreSelect(genre: GameGenre | 'ALL'): void {
        setSelectedGenre(genre);
        setCurrentPage(1);
        syncUrl(genre, 1);
    }

    function handlePageChange(nextPage: number): void {
        setCurrentPage(nextPage);
        syncUrl(selectedGenre, nextPage);
        catalogTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function handleResetFilters(): void {
        setQuery('');
        setSelectedGenre('ALL');
        setSortBy('year-desc');
        setCurrentPage(1);
        syncUrl('ALL', 1);
    }

    async function handleSimulateRefresh(): Promise<void> {
        setIsRefreshing(true);
        try {
            const response = await fetch('/api/games', { cache: 'no-store' });
            const json = (await response.json()) as { games?: GameItem[] };
            if (response.ok && Array.isArray(json.games)) {
                setCatalog(json.games);
            }
        } catch {
            // Keep existing catalog on transient error
        } finally {
            setIsRefreshing(false);
        }
    }

    const filteredGames = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        const list = catalog.filter((game) => {
            const matchesGenre = selectedGenre === 'ALL' || game.genres.includes(selectedGenre);
            const matchesQuery =
                trimmed.length === 0 ||
                game.title.toLowerCase().includes(trimmed) ||
                game.developer.toLowerCase().includes(trimmed) ||
                game.genres.some((genre) => genre.toLowerCase().includes(trimmed));
            return matchesGenre && matchesQuery;
        });

        return [...list].sort((a, b) => {
            if (sortBy === 'title-asc') {
                return a.title.localeCompare(b.title);
            }
            if (sortBy === 'year-asc') {
                return a.releaseYear - b.releaseYear;
            }
            return b.releaseYear - a.releaseYear;
        });
    }, [catalog, query, selectedGenre, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredGames.length / GAMES_PER_PAGE));
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const startIndex = (safeCurrentPage - 1) * GAMES_PER_PAGE;
    const paginatedGames = useMemo(
        () => filteredGames.slice(startIndex, startIndex + GAMES_PER_PAGE),
        [filteredGames, startIndex],
    );
    const paginationTokens = useMemo(
        () => getPaginationTokens(safeCurrentPage, totalPages),
        [safeCurrentPage, totalPages],
    );

    const visibleStart = filteredGames.length === 0 ? 0 : startIndex + 1;
    const visibleEnd = Math.min(startIndex + GAMES_PER_PAGE, filteredGames.length);

    return (
        <div ref={catalogTopRef} className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
            <div className="flex flex-col justify-between gap-4 border-b pb-8 sm:flex-row sm:items-end" style={{ borderColor: 'var(--sp-border)' }}>
                <div>
                    <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                        CLOUD LIBRARY
                    </p>
                    <h1 className="mt-2 font-display text-3xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                        Game Catalog
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                        Showing {visibleStart}–{visibleEnd} of {filteredGames.length} Premium titles available in the preview lineup.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleSimulateRefresh}
                    className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center gap-2 self-start px-4 text-xs sm:self-auto"
                >
                    <SlidersHorizontal size={16} weight="bold" aria-hidden="true" />
                    <span>{isRefreshing ? 'Refreshing...' : 'Refresh Catalog'}</span>
                </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                    <label htmlFor="game-search-input" className="block font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                        Search by title, developer, or genre
                    </label>
                    <div className="relative mt-2">
                        <MagnifyingGlass
                            size={18}
                            weight="bold"
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2"
                            style={{ color: 'var(--sp-accent)' }}
                        />
                        <input
                            id="game-search-input"
                            type="search"
                            value={query}
                            onChange={(event) => handleQueryChange(event.target.value)}
                            placeholder="Type a game name, e.g. Grand Theft Auto, Minecraft, Metal Slug..."
                            className="sp-surface chamfer-sm min-h-12 w-full pr-4 pl-11 text-sm"
                            style={{ color: 'var(--sp-text)' }}
                        />
                    </div>
                </div>

                <div className="md:col-span-4">
                    <label htmlFor="game-sort-select" className="block font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                        Sort by
                    </label>
                    <select
                        id="game-sort-select"
                        value={sortBy}
                        onChange={(event) => handleSortChange(event.target.value as SortOption)}
                        className="sp-surface chamfer-sm mt-2 min-h-12 w-full px-3.5 text-sm"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        <option value="year-desc">Newest Release</option>
                        <option value="year-asc">Oldest Release</option>
                        <option value="title-asc">Alphabetical (A - Z)</option>
                    </select>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter games by genre">
                <button
                    type="button"
                    onClick={() => handleGenreSelect('ALL')}
                    aria-pressed={selectedGenre === 'ALL'}
                    className="chamfer-sm min-h-11 border px-4 font-mono-tech text-xs font-semibold uppercase tracking-wider transition-colors"
                    style={{
                        backgroundColor: selectedGenre === 'ALL' ? 'var(--sp-accent)' : 'var(--sp-bg-elevated)',
                        borderColor: selectedGenre === 'ALL' ? 'var(--sp-accent)' : 'var(--sp-border)',
                        color: selectedGenre === 'ALL' ? 'var(--sp-accent-ink)' : 'var(--sp-text)',
                    }}
                >
                    All
                </button>
                {ALL_GENRES.map((genre) => {
                    const active = selectedGenre === genre;
                    return (
                        <button
                            key={genre}
                            type="button"
                            onClick={() => handleGenreSelect(genre)}
                            aria-pressed={active}
                            className="chamfer-sm min-h-11 border px-4 font-mono-tech text-xs font-semibold uppercase tracking-wider transition-colors"
                            style={{
                                backgroundColor: active ? 'var(--sp-accent)' : 'var(--sp-bg-elevated)',
                                borderColor: active ? 'var(--sp-accent)' : 'var(--sp-border)',
                                color: active ? 'var(--sp-accent-ink)' : 'var(--sp-text)',
                            }}
                        >
                            {genre}
                        </button>
                    );
                })}
            </div>

            {isRefreshing ? (
                <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" aria-live="polite" aria-label="Loading game catalog">
                    {Array.from({ length: GAMES_PER_PAGE }).map((_, idx) => (
                        <div key={idx} className="sp-surface chamfer-md aspect-[2/3] animate-pulse" />
                    ))}
                </div>
            ) : filteredGames.length === 0 ? (
                <div className="sp-surface chamfer-lg mt-10 flex flex-col items-center px-6 py-16 text-center" aria-live="polite">
                    <XCircle size={40} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                    <h2 className="mt-4 font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                        No matching games
                    </h2>
                    <p className="mt-2 max-w-md text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                        No titles matched "{query || selectedGenre}" in the current catalog. Try another keyword or clear active filters.
                    </p>
                    <button
                        type="button"
                        onClick={handleResetFilters}
                        className="sp-btn-primary chamfer-sm mt-6 inline-flex min-h-11 items-center px-5 text-xs"
                    >
                        Reset All Filters
                    </button>
                </div>
            ) : (
                <>
                    <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 lg:gap-5">
                        {paginatedGames.map((game) => (
                            <GameCard key={game.slug} game={game} />
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <nav
                            aria-label="Game catalog pagination"
                            className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 sm:flex-row"
                            style={{ borderColor: 'var(--sp-border)' }}
                        >
                            <p className="font-mono-tech text-xs uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                Page {safeCurrentPage} of {totalPages}
                            </p>

                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handlePageChange(safeCurrentPage - 1)}
                                    disabled={safeCurrentPage <= 1}
                                    aria-label="Previous page"
                                    className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center gap-1.5 px-3.5 text-xs"
                                >
                                    <CaretLeft size={16} weight="bold" aria-hidden="true" />
                                    <span className="hidden sm:inline">Prev</span>
                                </button>

                                {paginationTokens.map((token, index) => {
                                    if (token === 'ellipsis') {
                                        return (
                                            <span
                                                key={`ellipsis-${index}`}
                                                aria-hidden="true"
                                                className="inline-flex min-h-11 min-w-9 items-center justify-center font-mono-tech text-xs"
                                                style={{ color: 'var(--sp-text-muted)' }}
                                            >
                                                ...
                                            </span>
                                        );
                                    }

                                    const isActive = token === safeCurrentPage;
                                    return (
                                        <button
                                            key={token}
                                            type="button"
                                            onClick={() => handlePageChange(token)}
                                            aria-current={isActive ? 'page' : undefined}
                                            aria-label={`Page ${token}`}
                                            className="chamfer-sm inline-flex min-h-11 min-w-11 items-center justify-center border px-3 font-mono-tech text-xs font-semibold transition-colors"
                                            style={{
                                                backgroundColor: isActive ? 'var(--sp-accent)' : 'var(--sp-bg-elevated)',
                                                borderColor: isActive ? 'var(--sp-accent)' : 'var(--sp-border)',
                                                color: isActive ? 'var(--sp-accent-ink)' : 'var(--sp-text)',
                                            }}
                                        >
                                            {token}
                                        </button>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={() => handlePageChange(safeCurrentPage + 1)}
                                    disabled={safeCurrentPage >= totalPages}
                                    aria-label="Next page"
                                    className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center gap-1.5 px-3.5 text-xs"
                                >
                                    <span className="hidden sm:inline">Next</span>
                                    <CaretRight size={16} weight="bold" aria-hidden="true" />
                                </button>
                            </div>
                        </nav>
                    )}
                </>
            )}
        </div>
    );
}
