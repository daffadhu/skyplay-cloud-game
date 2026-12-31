import type { Prisma, TransactionStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const VALID_STATUSES: ReadonlySet<string> = new Set(['PENDING', 'PAID', 'FAILED', 'EXPIRED']);

export const manualSettleSchema = z.object({
    reason: z.string().trim().min(3, 'Alasan manual settle wajib diisi minimal 3 karakter.').max(300),
});

export const checkoutSchema = z.object({
    planId: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'Paket tidak valid.')
        .min(2)
        .max(32),
});

export const gorekkWebhookSchema = z.object({
    id: z.string().min(1).optional(),
    invoice_id: z.string().min(1).optional(),
    order_id: z.string().min(1).optional(),
    status: z.string().min(1),
    amount: z.number().optional(),
    expected_amount: z.number().optional(),
    tx_id: z.string().optional(),
    paid_at: z.string().optional(),
});

export const TransactionModel = {
    async listForAdmin(params: { status: string; query: string; take: number }) {
        const where: Prisma.TransactionWhereInput = {};
        if (VALID_STATUSES.has(params.status)) {
            where.status = params.status as TransactionStatus;
        }
        if (params.query.length > 0) {
            where.OR = [
                { orderId: { contains: params.query, mode: 'insensitive' } },
                { gatewayRef: { contains: params.query, mode: 'insensitive' } },
                { user: { email: { contains: params.query, mode: 'insensitive' } } },
                { user: { name: { contains: params.query, mode: 'insensitive' } } },
            ];
        }

        return prisma.transaction.findMany({
            where,
            take: params.take,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, email: true } },
                plan: { select: { id: true, name: true, durationDays: true } },
            },
        });
    },

    async findByIdWithPlan(id: string) {
        const tx = await prisma.transaction.findUnique({
            where: { id },
            include: { plan: true },
        });
        return tx ?? undefined;
    },

    async findByOrderIdWithPlan(orderId: string) {
        const tx = await prisma.transaction.findUnique({
            where: { orderId },
            include: { plan: true },
        });
        return tx ?? undefined;
    },

    async findByGatewayRefWithPlan(gatewayRef: string) {
        const tx = await prisma.transaction.findFirst({
            where: { gatewayRef },
            include: { plan: true },
        });
        return tx ?? undefined;
    },

    async findQrOwnerByOrderId(orderId: string) {
        const tx = await prisma.transaction.findUnique({
            where: { orderId },
            select: { userId: true, gatewayRef: true },
        });
        return tx ?? undefined;
    },

    async createPending(params: {
        orderId: string;
        userId: string;
        planId: string;
        amountIdr: number;
    }) {
        return prisma.transaction.create({
            data: {
                orderId: params.orderId,
                userId: params.userId,
                planId: params.planId,
                amountIdr: params.amountIdr,
                paymentMethod: 'qris_shopeepay',
                status: 'PENDING',
            },
        });
    },

    async attachGatewayRef(id: string, gatewayRef: string): Promise<void> {
        await prisma.transaction.update({
            where: { id },
            data: { gatewayRef },
        });
    },

    async updateStatus(
        id: string,
        status: TransactionStatus,
        extra?: { paymentMethod?: string; gatewayRef?: string },
    ): Promise<void> {
        await prisma.transaction.update({
            where: { id },
            data: {
                status,
                ...(extra?.paymentMethod ? { paymentMethod: extra.paymentMethod } : {}),
                ...(extra?.gatewayRef ? { gatewayRef: extra.gatewayRef } : {}),
            },
        });
    },
};
