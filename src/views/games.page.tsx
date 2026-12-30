'use client';

import { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MagnifyingGlass, SlidersHorizontal, XCircle } from '@phosphor-icons/react';
import { ALL_GENRES, GAMES_CATALOG, type GameGenre } from '../data/games.data';
import { GameCard } from '../components/ui/game.card';

type SortOption = 'title-asc' | 'year-desc' | 'year-asc';

export function GamesPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname() ?? '/games';
    const initialGenre = searchParams.get('genre');
    const validGenre = ALL_GENRES.find((genre) => genre === initialGenre);

    const [query, setQuery] = useState('');
    const [selectedGenre, setSelectedGenre] = useState<GameGenre | 'ALL'>(validGenre ?? 'ALL');
    const [sortBy, setSortBy] = useState<SortOption>('year-desc');
    const [isRefreshing, setIsRefreshing] = useState(false);

    function handleGenreSelect(genre: GameGenre | 'ALL'): void {
        setSelectedGenre(genre);
        if (genre === 'ALL') {
            router.replace(pathname, { scroll: false });
        } else {
            router.replace(`${pathname}?genre=${encodeURIComponent(genre)}`, { scroll: false });
        }
    }

    function handleResetFilters(): void {
        setQuery('');
        handleGenreSelect('ALL');
        setSortBy('year-desc');
    }

    function handleSimulateRefresh(): void {
        setIsRefreshing(true);
        window.setTimeout(() => {
            setIsRefreshing(false);
        }, 450);
    }

    const filteredGames = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        const list = GAMES_CATALOG.filter((game) => {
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
    }, [query, selectedGenre, sortBy]);

    return (
        <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
            <div className="flex flex-col justify-between gap-4 border-b pb-8 sm:flex-row sm:items-end" style={{ borderColor: 'var(--sp-border)' }}>
                <div>
                    <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                        CLOUD LIBRARY
                    </p>
                    <h1 className="mt-2 font-display text-3xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                        Game Catalog
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                        Showing {filteredGames.length} of {GAMES_CATALOG.length} Premium titles available in the preview lineup.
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
                            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
                            style={{ color: 'var(--sp-text-muted)' }}
                        />
                        <input
                            id="game-search-input"
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Type a game name, e.g. Elden Ring or FromSoftware..."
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
                        onChange={(event) => setSortBy(event.target.value as SortOption)}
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
                    {Array.from({ length: 12 }).map((_, idx) => (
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
                <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 lg:gap-5">
                    {filteredGames.map((game) => (
                        <GameCard key={game.slug} game={game} />
                    ))}
                </div>
            )}
        </div>
    );
}
