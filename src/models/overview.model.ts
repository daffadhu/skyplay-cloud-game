import { prisma } from '@/lib/prisma';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_LABELS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getWibStartOfDayUtc(date: Date): Date {
    const wibDate = new Date(date.getTime() + WIB_OFFSET_MS);
    const utcMidnightWib = Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), wibDate.getUTCDate());
    return new Date(utcMidnightWib - WIB_OFFSET_MS);
}

function getWibStartOfMonthUtc(date: Date): Date {
    const wibDate = new Date(date.getTime() + WIB_OFFSET_MS);
    const utcMonthStartWib = Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), 1);
    return new Date(utcMonthStartWib - WIB_OFFSET_MS);
}

function getWibDateKey(date: Date): string {
    const wibDate = new Date(date.getTime() + WIB_OFFSET_MS);
    const y = wibDate.getUTCFullYear();
    const m = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(wibDate.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export const OverviewModel = {
    async getAdminOverviewData() {
        const now = new Date();
        const startOfToday = getWibStartOfDayUtc(now);
        const startOfMonth = getWibStartOfMonthUtc(now);
        const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);

        const [
            revenueTodayAgg,
            revenue7dAgg,
            revenueMonthAgg,
            revenueTotalAgg,
            paidCount,
            pendingCount,
            totalUsers,
            newUsers7d,
            activeSubscriptions,
            openTickets,
            paidLast7d,
            recentTransactions,
            recentTickets,
        ] = await Promise.all([
            prisma.transaction.aggregate({
                where: { status: 'PAID', paidAt: { gte: startOfToday } },
                _sum: { amountIdr: true },
            }),
            prisma.transaction.aggregate({
                where: { status: 'PAID', paidAt: { gte: sevenDaysAgo } },
                _sum: { amountIdr: true },
            }),
            prisma.transaction.aggregate({
                where: { status: 'PAID', paidAt: { gte: startOfMonth } },
                _sum: { amountIdr: true },
            }),
            prisma.transaction.aggregate({
                where: { status: 'PAID' },
                _sum: { amountIdr: true },
            }),
            prisma.transaction.count({ where: { status: 'PAID' } }),
            prisma.transaction.count({ where: { status: 'PENDING' } }),
            prisma.user.count(),
            prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            prisma.subscription.count({
                where: { status: 'ACTIVE', endsAt: { gt: now } },
            }),
            prisma.supportTicket.count({ where: { status: 'OPEN' } }),
            prisma.transaction.findMany({
                where: { status: 'PAID', paidAt: { gte: sevenDaysAgo } },
                select: { amountIdr: true, paidAt: true },
            }),
            prisma.transaction.findMany({
                take: 6,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    plan: { select: { id: true, name: true, durationDays: true } },
                },
            }),
            prisma.supportTicket.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    message: true,
                    status: true,
                    createdAt: true,
                },
            }),
        ]);

        const dailyMap = new Map<string, { amountIdr: number; count: number }>();
        for (const tx of paidLast7d) {
            if (!tx.paidAt) {
                continue;
            }
            const key = getWibDateKey(tx.paidAt);
            const current = dailyMap.get(key) ?? { amountIdr: 0, count: 0 };
            current.amountIdr += tx.amountIdr;
            current.count += 1;
            dailyMap.set(key, current);
        }

        const revenueSeries: Array<{ dateKey: string; label: string; amountIdr: number; count: number }> = [];
        for (let i = 0; i < 7; i += 1) {
            const dayUtc = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
            const dateKey = getWibDateKey(dayUtc);
            const wibDate = new Date(dayUtc.getTime() + WIB_OFFSET_MS);
            const label = DAY_LABELS_ID[wibDate.getUTCDay()] ?? dateKey.slice(5);
            const entry = dailyMap.get(dateKey) ?? { amountIdr: 0, count: 0 };
            revenueSeries.push({ dateKey, label, amountIdr: entry.amountIdr, count: entry.count });
        }

        return {
            kpis: {
                revenueTodayIdr: revenueTodayAgg._sum.amountIdr ?? 0,
                revenue7dIdr: revenue7dAgg._sum.amountIdr ?? 0,
                revenueMonthIdr: revenueMonthAgg._sum.amountIdr ?? 0,
                revenueTotalIdr: revenueTotalAgg._sum.amountIdr ?? 0,
                paidTransactions: paidCount,
                pendingTransactions: pendingCount,
                totalUsers,
                newUsers7d,
                activeSubscriptions,
                openTickets,
            },
            revenueSeries,
            recentTransactions: recentTransactions.map((tx) => ({
                id: tx.id,
                orderId: tx.orderId,
                amountIdr: tx.amountIdr,
                status: tx.status,
                paymentMethod: tx.paymentMethod ?? undefined,
                gatewayRef: tx.gatewayRef ?? undefined,
                paidAt: tx.paidAt?.toISOString(),
                createdAt: tx.createdAt.toISOString(),
                user: tx.user,
                plan: tx.plan,
            })),
            recentTickets: recentTickets.map((ticket) => ({
                ...ticket,
                createdAt: ticket.createdAt.toISOString(),
            })),
        };
    },
};
