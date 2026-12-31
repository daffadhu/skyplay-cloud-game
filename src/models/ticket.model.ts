import type { Prisma, SupportTicket, SupportTicketStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const VALID_STATUSES: ReadonlySet<string> = new Set(['OPEN', 'IN_PROGRESS', 'RESOLVED']);

export const createSupportTicketSchema = z.object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
    email: z.string().trim().email('Alamat email tidak valid.').max(180),
    message: z.string().trim().min(10, 'Pesan minimal 10 karakter.').max(4000),
});

export const updateTicketStatusSchema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
});

export const replyTicketSchema = z.object({
    subject: z.string().trim().min(3).max(160).optional(),
    replyMessage: z.string().trim().min(5, 'Balasan minimal 5 karakter.').max(4000),
    nextStatus: z.enum(['IN_PROGRESS', 'RESOLVED']).default('RESOLVED'),
});

export const TicketModel = {
    async listForAdmin(params: { status: string; query: string }) {
        const where: Prisma.SupportTicketWhereInput = {};
        if (VALID_STATUSES.has(params.status)) {
            where.status = params.status as SupportTicketStatus;
        }
        if (params.query.length > 0) {
            where.OR = [
                { name: { contains: params.query, mode: 'insensitive' } },
                { email: { contains: params.query, mode: 'insensitive' } },
                { message: { contains: params.query, mode: 'insensitive' } },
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

        return tickets.map((ticket) => ({
            id: ticket.id,
            name: ticket.name,
            email: ticket.email,
            message: ticket.message,
            status: ticket.status,
            createdAt: ticket.createdAt.toISOString(),
            user: ticket.user ?? undefined,
        }));
    },

    async findById(id: string): Promise<SupportTicket | undefined> {
        const ticket = await prisma.supportTicket.findUnique({ where: { id } });
        return ticket ?? undefined;
    },

    async create(params: { userId?: string; name: string; email: string; message: string }) {
        return prisma.supportTicket.create({
            data: {
                userId: params.userId,
                name: params.name,
                email: params.email,
                message: params.message,
                status: 'OPEN',
            },
            select: {
                id: true,
                status: true,
                createdAt: true,
            },
        });
    },

    async updateStatus(id: string, status: SupportTicketStatus): Promise<SupportTicket> {
        return prisma.supportTicket.update({
            where: { id },
            data: { status },
        });
    },
};
