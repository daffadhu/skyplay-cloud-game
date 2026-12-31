import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const url = new URL(request.url);
    const action = url.searchParams.get('action')?.trim() ?? '';
    const query = url.searchParams.get('q')?.trim() ?? '';

    const where: Prisma.AdminAuditLogWhereInput = {};
    if (action.length > 0 && action !== 'ALL') {
        where.action = action;
    }
    if (query.length > 0) {
        where.OR = [
            { adminEmail: { contains: query, mode: 'insensitive' } },
            { targetId: { contains: query, mode: 'insensitive' } },
            { action: { contains: query, mode: 'insensitive' } },
        ];
    }

    const logs = await prisma.adminAuditLog.findMany({
        where,
        take: 150,
        orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
        logs: logs.map((log) => ({
            id: log.id,
            adminEmail: log.adminEmail,
            action: log.action,
            targetType: log.targetType,
            targetId: log.targetId,
            metadata: log.metadata ?? undefined,
            ipAddress: log.ipAddress ?? undefined,
            createdAt: log.createdAt.toISOString(),
        })),
    });
}
