'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { authClient } from '@/lib/auth-client';

export interface AccountSubscription {
    planId: string;
    planName: string;
    status: string;
    startsAt: string;
    endsAt: string;
    remainingDays: number;
}

export interface SessionPreference {
    targetDevice: 'desktop' | 'laptop' | 'mobile' | 'tv';
    serverNode: 'jkt' | 'sgp' | 'tyo';
    inputMode: string;
    resolution: string;
}

export interface AccountUser {
    id: string;
    name: string;
    email: string;
    image?: string;
    role: string;
    planLabel: string;
}

interface MeApiResponse {
    user: AccountUser;
    subscription?: AccountSubscription;
    favoriteSlugs: string[];
    recentSlugs: string[];
    sessionPreference?: SessionPreference;
}

interface AccountContextValue {
    user: AccountUser | undefined;
    subscription: AccountSubscription | undefined;
    hasPremiumAccess: boolean;
    sessionPreference: SessionPreference | undefined;
    favoriteSlugs: string[];
    recentSlugs: string[];
    isLoading: boolean;
    logout: () => Promise<void>;
    toggleFavorite: (slug: string) => void;
    recordRecent: (slug: string) => void;
    saveSessionPreference: (pref: SessionPreference) => Promise<boolean>;
    refreshProfile: () => Promise<void>;
}

const GUEST_FAVORITES_KEY = 'skyplay_favorites';
const GUEST_RECENT_KEY = 'skyplay_recent';
const LEGACY_USER_KEY = 'skyplay_user';

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

function readGuestStringArray(key: string): string[] {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) {
            return [];
        }
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return parsed.filter((item): item is string => typeof item === 'string');
        }
        return [];
    } catch {
        return [];
    }
}

export function AccountProvider({ children }: { children: ReactNode }) {
    const { data: sessionData, isPending: isSessionPending } = authClient.useSession();
    const [user, setUser] = useState<AccountUser | undefined>(undefined);
    const [subscription, setSubscription] = useState<AccountSubscription | undefined>(undefined);
    const [sessionPreference, setSessionPreference] = useState<SessionPreference | undefined>(undefined);
    const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>([]);
    const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
    const [isProfileLoading, setIsProfileLoading] = useState(false);
    const migratedUserIdRef = useRef<string | undefined>(undefined);

    const sessionUserId = sessionData?.user?.id;

    const refreshProfile = useCallback(async () => {
        setIsProfileLoading(true);
        try {
            const response = await fetch('/api/me', { credentials: 'include', cache: 'no-store' });
            if (!response.ok) {
                setUser(undefined);
                setSubscription(undefined);
                setSessionPreference(undefined);
                return;
            }
            const data = (await response.json()) as MeApiResponse;
            setUser(data.user);
            setSubscription(data.subscription);
            setSessionPreference(data.sessionPreference);
            setFavoriteSlugs(data.favoriteSlugs);
            setRecentSlugs(data.recentSlugs);
        } catch {
            // Keep existing state on transient network errors
        } finally {
            setIsProfileLoading(false);
        }
    }, []);

    useEffect(() => {
        // Clean up legacy localStorage user preview key
        try {
            window.localStorage.removeItem(LEGACY_USER_KEY);
        } catch {
            // Ignore storage errors
        }
    }, []);

    useEffect(() => {
        if (isSessionPending) {
            return;
        }

        if (!sessionUserId) {
            setUser(undefined);
            setSubscription(undefined);
            setSessionPreference(undefined);
            setFavoriteSlugs(readGuestStringArray(GUEST_FAVORITES_KEY));
            setRecentSlugs(readGuestStringArray(GUEST_RECENT_KEY));
            return;
        }

        let cancelled = false;

        async function hydrateAndMigrate(): Promise<void> {
            // Migrate any guest favorites/recent from localStorage on first login
            if (migratedUserIdRef.current !== sessionUserId) {
                migratedUserIdRef.current = sessionUserId;
                const guestFavorites = readGuestStringArray(GUEST_FAVORITES_KEY);
                const guestRecent = readGuestStringArray(GUEST_RECENT_KEY);

                if (guestFavorites.length > 0 || guestRecent.length > 0) {
                    await Promise.allSettled([
                        ...guestFavorites.map((slug) =>
                            fetch('/api/favorites', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({ slug }),
                            }),
                        ),
                        ...guestRecent.map((slug) =>
                            fetch('/api/recent', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({ slug }),
                            }),
                        ),
                    ]);
                    try {
                        window.localStorage.removeItem(GUEST_FAVORITES_KEY);
                        window.localStorage.removeItem(GUEST_RECENT_KEY);
                    } catch {
                        // Ignore storage errors
                    }
                }
            }

            if (!cancelled) {
                await refreshProfile();
            }
        }

        void hydrateAndMigrate();

        return () => {
            cancelled = true;
        };
    }, [isSessionPending, sessionUserId, refreshProfile]);

    const logout = useCallback(async () => {
        try {
            await authClient.signOut();
        } finally {
            setUser(undefined);
            setSubscription(undefined);
            setSessionPreference(undefined);
            setFavoriteSlugs([]);
            setRecentSlugs([]);
        }
    }, []);

    const toggleFavorite = useCallback(
        (slug: string) => {
            const exists = favoriteSlugs.includes(slug);
            const nextSlugs = exists
                ? favoriteSlugs.filter((item) => item !== slug)
                : [slug, ...favoriteSlugs];
            setFavoriteSlugs(nextSlugs);

            if (!user) {
                try {
                    window.localStorage.setItem(GUEST_FAVORITES_KEY, JSON.stringify(nextSlugs));
                } catch {
                    // Ignore storage errors
                }
                return;
            }

            const request = exists
                ? fetch(`/api/favorites/${encodeURIComponent(slug)}`, {
                      method: 'DELETE',
                      credentials: 'include',
                  })
                : fetch('/api/favorites', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      credentials: 'include',
                      body: JSON.stringify({ slug }),
                  });

            void request.catch(() => {
                void refreshProfile();
            });
        },
        [favoriteSlugs, user, refreshProfile],
    );

    const recordRecent = useCallback(
        (slug: string) => {
            setRecentSlugs((prev) => {
                const next = [slug, ...prev.filter((item) => item !== slug)].slice(0, 8);
                if (!user) {
                    try {
                        window.localStorage.setItem(GUEST_RECENT_KEY, JSON.stringify(next));
                    } catch {
                        // Ignore storage errors
                    }
                }
                return next;
            });

            if (user) {
                void fetch('/api/recent', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ slug }),
                }).catch(() => {
                    // Non-fatal recent sync error
                });
            }
        },
        [user],
    );

    const saveSessionPreference = useCallback(
        async (pref: SessionPreference): Promise<boolean> => {
            setSessionPreference(pref);
            if (!user) {
                return true;
            }
            try {
                const response = await fetch('/api/preferences/session', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(pref),
                });
                return response.ok;
            } catch {
                return false;
            }
        },
        [user],
    );

    const hasPremiumAccess = Boolean(
        user &&
            (user.role === 'ADMIN' ||
                (subscription && subscription.status === 'ACTIVE' && subscription.remainingDays > 0)),
    );

    return (
        <AccountContext.Provider
            value={{
                user,
                subscription,
                hasPremiumAccess,
                sessionPreference,
                favoriteSlugs,
                recentSlugs,
                isLoading: isSessionPending || isProfileLoading,
                logout,
                toggleFavorite,
                recordRecent,
                saveSessionPreference,
                refreshProfile,
            }}
        >
            {children}
        </AccountContext.Provider>
    );
}

export function useAccount(): AccountContextValue {
    const ctx = useContext(AccountContext);
    if (!ctx) {
        throw new Error('useAccount must be used within AccountProvider');
    }
    return ctx;
}
