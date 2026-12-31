import type { Prisma, UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

export const updateUserRoleSchema = z.object({
    role: z.enum(['USER', 'ADMIN']),
});

export const UserModel = {
    async listForAdmin(params: { query: string; role: string }) {
        const where: Prisma.UserWhereInput = {};
        if (params.role === 'USER' || params.role === 'ADMIN') {
            where.role = params.role as UserRole;
        }
        if (params.query.length > 0) {
            where.OR = [
                { name: { contains: params.query, mode: 'insensitive' } },
                { email: { contains: params.query, mode: 'insensitive' } },
                { phone: { contains: params.query, mode: 'insensitive' } },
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
                accounts: { select: { providerId: true } },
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

        return users.map((user) => ({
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
        }));
    },

    async findRoleTarget(id: string) {
        const user = await prisma.user.findUnique({
            where: { id },
            select: { id: true, email: true, role: true },
        });
        return user ?? undefined;
    },

    async updateRole(id: string, role: UserRole): Promise<void> {
        await prisma.user.update({ where: { id }, data: { role } });
    },

    async findWithSessionTokens(id: string) {
        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                sessions: { select: { token: true } },
            },
        });
        return user ?? undefined;
    },

    async deleteAllSessions(userId: string): Promise<void> {
        await prisma.session.deleteMany({ where: { userId } });
    },

    async findByEmailBasic(email: string) {
        const user = await prisma.user.findUnique({
            where: { email: email.toLowerCase() },
            select: { id: true, name: true, email: true },
        });
        return user ?? undefined;
    },
};
