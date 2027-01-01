'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Crown, LockKey, SignIn, X } from '@phosphor-icons/react';
import type { GameItem } from '../../data/games.data';
import { useAccount } from '../../context/account.context';

interface PremiumPaywallModalProps {
    game: GameItem | undefined;
    onClose: () => void;
}

const PREMIUM_PERKS: string[] = [
    'Akses penuh seluruh katalog game SkyPlay Cloud',
    'Main instan langsung di browser tanpa download',
    'Paket fleksibel Harian, Mingguan, atau Bulanan via QRIS',
];

export function PremiumPaywallModal({ game, onClose }: PremiumPaywallModalProps) {
    const { user } = useAccount();

    useEffect(() => {
        if (!game) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                onClose();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [game, onClose]);

    const loginRedirectHref = game
        ? `/login?redirect=${encodeURIComponent(`/games/${game.slug}`)}`
        : '/login?redirect=/pricing';

    return (
        <AnimatePresence>
            {game && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="premium-paywall-title"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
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
                        initial={{ opacity: 0, scale: 0.96, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="sp-surface chamfer-lg relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto p-6 sm:p-8"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <span
                                    className="chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                    style={{
                                        backgroundColor: 'var(--sp-accent-surface)',
                                        color: 'var(--sp-accent)',
                                    }}
                                >
                                    <LockKey size={22} weight="bold" aria-hidden="true" />
                                </span>
                                <div>
                                    <p
                                        className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest"
                                        style={{ color: 'var(--sp-accent)' }}
                                    >
                                        SKYPLAY PREMIUM REQUIRED
                                    </p>
                                    <h2
                                        id="premium-paywall-title"
                                        className="mt-0.5 font-display text-xl sm:text-2xl"
                                        style={{ color: 'var(--sp-text)' }}
                                    >
                                        Aktifkan Premium untuk Bermain
                                    </h2>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup dialog"
                                className="sp-panel chamfer-sm flex h-10 w-10 shrink-0 items-center justify-center"
                                style={{ color: 'var(--sp-text)' }}
                            >
                                <X size={18} weight="bold" aria-hidden="true" />
                            </button>
                        </div>

                        <div
                            className="sp-panel chamfer-md mt-5 flex items-center gap-4 border p-3.5"
                            style={{ borderColor: 'var(--sp-border)' }}
                        >
                            <img
                                src={game.coverImage}
                                alt={`${game.title} cover`}
                                width={60}
                                height={90}
                                className="chamfer-sm h-18 w-12 shrink-0 object-cover"
                            />
                            <div className="min-w-0">
                                <p className="truncate font-display text-base" style={{ color: 'var(--sp-text)' }}>
                                    {game.title}
                                </p>
                                <p
                                    className="mt-0.5 truncate font-mono-tech text-xs"
                                    style={{ color: 'var(--sp-text-muted)' }}
                                >
                                    {game.developer} · {game.releaseYear}
                                </p>
                                <span
                                    className="chamfer-sm mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
                                    style={{
                                        backgroundColor: 'var(--sp-accent-surface)',
                                        color: 'var(--sp-accent)',
                                    }}
                                >
                                    <Crown size={12} weight="bold" aria-hidden="true" />
                                    <span>{game.tier} Access</span>
                                </span>
                            </div>
                        </div>

                        <p className="mt-5 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                            {user
                                ? `Halo ${user.name}, akun kamu saat ini belum memiliki paket Premium aktif. Pilih paket untuk langsung membuka akses bermain ${game.title}.`
                                : `Untuk memainkan ${game.title}, masuk ke akun SkyPlay kamu lalu aktifkan paket Premium terlebih dahulu.`}
                        </p>

                        <ul
                            className="mt-5 flex flex-col gap-2.5 border-t pt-5"
                            style={{ borderColor: 'var(--sp-border)' }}
                        >
                            {PREMIUM_PERKS.map((perk) => (
                                <li
                                    key={perk}
                                    className="flex items-start gap-2.5 text-xs sm:text-sm"
                                    style={{ color: 'var(--sp-text)' }}
                                >
                                    <Check
                                        size={16}
                                        weight="bold"
                                        className="mt-0.5 shrink-0"
                                        style={{ color: 'var(--sp-accent)' }}
                                        aria-hidden="true"
                                    />
                                    <span>{perk}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                            {user ? (
                                <>
                                    <Link
                                        href="/pricing"
                                        onClick={onClose}
                                        className="sp-btn-primary chamfer-sm flex min-h-12 flex-1 items-center justify-center gap-2 px-5 text-xs"
                                    >
                                        <Crown size={16} weight="bold" aria-hidden="true" />
                                        <span>Pilih Paket Premium</span>
                                        <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="sp-btn-outline chamfer-sm flex min-h-12 items-center justify-center px-5 text-xs"
                                    >
                                        Nanti Saja
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href={loginRedirectHref}
                                        onClick={onClose}
                                        className="sp-btn-primary chamfer-sm flex min-h-12 flex-1 items-center justify-center gap-2 px-5 text-xs"
                                    >
                                        <SignIn size={16} weight="bold" aria-hidden="true" />
                                        <span>Masuk ke Akun</span>
                                    </Link>
                                    <Link
                                        href="/pricing"
                                        onClick={onClose}
                                        className="sp-btn-outline chamfer-sm flex min-h-12 items-center justify-center gap-2 px-5 text-xs"
                                    >
                                        <Crown size={16} weight="bold" aria-hidden="true" />
                                        <span>Lihat Paket</span>
                                    </Link>
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
