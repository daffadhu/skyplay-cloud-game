import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { redisDel } from '@/lib/redis';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const updateSubscriptionSchema = z.object({
    action: z.enum(['CANCEL']),
    reason: z.string().trim().min(3, 'Alasan pembatalan wajib diisi minimal 3 karakter.').max(300),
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
    const parsed = updateSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    const subscription = await prisma.subscription.findUnique({
        where: { id },
    });

    if (!subscription) {
        return NextResponse.json({ error: 'Subscription tidak ditemukan.' }, { status: 404 });
    }

    const now = new Date();
    const updated = await prisma.subscription.update({
        where: { id },
        data: {
            status: 'CANCELED',
            endsAt: subscription.endsAt > now ? now : subscription.endsAt,
        },
    });

    await redisDel(`cache:sub:${subscription.userId}`);

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'SUBSCRIPTION_CANCEL',
        targetType: 'subscription',
        targetId: subscription.id,
        metadata: {
            userId: subscription.userId,
            planId: subscription.planId,
            previousStatus: subscription.status,
            previousEndsAt: subscription.endsAt.toISOString(),
            reason: parsed.data.reason,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        subscription: {
            id: updated.id,
            status: updated.status,
            endsAt: updated.endsAt.toISOString(),
        },
    });
}
