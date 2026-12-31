import type { Plan } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

export const createPlanSchema = z.object({
    id: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'ID paket hanya boleh huruf kecil, angka, dan tanda hubung.')
        .min(2)
        .max(32),
    name: z.string().trim().min(2).max(80),
    priceIdr: z.number().int().min(1000).max(100000000),
    durationDays: z.number().int().min(1).max(365),
    isActive: z.boolean().default(true),
});

export const updatePlanSchema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    priceIdr: z.number().int().min(1000).max(100000000).optional(),
    durationDays: z.number().int().min(1).max(365).optional(),
    isActive: z.boolean().optional(),
});

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;

export const PlanModel = {
    async listForAdmin() {
        const plans = await prisma.plan.findMany({
            orderBy: { priceIdr: 'asc' },
            include: {
                _count: {
                    select: { subscriptions: true, transactions: true },
                },
            },
        });

        return plans.map((plan) => ({
            id: plan.id,
            name: plan.name,
            priceIdr: plan.priceIdr,
            durationDays: plan.durationDays,
            isActive: plan.isActive,
            counts: plan._count,
        }));
    },

    async findById(id: string): Promise<Plan | undefined> {
        const plan = await prisma.plan.findUnique({ where: { id } });
        return plan ?? undefined;
    },

    async findActiveById(id: string): Promise<Plan | undefined> {
        const plan = await prisma.plan.findFirst({ where: { id, isActive: true } });
        return plan ?? undefined;
    },

    async create(data: CreatePlanInput): Promise<Plan> {
        return prisma.plan.create({ data });
    },

    async update(id: string, data: UpdatePlanInput): Promise<Plan> {
        return prisma.plan.update({ where: { id }, data });
    },
};
