'use client';

import Link from 'next/link';
import { EnvelopeSimple } from '@phosphor-icons/react';

export function Footer() {
    return (
        <footer
            className="mt-20 border-t"
            style={{
                backgroundColor: 'var(--sp-bg-elevated)',
                borderColor: 'var(--sp-border)',
            }}
        >
            <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
                <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
                    <div className="md:col-span-5">
                        <Link href="/" className="inline-flex items-center gap-3">
                            <span
                                className="chamfer-sm flex h-9 w-9 items-center justify-center font-display text-sm font-bold"
                                style={{ backgroundColor: 'var(--sp-accent)', color: 'var(--sp-accent-ink)' }}
                                aria-hidden="true"
                            >
                                SP
                            </span>
                            <span className="font-display text-lg tracking-wider" style={{ color: 'var(--sp-text)' }}>
                                SKYPLAY<span style={{ color: 'var(--sp-accent)' }}>//CLOUD</span>
                            </span>
                        </Link>
                        <p className="mt-4 max-w-md text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                            One universe, your games, anywhere. Stream AAA PC titles from cloud servers to your
                            desktop, laptop, phone, and Smart TV with zero massive downloads.
                        </p>
                        <a
                            href="mailto:support@skyplaycloud.id"
                            className="mt-5 inline-flex min-h-11 items-center gap-2 font-mono-tech text-xs font-medium transition-colors hover:underline"
                            style={{ color: 'var(--sp-accent-soft)' }}
                        >
                            <EnvelopeSimple size={16} weight="bold" aria-hidden="true" />
                            <span>support@skyplaycloud.id</span>
                        </a>
                    </div>

                    <div className="md:col-span-2">
                        <h3 className="font-mono-tech text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            Explore
                        </h3>
                        <ul className="mt-4 flex flex-col gap-2 text-sm">
                            <li>
                                <Link href="/games" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Game Catalog
                                </Link>
                            </li>
                            <li>
                                <Link href="/pricing" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Pricing Plans
                                </Link>
                            </li>
                            <li>
                                <Link href="/about" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    About SkyPlay
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div className="md:col-span-2">
                        <h3 className="font-mono-tech text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            Support
                        </h3>
                        <ul className="mt-4 flex flex-col gap-2 text-sm">
                            <li>
                                <Link href="/support" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Help Center
                                </Link>
                            </li>
                            <li>
                                <Link href="/dashboard" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Account &amp; Favorites
                                </Link>
                            </li>
                            <li>
                                <Link href="/login" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Sign In / Sign Up
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div className="md:col-span-3">
                        <h3 className="font-mono-tech text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            Legal &amp; Status
                        </h3>
                        <ul className="mt-4 flex flex-col gap-2 text-sm">
                            <li>
                                <Link href="/privacy" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Privacy Policy
                                </Link>
                            </li>
                            <li>
                                <Link href="/terms" className="inline-flex min-h-9 items-center transition-colors hover:underline" style={{ color: 'var(--sp-text-muted)' }}>
                                    Terms of Service
                                </Link>
                            </li>
                        </ul>
                        <p className="mt-4 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                            Status: Frontend Preview (Streaming coming soon)
                        </p>
                    </div>
                </div>

                <div
                    className="mt-10 flex flex-col items-start justify-between gap-3 border-t pt-6 font-mono-tech text-xs sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}
                >
                    <span>© 2026 SKYPLAY CLOUD GAMING</span>
                    <span>BUILT FOR CROSS-DEVICE PLAY</span>
                </div>
            </div>
        </footer>
    );
}
