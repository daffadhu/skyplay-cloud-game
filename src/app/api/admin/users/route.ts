import { NextResponse } from 'next/server';
import type { Prisma, UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const url = new URL(request.url);
    const query = url.searchParams.get('q')?.trim() ?? '';
    const roleParam = url.searchParams.get('role')?.toUpperCase() ?? 'ALL';

    const where: Prisma.UserWhereInput = {};
    if (roleParam === 'USER' || roleParam === 'ADMIN') {
        where.role = roleParam as UserRole;
    }
    if (query.length > 0) {
        where.OR = [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { phone: { contains: query, mode: 'insensitive' } },
        ];
    }

    const now = new Date();
    const users = await prisma.user.findMany({
        where,
        take: 150,
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            emailVerified: true,
            createdAt: true,
            accounts: {
                select: { providerId: true },
            },
            subscriptions: {
                where: { status: 'ACTIVE', endsAt: { gt: now } },
                orderBy: { endsAt: 'desc' },
                take: 1,
                include: { plan: { select: { name: true } } },
            },
            sessionPreference: {
                select: { targetDevice: true, serverNode: true, resolution: true },
            },
            _count: {
                select: {
                    transactions: true,
                    sessions: true,
                    favorites: true,
                    supportTickets: true,
                },
            },
        },
    });

    return NextResponse.json({
        users: users.map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone ?? undefined,
            role: user.role,
            emailVerified: user.emailVerified,
            createdAt: user.createdAt.toISOString(),
            providers: Array.from(new Set(user.accounts.map((acc) => acc.providerId))),
            activePlan: user.subscriptions[0]
                ? {
                    planName: user.subscriptions[0].plan.name,
                    endsAt: user.subscriptions[0].endsAt.toISOString(),
                }
                : undefined,
            sessionPreference: user.sessionPreference ?? undefined,
            counts: user._count,
        })),
    });
}
