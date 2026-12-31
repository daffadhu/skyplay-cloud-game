'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowClockwise, WarningOctagon } from '@phosphor-icons/react';

interface AdminErrorProps {
    error: unknown;
    retry: () => void;
}

function extractErrorDigest(error: unknown): string | undefined {
    if (error instanceof Error && 'digest' in error && typeof error.digest === 'string') {
        return error.digest;
    }
    return undefined;
}

export default function AdminError({ error, retry }: AdminErrorProps) {
    const digest = extractErrorDigest(error);

    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="admin-minimal-scope flex min-h-[70dvh] items-center justify-center px-6 py-16">
            <div
                className="w-full max-w-md border-t border-b py-8"
                style={{ borderColor: 'var(--adm-border)' }}
            >
                <div className="flex items-center gap-2">
                    <WarningOctagon
                        size={18}
                        weight="duotone"
                        style={{ color: 'var(--adm-danger)' }}
                        aria-hidden="true"
                    />
                    <p
                        className="font-mono text-xs uppercase tracking-widest"
                        style={{ color: 'var(--adm-danger)' }}
                    >
                        500 Internal Error
                    </p>
                </div>

                <h1 className="mt-2 text-xl font-semibold tracking-tight">
                    Gagal memuat halaman admin
                </h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--adm-muted)' }}>
                    Terjadi kesalahan saat memproses data panel administrator. Coba muat ulang halaman ini atau kembali ke ringkasan admin.
                </p>

                {digest ? (
                    <p
                        className="mt-4 rounded border px-3 py-2 font-mono text-xs"
                        style={{
                            borderColor: 'var(--adm-border)',
                            backgroundColor: 'var(--adm-hover)',
                            color: 'var(--adm-muted)',
                        }}
                    >
                        Ref: <span style={{ color: 'var(--adm-text)' }}>{digest}</span>
                    </p>
                ) : undefined}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => retry()}
                        className="inline-flex min-h-11 items-center gap-2 rounded px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                        style={{
                            backgroundColor: 'var(--adm-accent)',
                            color: 'var(--adm-accent-ink)',
                        }}
                    >
                        <ArrowClockwise size={14} weight="bold" aria-hidden="true" />
                        <span>Coba lagi</span>
                    </button>
                    <Link
                        href="/admin"
                        className="inline-flex min-h-11 items-center rounded border px-4 py-2 text-xs font-semibold transition-colors"
                        style={{
                            borderColor: 'var(--adm-border-strong)',
                            color: 'var(--adm-text)',
                        }}
                    >
                        Kembali ke Admin
                    </Link>
                </div>
            </div>
        </div>
    );
}
