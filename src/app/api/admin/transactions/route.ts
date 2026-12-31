import { NextResponse } from 'next/server';
import type { Prisma, TransactionStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';

const VALID_STATUSES: ReadonlySet<string> = new Set(['PENDING', 'PAID', 'FAILED', 'EXPIRED']);

function escapeCsvCell(value: string | number | undefined): string {
    const raw = value === undefined ? '' : String(value);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    if (/[",\n\r]/.test(safe)) {
        return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
}

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status')?.toUpperCase() ?? 'ALL';
    const query = url.searchParams.get('q')?.trim() ?? '';
    const format = url.searchParams.get('format')?.toLowerCase();
    const limitParam = Number(url.searchParams.get('limit') ?? '100');
    const take = Number.isFinite(limitParam) ? Math.min(500, Math.max(1, Math.floor(limitParam))) : 100;

    const where: Prisma.TransactionWhereInput = {};
    if (VALID_STATUSES.has(statusParam)) {
        where.status = statusParam as TransactionStatus;
    }
    if (query.length > 0) {
        where.OR = [
            { orderId: { contains: query, mode: 'insensitive' } },
            { gatewayRef: { contains: query, mode: 'insensitive' } },
            { user: { email: { contains: query, mode: 'insensitive' } } },
            { user: { name: { contains: query, mode: 'insensitive' } } },
        ];
    }

    const transactions = await prisma.transaction.findMany({
        where,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
            user: { select: { id: true, name: true, email: true } },
            plan: { select: { id: true, name: true, durationDays: true } },
        },
    });

    if (format === 'csv') {
        const header = ['Order ID', 'Nama User', 'Email', 'Paket', 'Nominal IDR', 'Metode', 'Status', 'Gateway Ref', 'Dibayar', 'Dibuat'];
        const rows = transactions.map((tx) => [
            escapeCsvCell(tx.orderId),
            escapeCsvCell(tx.user.name),
            escapeCsvCell(tx.user.email),
            escapeCsvCell(tx.plan.name),
            escapeCsvCell(tx.amountIdr),
            escapeCsvCell(tx.paymentMethod ?? ''),
            escapeCsvCell(tx.status),
            escapeCsvCell(tx.gatewayRef ?? ''),
            escapeCsvCell(tx.paidAt?.toISOString() ?? ''),
            escapeCsvCell(tx.createdAt.toISOString()),
        ]);
        const csvContent = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');

        return new NextResponse(csvContent, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': 'attachment; filename="skyplay-transactions.csv"',
            },
        });
    }

    return NextResponse.json({
        transactions: transactions.map((tx) => ({
            id: tx.id,
            orderId: tx.orderId,
            amountIdr: tx.amountIdr,
            paymentMethod: tx.paymentMethod ?? undefined,
            status: tx.status,
            gatewayRef: tx.gatewayRef ?? undefined,
            paidAt: tx.paidAt?.toISOString(),
            createdAt: tx.createdAt.toISOString(),
            user: tx.user,
            plan: tx.plan,
        })),
    });
}
