import Link from 'next/link';
import { Compass } from '@phosphor-icons/react/ssr';

export default function AdminNotFound() {
    return (
        <div className="admin-minimal-scope flex min-h-[70dvh] items-center justify-center px-6 py-16">
            <div
                className="w-full max-w-md border-t border-b py-8"
                style={{ borderColor: 'var(--adm-border)' }}
            >
                <div className="flex items-center gap-2">
                    <Compass
                        size={18}
                        weight="duotone"
                        style={{ color: 'var(--adm-muted)' }}
                        aria-hidden="true"
                    />
                    <p
                        className="font-mono text-xs uppercase tracking-widest"
                        style={{ color: 'var(--adm-muted)' }}
                    >
                        404 Not Found
                    </p>
                </div>

                <h1 className="mt-2 text-xl font-semibold tracking-tight">
                    Halaman admin tidak ditemukan
                </h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--adm-muted)' }}>
                    Rute atau data yang diminta tidak tersedia di panel administrator SkyPlay Cloud.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                        href="/admin"
                        className="inline-flex min-h-11 items-center rounded px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                        style={{
                            backgroundColor: 'var(--adm-accent)',
                            color: 'var(--adm-accent-ink)',
                        }}
                    >
                        Kembali ke Admin
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex min-h-11 items-center rounded border px-4 py-2 text-xs font-semibold transition-colors"
                        style={{
                            borderColor: 'var(--adm-border-strong)',
                            color: 'var(--adm-text)',
                        }}
                    >
                        Ke Beranda
                    </Link>
                </div>
            </div>
        </div>
    );
}
