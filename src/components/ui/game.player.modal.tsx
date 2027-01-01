'use client';

import { useEffect, useRef, useState } from 'react';
import {
    ArrowClockwise,
    ArrowSquareOut,
    CornersIn,
    CornersOut,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { getGamePlayInfo, type GameItem } from '../../data/games.data';
import { isFreeGameTier } from '../../lib/game-slug';
import { useAccount } from '../../context/account.context';
import { PremiumPaywallModal } from './premium.paywall.modal';

interface GamePlayerModalProps {
    game: GameItem | undefined;
    onClose: () => void;
}

export function GamePlayerModal({ game, onClose }: GamePlayerModalProps) {
    const { hasPremiumAccess, isLoading: isAccountLoading } = useAccount();
    const containerRef = useRef<HTMLDivElement>(undefined as unknown as HTMLDivElement);
    const [reloadKey, setReloadKey] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [loadedKey, setLoadedKey] = useState<string | undefined>(undefined);

    const playInfo = game ? getGamePlayInfo(game.slug) : undefined;
    const isFreeGame = game ? isFreeGameTier(game.tier) : false;
    const canPlay = isFreeGame || hasPremiumAccess;
    const iframeKey = game ? `${game.slug}-${reloadKey}` : '';
    const isLoading = Boolean(game && playInfo && loadedKey !== iframeKey);

    useEffect(() => {
        if (!game || !canPlay) {
            return;
        }
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function handleFullscreenChange(): void {
            setIsFullscreen(Boolean(document.fullscreenElement));
        }

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, [game, canPlay]);

    if (!game) {
        return undefined;
    }

    if (!isFreeGame && isAccountLoading) {
        return (
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Memverifikasi akses Premium"
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050811]/90 p-6 text-center"
            >
                <span
                    className="h-9 w-9 animate-spin rounded-full border-2 border-slate-700"
                    style={{ borderTopColor: 'var(--sp-accent)' }}
                    aria-hidden="true"
                />
                <p className="mt-3 font-mono-tech text-xs uppercase tracking-widest text-slate-300">
                    Memverifikasi akses SkyPlay Premium...
                </p>
            </div>
        );
    }

    if (!canPlay) {
        return <PremiumPaywallModal game={game} onClose={onClose} />;
    }

    async function handleToggleFullscreen(): Promise<void> {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
                return;
            }
            if (containerRef.current) {
                await containerRef.current.requestFullscreen();
            }
        } catch {
            // Browser denied fullscreen request
        }
    }

    function handleReload(): void {
        setReloadKey((prev) => prev + 1);
    }

    return (
        <div
            ref={containerRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Playing ${game.title}`}
            className="fixed inset-0 z-50 flex flex-col bg-[#050811]"
        >
            <header
                className="flex shrink-0 items-center justify-between gap-3 border-b px-3 py-2.5 sm:px-5"
                style={{
                    backgroundColor: 'var(--sp-bg-elevated)',
                    borderColor: 'var(--sp-border-strong)',
                }}
            >
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                            backgroundColor: isLoading ? 'var(--sp-accent)' : 'var(--sp-success)',
                        }}
                        aria-hidden="true"
                    />
                    <div className="min-w-0">
                        <h2 className="truncate font-display text-sm sm:text-base" style={{ color: 'var(--sp-text)' }}>
                            {game.title}
                        </h2>
                        <p className="truncate font-mono-tech text-[10px] uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                            {playInfo?.engine ?? 'WASM Engine'} · {game.developer}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={handleReload}
                        title="Reload game"
                        className="sp-panel chamfer-sm flex h-9 items-center gap-1.5 px-2.5 font-mono-tech text-xs font-semibold transition-colors hover:border-[var(--sp-accent)]"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
                        <span className="hidden md:inline">Reload</span>
                    </button>

                    {playInfo && (
                        <a
                            href={playInfo.playUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open in new tab"
                            className="sp-panel chamfer-sm flex h-9 items-center gap-1.5 px-2.5 font-mono-tech text-xs font-semibold transition-colors hover:border-[var(--sp-accent)]"
                            style={{ color: 'var(--sp-text)' }}
                        >
                            <ArrowSquareOut size={15} weight="bold" aria-hidden="true" />
                            <span className="hidden md:inline">New Tab</span>
                        </a>
                    )}

                    <button
                        type="button"
                        onClick={() => void handleToggleFullscreen()}
                        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        className="sp-panel chamfer-sm flex h-9 items-center gap-1.5 px-2.5 font-mono-tech text-xs font-semibold transition-colors hover:border-[var(--sp-accent)]"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        {isFullscreen ? (
                            <CornersIn size={15} weight="bold" aria-hidden="true" />
                        ) : (
                            <CornersOut size={15} weight="bold" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close game player"
                        className="chamfer-sm flex h-9 w-9 items-center justify-center border transition-colors hover:bg-red-500/20"
                        style={{
                            borderColor: 'var(--sp-border-strong)',
                            backgroundColor: 'var(--sp-bg-panel)',
                            color: 'var(--sp-text)',
                        }}
                    >
                        <X size={16} weight="bold" aria-hidden="true" />
                    </button>
                </div>
            </header>

            <div className="relative flex-1 bg-black">
                {!playInfo ? (
                    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                        <WarningCircle size={40} weight="bold" style={{ color: 'var(--sp-danger)' }} aria-hidden="true" />
                        <p className="mt-3 font-display text-lg text-white">Runtime game tidak ditemukan</p>
                        <p className="mt-1 max-w-md text-xs text-slate-400">
                            Slug &quot;{game.slug}&quot; belum memiliki rute runtime di SkyPlay Cloud.
                        </p>
                    </div>
                ) : (
                    <>
                        {isLoading && (
                            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#050811]/90 text-center">
                                <span
                                    className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700"
                                    style={{ borderTopColor: 'var(--sp-accent)' }}
                                    aria-hidden="true"
                                />
                                <p className="mt-3 font-mono-tech text-xs uppercase tracking-widest text-slate-300">
                                    Memuat runtime {playInfo.engine}...
                                </p>
                            </div>
                        )}
                        <iframe
                            key={iframeKey}
                            src={playInfo.playUrl}
                            title={game.title}
                            onLoad={() => setLoadedKey(iframeKey)}
                            className="h-full w-full border-0 bg-black"
                            allow="autoplay; fullscreen; gamepad; pointer-lock; cross-origin-isolated; clipboard-read; clipboard-write"
                            allowFullScreen
                        />
                    </>
                )}
            </div>
        </div>
    );
}
