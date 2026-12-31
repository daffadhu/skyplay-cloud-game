import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { invalidatePlanCaches } from '@/lib/plans';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const updatePlanSchema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    priceIdr: z.number().int().min(1000).max(100000000).optional(),
    durationDays: z.number().int().min(1).max(365).optional(),
    isActive: z.boolean().optional(),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = updatePlanSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    const existing = await prisma.plan.findUnique({ where: { id } });
    if (!existing) {
        return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.plan.update({
        where: { id },
        data: parsed.data,
    });

    await invalidatePlanCaches(updated.id);
    revalidatePath('/pricing');
    revalidatePath('/');
    revalidatePath('/support');

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'PLAN_UPDATE',
        targetType: 'plan',
        targetId: updated.id,
        metadata: {
            before: {
                name: existing.name,
                priceIdr: existing.priceIdr,
                durationDays: existing.durationDays,
                isActive: existing.isActive,
            },
            after: {
                name: updated.name,
                priceIdr: updated.priceIdr,
                durationDays: updated.durationDays,
                isActive: updated.isActive,
            },
        },
        request,
    });

    return NextResponse.json({ ok: true, plan: updated });
}
