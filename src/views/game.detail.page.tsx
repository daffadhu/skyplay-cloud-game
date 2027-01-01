'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Heart, LockKey, Play } from '@phosphor-icons/react';
import { findGameBySlug, GAMES_CATALOG, type GameItem } from '../data/games.data';
import { isFreeGameTier } from '../lib/game-slug';
import { useAccount } from '../context/account.context';
import { GameCard } from '../components/ui/game.card';
import { GamePlayerModal } from '../components/ui/game.player.modal';

interface GameDetailPageProps {
    game?: GameItem;
    relatedGames?: GameItem[];
}

export function GameDetailPage({ game: initialGame, relatedGames: initialRelatedGames }: GameDetailPageProps) {
    const params = useParams<{ slug: string }>();
    const slug = typeof params?.slug === 'string' ? params.slug : undefined;
    const game = initialGame ?? (slug ? findGameBySlug(slug) : undefined);
    const { hasPremiumAccess, favoriteSlugs, toggleFavorite, recordRecent } = useAccount();
    const [playingGame, setPlayingGame] = useState<GameItem | undefined>(undefined);

    useEffect(() => {
        if (game) {
            recordRecent(game.slug);
        }
    }, [game?.slug]);

    if (!game) {
        return (
            <div className="mx-auto max-w-2xl px-4 py-20 text-center">
                <h1 className="font-display text-3xl" style={{ color: 'var(--sp-text)' }}>
                    Game not found
                </h1>
                <p className="mt-3 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                    The game link you opened is not available in the current SkyPlay catalog.
                </p>
                <Link
                    href="/games"
                    className="sp-btn-primary chamfer-sm mt-6 inline-flex min-h-12 items-center px-6 text-xs"
                >
                    Back to Catalog
                </Link>
            </div>
        );
    }

    const isFavorite = favoriteSlugs.includes(game.slug);
    const isFreeGame = isFreeGameTier(game.tier);
    const canPlay = isFreeGame || hasPremiumAccess;
    const relatedGames = initialRelatedGames ?? GAMES_CATALOG.filter(
        (item) => item.slug !== game.slug && item.genres.some((genre) => game.genres.includes(genre)),
    ).slice(0, 6);

    return (
        <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
            <Link
                href="/games"
                className="inline-flex min-h-11 items-center gap-2 font-mono-tech text-xs font-semibold uppercase tracking-wider transition-colors hover:underline"
                style={{ color: 'var(--sp-accent-soft)' }}
            >
                <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                <span>Back to Catalog</span>
            </Link>

            <div
                className="chamfer-lg relative mt-5 overflow-hidden border"
                style={{ borderColor: 'var(--sp-border-strong)', backgroundColor: '#050811' }}
            >
                <img
                    src={game.heroImage}
                    alt={`${game.title} banner`}
                    width={1920}
                    height={1080}
                    fetchPriority="high"
                    className="h-[260px] w-full object-cover sm:h-[400px]"
                />
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.25) 0%, rgba(5, 8, 17, 0.96) 100%)',
                    }}
                />
                <div className="relative z-10 -mt-20 grid grid-cols-1 gap-6 p-6 sm:-mt-28 sm:p-10 lg:grid-cols-12 lg:items-end">
                    <div className="hidden lg:col-span-3 lg:block">
                        <div className="chamfer-md overflow-hidden border-2" style={{ borderColor: 'var(--sp-accent)' }}>
                            <img
                                src={game.coverImage}
                                alt={`${game.title} cover`}
                                width={600}
                                height={900}
                                className="aspect-[2/3] w-full object-cover"
                            />
                        </div>
                    </div>

                    <div className="lg:col-span-9">
                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-sky-300">
                            {game.tier} · {game.developer} · {game.releaseYear}
                        </p>
                        <h1 className="mt-2 font-display text-3xl text-white sm:text-5xl">
                            {game.title}
                        </h1>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {game.genres.map((genre) => (
                                <Link
                                    key={genre}
                                    href={`/games?genre=${encodeURIComponent(genre)}`}
                                    className="chamfer-sm border border-sky-400/40 bg-slate-950/75 px-3 py-1 font-mono-tech text-xs text-sky-200 transition-colors hover:border-sky-300"
                                >
                                    {genre}
                                </Link>
                            ))}
                        </div>
                        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                            {game.summary}
                        </p>

                        <div className="mt-7 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={() => setPlayingGame(game)}
                                className="sp-btn-primary chamfer-sm flex min-h-12 items-center gap-2 px-6 text-xs"
                            >
                                {canPlay ? (
                                    <>
                                        <Play size={16} weight="fill" aria-hidden="true" />
                                        <span>{isFreeGame && !hasPremiumAccess ? 'Play Free' : 'Play Now'}</span>
                                    </>
                                ) : (
                                    <>
                                        <LockKey size={16} weight="bold" aria-hidden="true" />
                                        <span>Unlock with Premium</span>
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => toggleFavorite(game.slug)}
                                aria-pressed={isFavorite}
                                className="chamfer-sm flex min-h-12 items-center gap-2 border border-sky-400/50 bg-slate-950/75 px-5 font-mono-tech text-xs font-semibold uppercase tracking-wider text-sky-100 transition-colors hover:bg-sky-400/15"
                            >
                                <Heart size={16} weight={isFavorite ? 'fill' : 'bold'} aria-hidden="true" />
                                <span>{isFavorite ? 'Saved in Favorites' : 'Add to Favorites'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {relatedGames.length > 0 && (
                <section className="mt-16">
                    <h2 className="font-display text-2xl" style={{ color: 'var(--sp-text)' }}>
                        Similar genre games
                    </h2>
                    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                        {relatedGames.map((item) => (
                            <GameCard key={item.slug} game={item} />
                        ))}
                    </div>
                </section>
            )}

            <GamePlayerModal game={playingGame} onClose={() => setPlayingGame(undefined)} />
        </div>
    );
}
