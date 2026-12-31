'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ClockCounterClockwise, Crown, Heart, ShieldCheck, SignOut, UserCircle } from '@phosphor-icons/react';
import { useAccount } from '../context/account.context';
import { GAMES_CATALOG, type GameItem } from '../data/games.data';
import { GameCard } from '../components/ui/game.card';

interface DashboardPageProps {
    games?: GameItem[];
}

export function DashboardPage({ games }: DashboardPageProps) {
    const catalog = games && games.length > 0 ? games : GAMES_CATALOG;
    const router = useRouter();
    const { user, subscription, favoriteSlugs, recentSlugs, isLoading, logout, refreshProfile } = useAccount();

    useEffect(() => {
        void refreshProfile();
        function handleFocus(): void {
            void refreshProfile();
        }
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, [refreshProfile]);

    const favoriteGames = favoriteSlugs
        .map((slug) => catalog.find((game) => game.slug === slug))
        .filter((game): game is NonNullable<typeof game> => game !== undefined);

    const recentGames = recentSlugs
        .map((slug) => catalog.find((game) => game.slug === slug))
        .filter((game): game is NonNullable<typeof game> => game !== undefined);

    async function handleSignOut(): Promise<void> {
        await logout();
        router.push('/login');
        router.refresh();
    }

    const formattedExpiry = subscription
        ? new Date(subscription.endsAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : undefined;

    return (
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
            <div className="sp-surface chamfer-lg flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
                <div className="flex items-center gap-4">
                    {user?.image ? (
                        <img
                            src={user.image}
                            alt={user.name}
                            referrerPolicy="no-referrer"
                            className="chamfer-sm h-14 w-14 shrink-0 object-cover"
                        />
                    ) : (
                        <span
                            className="chamfer-sm flex h-14 w-14 shrink-0 items-center justify-center"
                            style={{ backgroundColor: 'var(--sp-accent-surface)', color: 'var(--sp-accent)' }}
                        >
                            <UserCircle size={32} weight="bold" aria-hidden="true" />
                        </span>
                    )}
                    <div>
                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            PLAYER PROFILE
                        </p>
                        <h1 className="mt-1 font-display text-2xl sm:text-3xl" style={{ color: 'var(--sp-text)' }}>
                            {isLoading ? 'Loading profile...' : (user ? user.name : 'Guest Mode')}
                        </h1>
                        <p className="mt-1 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                            {user
                                ? `${user.email} · Plan: ${user.planLabel}`
                                : 'Sign in to save your plan preferences and account details to your profile.'}
                        </p>
                        {subscription && (
                            <p
                                className="mt-1.5 inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold"
                                style={{ color: 'var(--sp-success)' }}
                            >
                                <Crown size={14} weight="bold" aria-hidden="true" />
                                <span>
                                    Active · {subscription.remainingDays} days left (until {formattedExpiry})
                                </span>
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    {user ? (
                        <>
                            {user.role === 'ADMIN' && (
                                <Link
                                    href="/admin"
                                    className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center gap-2 px-4 text-xs"
                                    style={{ borderColor: 'var(--sp-accent)', color: 'var(--sp-accent)' }}
                                >
                                    <ShieldCheck size={16} weight="bold" aria-hidden="true" />
                                    <span>Admin Panel</span>
                                </Link>
                            )}
                            <Link href="/pricing" className="sp-btn-primary chamfer-sm inline-flex min-h-11 items-center px-5 text-xs">
                                {subscription ? 'Extend Plan' : 'Choose Plan'}
                            </Link>
                            <button
                                type="button"
                                onClick={() => void handleSignOut()}
                                className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center gap-2 px-4 text-xs"
                            >
                                <SignOut size={16} weight="bold" aria-hidden="true" />
                                <span>Sign Out</span>
                            </button>
                        </>
                    ) : (
                        <Link href="/login" className="sp-btn-primary chamfer-sm inline-flex min-h-11 items-center px-5 text-xs">
                            Sign In
                        </Link>
                    )}
                </div>
            </div>

            <section className="mt-12">
                <div className="flex items-center gap-2.5">
                    <Heart size={20} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                    <h2 className="font-display text-2xl" style={{ color: 'var(--sp-text)' }}>
                        Favorite Games ({favoriteGames.length})
                    </h2>
                </div>

                {favoriteGames.length === 0 ? (
                    <div className="sp-surface chamfer-md mt-5 p-8 text-center">
                        <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                            No favorite games saved yet. Click the heart icon on any game in the catalog to add it here.
                        </p>
                        <Link
                            href="/games"
                            className="sp-btn-primary chamfer-sm mt-5 inline-flex min-h-11 items-center px-5 text-xs"
                        >
                            Browse Game Catalog
                        </Link>
                    </div>
                ) : (
                    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {favoriteGames.map((game) => (
                            <GameCard key={game.slug} game={game} />
                        ))}
                    </div>
                )}
            </section>

            <section className="mt-14">
                <div className="flex items-center gap-2.5">
                    <ClockCounterClockwise size={20} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                    <h2 className="font-display text-2xl" style={{ color: 'var(--sp-text)' }}>
                        Recently Viewed ({recentGames.length})
                    </h2>
                </div>

                {recentGames.length === 0 ? (
                    <div className="sp-surface chamfer-md mt-5 p-8 text-center">
                        <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                            Your history is empty. Open any game detail page to track your recent activity here.
                        </p>
                    </div>
                ) : (
                    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {recentGames.map((game) => (
                            <GameCard key={game.slug} game={game} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
