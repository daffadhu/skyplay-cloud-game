import { NextResponse } from 'next/server';
import type { Prisma, SupportTicketStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';

const VALID_STATUSES: ReadonlySet<string> = new Set(['OPEN', 'IN_PROGRESS', 'RESOLVED']);

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status')?.toUpperCase() ?? 'ALL';
    const query = url.searchParams.get('q')?.trim() ?? '';

    const where: Prisma.SupportTicketWhereInput = {};
    if (VALID_STATUSES.has(statusParam)) {
        where.status = statusParam as SupportTicketStatus;
    }
    if (query.length > 0) {
        where.OR = [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { message: { contains: query, mode: 'insensitive' } },
        ];
    }

    const tickets = await prisma.supportTicket.findMany({
        where,
        take: 150,
        orderBy: { createdAt: 'desc' },
        include: {
            user: { select: { id: true, name: true, email: true } },
        },
    });

    return NextResponse.json({
        tickets: tickets.map((ticket) => ({
            id: ticket.id,
            name: ticket.name,
            email: ticket.email,
            message: ticket.message,
            status: ticket.status,
            createdAt: ticket.createdAt.toISOString(),
            user: ticket.user ?? undefined,
        })),
    });
}
