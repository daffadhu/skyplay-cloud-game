import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const AuditLogModel = {
    async listForAdmin(params: { action: string; query: string }) {
        const where: Prisma.AdminAuditLogWhereInput = {};
        if (params.action.length > 0 && params.action !== 'ALL') {
            where.action = params.action;
        }
        if (params.query.length > 0) {
            where.OR = [
                { adminEmail: { contains: params.query, mode: 'insensitive' } },
                { targetId: { contains: params.query, mode: 'insensitive' } },
                { action: { contains: params.query, mode: 'insensitive' } },
            ];
        }

        const logs = await prisma.adminAuditLog.findMany({
            where,
            take: 150,
            orderBy: { createdAt: 'desc' },
        });

        return logs.map((log) => ({
            id: log.id,
            adminEmail: log.adminEmail,
            action: log.action,
            targetType: log.targetType,
            targetId: log.targetId,
            metadata: log.metadata ?? undefined,
            ipAddress: log.ipAddress ?? undefined,
            createdAt: log.createdAt.toISOString(),
        }));
    },
};
