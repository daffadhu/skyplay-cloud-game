import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSessionUser } from '@/lib/session';
import { getVerifiedAdminUser } from '@/lib/admin-auth';
import { AdminShell } from '@/components/admin/admin.shell';

export default async function AdminLayout({ children }: { children: ReactNode }) {
    const sessionUser = await getServerSessionUser();
    if (!sessionUser) {
        redirect('/login?redirect=/admin');
    }

    const adminUser = await getVerifiedAdminUser();
    if (!adminUser) {
        return (
            <div className="admin-futuristic-scope relative flex min-h-[100dvh] items-center justify-center px-6">
                <div aria-hidden="true" className="adm-ambient pointer-events-none fixed inset-0" />
                <div className="adm-card chamfer-md relative z-10 w-full max-w-md rounded-xl p-8">
                    <p
                        className="font-mono-tech text-xs font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--adm-danger)' }}
                    >
                        403 Forbidden
                    </p>
                    <h1 className="font-display mt-2 text-xl tracking-tight">
                        Akses Khusus Administrator
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--adm-muted)' }}>
                        Akun <span className="font-mono-tech">{sessionUser.email}</span> tidak memiliki role{' '}
                        <span className="font-mono-tech">ADMIN</span>. Set <span className="font-mono-tech">ADMIN_EMAIL</span>{' '}
                        di <span className="font-mono-tech">.env.local</span> lalu jalankan{' '}
                        <span className="font-mono-tech">npm run db:seed</span> untuk promosi akun.
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                        <Link
                            href="/dashboard"
                            className="adm-btn-primary chamfer-sm inline-flex items-center px-4 py-2.5 font-mono-tech text-xs uppercase tracking-wider"
                        >
                            Kembali ke Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <AdminShell adminName={adminUser.name} adminEmail={adminUser.email}>
            {children}
        </AdminShell>
    );
}
