import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { invalidatePlanCaches } from '@/lib/plans';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const createPlanSchema = z.object({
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

export async function GET(): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const plans = await prisma.plan.findMany({
        orderBy: { priceIdr: 'asc' },
        include: {
            _count: {
                select: {
                    subscriptions: true,
                    transactions: true,
                },
            },
        },
    });

    return NextResponse.json({
        plans: plans.map((plan) => ({
            id: plan.id,
            name: plan.name,
            priceIdr: plan.priceIdr,
            durationDays: plan.durationDays,
            isActive: plan.isActive,
            counts: plan._count,
        })),
    });
}

export async function POST(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = createPlanSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const existing = await prisma.plan.findUnique({ where: { id: parsed.data.id } });
    if (existing) {
        return NextResponse.json({ error: `ID paket "${parsed.data.id}" sudah dipakai.` }, { status: 409 });
    }

    const created = await prisma.plan.create({
        data: parsed.data,
    });

    await invalidatePlanCaches();
    revalidatePath('/pricing');
    revalidatePath('/');
    revalidatePath('/support');

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'PLAN_CREATE',
        targetType: 'plan',
        targetId: created.id,
        metadata: created,
        request,
    });

    return NextResponse.json({ ok: true, plan: created }, { status: 201 });
}
