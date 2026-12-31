import {
    ChatText,
    CreditCard,
    Crown,
    GameController,
    Package,
    ShieldCheck,
    SquaresFour,
    Users,
    type Icon,
} from '@phosphor-icons/react';

export interface AdminNavItem {
    href: string;
    label: string;
    icon: Icon;
    exact: boolean;
}

export interface AdminNavGroup {
    label: string;
    items: readonly AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
    {
        label: 'Operasional',
        items: [
            { href: '/admin', label: 'Overview', icon: SquaresFour, exact: true },
            { href: '/admin/transactions', label: 'Transaksi', icon: CreditCard, exact: false },
            { href: '/admin/tickets', label: 'Support Tickets', icon: ChatText, exact: false },
        ],
    },
    {
        label: 'Pengguna & Paket',
        items: [
            { href: '/admin/subscriptions', label: 'Subscription', icon: Crown, exact: false },
            { href: '/admin/users', label: 'Users', icon: Users, exact: false },
            { href: '/admin/plans', label: 'Plans', icon: Package, exact: false },
            { href: '/admin/games', label: 'Katalog Game', icon: GameController, exact: false },
        ],
    },
    {
        label: 'Sistem',
        items: [{ href: '/admin/audit-logs', label: 'Audit Log', icon: ShieldCheck, exact: false }],
    },
];

export const ALL_ADMIN_NAV_ITEMS: readonly AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap((group) => [...group.items]);

export function isAdminNavActive(pathname: string | null, href: string, exact: boolean): boolean {
    if (!pathname) {
        return false;
    }
    return exact ? pathname === href : pathname.startsWith(href);
}

export function getAdminInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
        return 'AD';
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
