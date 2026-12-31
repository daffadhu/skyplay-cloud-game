import { NextResponse } from 'next/server';
import type { Prisma, SubscriptionStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';

const VALID_STATUSES: ReadonlySet<string> = new Set(['ACTIVE', 'EXPIRED', 'CANCELED']);

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status')?.toUpperCase() ?? 'ALL';
    const query = url.searchParams.get('q')?.trim() ?? '';

    const where: Prisma.SubscriptionWhereInput = {};
    if (VALID_STATUSES.has(statusParam)) {
        where.status = statusParam as SubscriptionStatus;
    }
    if (query.length > 0) {
        where.OR = [
            { user: { email: { contains: query, mode: 'insensitive' } } },
            { user: { name: { contains: query, mode: 'insensitive' } } },
            { plan: { name: { contains: query, mode: 'insensitive' } } },
        ];
    }

    const subscriptions = await prisma.subscription.findMany({
        where,
        take: 150,
        orderBy: { createdAt: 'desc' },
        include: {
            user: { select: { id: true, name: true, email: true } },
            plan: { select: { id: true, name: true, durationDays: true, priceIdr: true } },
        },
    });

    return NextResponse.json({
        subscriptions: subscriptions.map((sub) => ({
            id: sub.id,
            status: sub.status,
            startsAt: sub.startsAt.toISOString(),
            endsAt: sub.endsAt.toISOString(),
            createdAt: sub.createdAt.toISOString(),
            user: sub.user,
            plan: sub.plan,
        })),
    });
}
