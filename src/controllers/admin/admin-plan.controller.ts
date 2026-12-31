import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { invalidatePlanCaches } from '@/lib/plans';
import { createPlanSchema, PlanModel, updatePlanSchema } from '@/models/plan.model';

function revalidatePublicPlanRoutes(): void {
    revalidatePath('/pricing');
    revalidatePath('/');
    revalidatePath('/support');
}

export const AdminPlanController = {
    async list(): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const plans = await PlanModel.listForAdmin();
        return NextResponse.json({ plans });
    },

    async create(request: Request): Promise<NextResponse> {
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

        const existing = await PlanModel.findById(parsed.data.id);
        if (existing) {
            return NextResponse.json({ error: `ID paket "${parsed.data.id}" sudah dipakai.` }, { status: 409 });
        }

        const created = await PlanModel.create(parsed.data);
        await invalidatePlanCaches();
        revalidatePublicPlanRoutes();

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'PLAN_CREATE',
            targetType: 'plan',
            targetId: created.id,
            metadata: created,
            request,
        });

        return NextResponse.json({ ok: true, plan: created }, { status: 201 });
    },

    async update(request: Request, id: string): Promise<NextResponse> {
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

        const existing = await PlanModel.findById(id);
        if (!existing) {
            return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
        }

        const updated = await PlanModel.update(id, parsed.data);
        await invalidatePlanCaches(updated.id);
        revalidatePublicPlanRoutes();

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
    },
};
