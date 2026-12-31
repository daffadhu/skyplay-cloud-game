'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, MagnifyingGlass, X } from '@phosphor-icons/react';
import { GAMES_CATALOG, type GameItem } from '../../data/games.data';
import { useSound } from '../../context/sound.context';

interface QuickSearchModalProps {
    open: boolean;
    onClose: () => void;
}

export function QuickSearchModal({ open, onClose }: QuickSearchModalProps) {
    const [query, setQuery] = useState('');
    const [catalog, setCatalog] = useState<GameItem[]>(GAMES_CATALOG);
    const inputRef = useRef<HTMLInputElement>(undefined as unknown as HTMLInputElement);
    const router = useRouter();
    const { playCue } = useSound();

    useEffect(() => {
        if (!open) {
            setQuery('');
            return;
        }
        playCue('open');
        let cancelled = false;
        void fetch('/api/games')
            .then((response) => response.json() as Promise<{ games?: GameItem[] }>)
            .then((json) => {
                if (!cancelled && Array.isArray(json.games) && json.games.length > 0) {
                    setCatalog(json.games);
                }
            })
            .catch(() => {
                // Keep fallback catalog on network error
            });

        const focusTimer = window.setTimeout(() => {
            inputRef.current?.focus();
        }, 60);

        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                onClose();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            cancelled = true;
            window.clearTimeout(focusTimer);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose, playCue]);

    const results = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) {
            return catalog.slice(0, 6);
        }
        return catalog.filter(
            (game) =>
                game.title.toLowerCase().includes(trimmed) ||
                game.developer.toLowerCase().includes(trimmed) ||
                game.genres.some((genre) => genre.toLowerCase().includes(trimmed)),
        ).slice(0, 8);
    }, [catalog, query]);

    return (
        <AnimatePresence>
            {open && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Quick search game catalog"
                    className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0"
                        style={{ backgroundColor: 'var(--sp-scrim)' }}
                    />

                    <motion.div
                        initial={{ opacity: 0, y: -16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="sp-surface chamfer-lg relative z-10 w-full max-w-2xl overflow-hidden shadow-2xl"
                    >
                        <div className="flex items-center gap-3 border-b px-4 py-3.5" style={{ borderColor: 'var(--sp-border)' }}>
                            <MagnifyingGlass size={20} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                            <input
                                ref={inputRef}
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Escape') {
                                        event.preventDefault();
                                        onClose();
                                        return;
                                    }
                                    if (event.key === 'Enter' && results[0]) {
                                        playCue('click');
                                        onClose();
                                        router.push(`/games/${results[0].slug}`);
                                    }
                                }}
                                placeholder="Search games, genres, or studios..."
                                aria-label="Type a game title to search"
                                className="min-h-10 flex-1 bg-transparent text-sm outline-none"
                                style={{ color: 'var(--sp-text)' }}
                            />
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close quick search"
                                className="sp-panel chamfer-sm flex h-10 w-10 items-center justify-center"
                                style={{ color: 'var(--sp-text)' }}
                            >
                                <X size={16} weight="bold" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="max-h-[60dvh] overflow-y-auto p-3">
                            <p className="px-2 pb-2 font-mono-tech text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                {query.trim() ? `Search results (${results.length})` : 'Quick picks'}
                            </p>

                            {results.length === 0 ? (
                                <div className="px-4 py-10 text-center text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                                    No games found for "{query}". Try another keyword or browse the full catalog.
                                </div>
                            ) : (
                                <ul className="flex flex-col gap-1.5">
                                    {results.map((game) => (
                                        <li key={game.slug}>
                                            <Link
                                                href={`/games/${game.slug}`}
                                                onClick={() => {
                                                    playCue('click');
                                                    onClose();
                                                }}
                                                className="chamfer-sm flex min-h-14 items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-[var(--sp-accent-surface)]"
                                            >
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <img
                                                        src={game.headerImage}
                                                        alt={game.title}
                                                        width={92}
                                                        height={43}
                                                        className="h-11 w-20 shrink-0 object-cover"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="truncate text-sm font-bold" style={{ color: 'var(--sp-text)' }}>
                                                            {game.title}
                                                        </div>
                                                        <div className="truncate font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                                                            {game.genres.join(' · ')} · {game.releaseYear}
                                                        </div>
                                                    </div>
                                                </div>
                                                <ArrowRight size={16} weight="bold" className="shrink-0" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
