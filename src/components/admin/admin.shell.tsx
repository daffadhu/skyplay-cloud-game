'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from '@/context/theme.context';
import { useHydratedReducedMotion } from './admin.primitives';
import { AdminMobileDrawer } from './admin-mobile-drawer';
import { ALL_ADMIN_NAV_ITEMS, getAdminInitials, isAdminNavActive } from './admin-nav.config';
import { AdminSidebar } from './admin-sidebar';

interface AdminShellProps {
    adminName: string;
    adminEmail: string;
    children: ReactNode;
}

export function AdminShell({ adminName, adminEmail, children }: AdminShellProps) {
    const pathname = usePathname();
    const { theme, toggleTheme } = useTheme();
    const prefersReducedMotion = useHydratedReducedMotion();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

    const currentSection =
        ALL_ADMIN_NAV_ITEMS.find((item) => isAdminNavActive(pathname, item.href, item.exact))?.label ??
        'Overview';

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
                mobileTriggerRef.current?.focus();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileMenuOpen]);

    function closeMobileMenu(): void {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
    }

    const initials = getAdminInitials(adminName);

    return (
        <div className="admin-futuristic-scope relative min-h-[100dvh] font-sans antialiased">
            <div aria-hidden="true" className="adm-ambient pointer-events-none fixed inset-0 z-0" />

            <AdminMobileDrawer
                pathname={pathname}
                currentSection={currentSection}
                adminName={adminName}
                adminEmail={adminEmail}
                initials={initials}
                theme={theme}
                open={mobileMenuOpen}
                prefersReducedMotion={prefersReducedMotion}
                triggerRef={mobileTriggerRef}
                onToggleOpen={() => setMobileMenuOpen((prev) => !prev)}
                onClose={closeMobileMenu}
                onToggleTheme={(event) => toggleTheme(event)}
            />

            <div className="relative z-10 flex min-h-[100dvh]">
                <AdminSidebar
                    pathname={pathname}
                    adminName={adminName}
                    adminEmail={adminEmail}
                    initials={initials}
                    collapsed={sidebarCollapsed}
                    prefersReducedMotion={prefersReducedMotion}
                    onToggleCollapse={setSidebarCollapsed}
                />

                <div className="flex min-w-0 flex-1 flex-col">
                    <div
                        className="sticky top-0 z-20 hidden items-center justify-between border-b px-8 py-3 backdrop-blur-md lg:flex"
                        style={{
                            backgroundColor: 'var(--adm-bg-glass)',
                            borderColor: 'var(--adm-border)',
                        }}
                    >
                        <div className="flex items-center gap-2 font-mono-tech text-xs">
                            <span style={{ color: 'var(--adm-muted)' }}>SKYPLAY</span>
                            <span style={{ color: 'var(--adm-border-strong)' }}>/</span>
                            <span className="font-semibold" style={{ color: 'var(--adm-accent)' }}>
                                {currentSection}
                            </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <span
                                className="rounded-md border px-2.5 py-1 font-mono-tech text-[11px]"
                                style={{
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    borderColor: 'var(--adm-border)',
                                    color: 'var(--adm-muted)',
                                }}
                            >
                                WIB · {adminEmail}
                            </span>
                            <button
                                type="button"
                                onClick={(event) => toggleTheme(event)}
                                aria-label="Ganti tema gelap atau terang"
                                className="adm-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-lg"
                            >
                                {theme === 'dark' ? (
                                    <Sun size={16} aria-hidden="true" />
                                ) : (
                                    <Moon size={16} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
