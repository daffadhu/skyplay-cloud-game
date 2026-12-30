'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface AccountUser {
    name: string;
    email: string;
    planLabel: string;
}

interface AccountContextValue {
    user: AccountUser | undefined;
    favoriteSlugs: string[];
    recentSlugs: string[];
    loginDemo: (name: string, email: string) => void;
    logout: () => void;
    toggleFavorite: (slug: string) => void;
    recordRecent: (slug: string) => void;
    selectPlanLabel: (planLabel: string) => void;
}

const USER_KEY = 'skyplay_user';
const FAVORITES_KEY = 'skyplay_favorites';
const RECENT_KEY = 'skyplay_recent';

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

function readStringArray(key: string): string[] {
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

function readStoredUser(): AccountUser | undefined {
    try {
        const raw = window.localStorage.getItem(USER_KEY);
        if (!raw) {
            return undefined;
        }
        const parsed: unknown = JSON.parse(raw);
        if (
            parsed &&
            typeof parsed === 'object' &&
            'name' in parsed &&
            'email' in parsed &&
            'planLabel' in parsed
        ) {
            const record = parsed as Record<string, unknown>;
            if (
                typeof record.name === 'string' &&
                typeof record.email === 'string' &&
                typeof record.planLabel === 'string'
            ) {
                return {
                    name: record.name,
                    email: record.email,
                    planLabel: record.planLabel,
                };
            }
        }
        return undefined;
    } catch {
        return undefined;
    }
}

export function AccountProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AccountUser | undefined>(undefined);
    const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>([]);
    const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
    const isHydratedRef = useRef(false);

    useEffect(() => {
        setUser(readStoredUser());
        setFavoriteSlugs(readStringArray(FAVORITES_KEY));
        setRecentSlugs(readStringArray(RECENT_KEY));
        isHydratedRef.current = true;
    }, []);

    useEffect(() => {
        if (!isHydratedRef.current) {
            return;
        }
        if (user) {
            window.localStorage.setItem(USER_KEY, JSON.stringify(user));
        } else {
            window.localStorage.removeItem(USER_KEY);
        }
    }, [user]);

    useEffect(() => {
        if (!isHydratedRef.current) {
            return;
        }
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteSlugs));
    }, [favoriteSlugs]);

    useEffect(() => {
        if (!isHydratedRef.current) {
            return;
        }
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentSlugs));
    }, [recentSlugs]);

    function loginDemo(name: string, email: string): void {
        setUser({
            name: name.trim() || 'SkyPlay Player',
            email: email.trim(),
            planLabel: 'No active plan',
        });
    }

    function logout(): void {
        setUser(undefined);
    }

    function toggleFavorite(slug: string): void {
        setFavoriteSlugs((prev) => (prev.includes(slug) ? prev.filter((item) => item !== slug) : [slug, ...prev]));
    }

    function recordRecent(slug: string): void {
        setRecentSlugs((prev) => [slug, ...prev.filter((item) => item !== slug)].slice(0, 8));
    }

    function selectPlanLabel(planLabel: string): void {
        setUser((prev) => {
            if (!prev) {
                return prev;
            }
            return { ...prev, planLabel };
        });
    }

    return (
        <AccountContext.Provider
            value={{
                user,
                favoriteSlugs,
                recentSlugs,
                loginDemo,
                logout,
                toggleFavorite,
                recordRecent,
                selectPlanLabel,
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
