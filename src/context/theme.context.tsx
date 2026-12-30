'use client';

import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
    theme: ThemeMode;
    toggleTheme: (event?: ReactMouseEvent<HTMLElement>) => void;
}

interface ViewTransitionHandle {
    ready: Promise<void>;
    finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
    startViewTransition?: (updateCallback: () => void) => ViewTransitionHandle;
};

const THEME_STORAGE_KEY = 'skyplay_theme_mode';
const THEME_REVEAL_DURATION_MS = 520;
const THEME_FALLBACK_DURATION_MS = 400;

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
        return stored;
    }
    return 'dark';
}

function resolveTransitionOrigin(event?: ReactMouseEvent<HTMLElement>): { x: number; y: number } {
    if (event) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
            };
        }
        if (event.clientX > 0 || event.clientY > 0) {
            return { x: event.clientX, y: event.clientY };
        }
    }
    return {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
    };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<ThemeMode>('dark');
    const fallbackTimerRef = useRef<number | undefined>(undefined);
    const isHydratedRef = useRef(false);

    useEffect(() => {
        const stored = getInitialTheme();
        isHydratedRef.current = true;
        setTheme(stored);
        document.documentElement.setAttribute('data-theme', stored);
    }, []);

    useEffect(() => {
        if (!isHydratedRef.current) {
            return;
        }
        document.documentElement.setAttribute('data-theme', theme);
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }, [theme]);

    useEffect(() => {
        return () => {
            if (fallbackTimerRef.current !== undefined) {
                window.clearTimeout(fallbackTimerRef.current);
            }
            document.documentElement.classList.remove('theme-transitioning', 'theme-vt-active');
        };
    }, []);

    function toggleTheme(event?: ReactMouseEvent<HTMLElement>): void {
        const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (prefersReduced) {
            setTheme(nextTheme);
            return;
        }

        const doc = document as DocumentWithViewTransition;
        if (typeof doc.startViewTransition !== 'function') {
            document.documentElement.classList.add('theme-transitioning');
            setTheme(nextTheme);
            if (fallbackTimerRef.current !== undefined) {
                window.clearTimeout(fallbackTimerRef.current);
            }
            fallbackTimerRef.current = window.setTimeout(() => {
                document.documentElement.classList.remove('theme-transitioning');
                fallbackTimerRef.current = undefined;
            }, THEME_FALLBACK_DURATION_MS);
            return;
        }

        const { x, y } = resolveTransitionOrigin(event);
        const endRadius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );

        document.documentElement.classList.add('theme-vt-active');

        const transition = doc.startViewTransition(() => {
            flushSync(() => {
                setTheme(nextTheme);
            });
            document.documentElement.setAttribute('data-theme', nextTheme);
        });

        transition.ready
            .then(() => {
                document.documentElement.animate(
                    {
                        clipPath: [
                            `circle(0px at ${x}px ${y}px)`,
                            `circle(${endRadius}px at ${x}px ${y}px)`,
                        ],
                    },
                    {
                        duration: THEME_REVEAL_DURATION_MS,
                        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                        pseudoElement: '::view-transition-new(root)',
                    }
                );
            })
            .catch(() => {
                document.documentElement.classList.remove('theme-vt-active');
            });

        transition.finished
            .finally(() => {
                document.documentElement.classList.remove('theme-vt-active');
            })
            .catch(() => {
                document.documentElement.classList.remove('theme-vt-active');
            });
    }

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return ctx;
}
