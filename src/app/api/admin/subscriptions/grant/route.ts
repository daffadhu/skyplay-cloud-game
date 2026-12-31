import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { redisDel } from '@/lib/redis';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const grantSubscriptionSchema = z.object({
    userEmail: z.string().trim().email('Email user tidak valid.'),
    planId: z.string().trim().min(1, 'Plan wajib dipilih.'),
    customDays: z.number().int().min(1).max(365).optional(),
    reason: z.string().trim().min(3, 'Alasan pemberian paket wajib diisi minimal 3 karakter.').max(300),
});

export async function POST(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = grantSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const [user, plan] = await Promise.all([
        prisma.user.findUnique({
            where: { email: parsed.data.userEmail.toLowerCase() },
            select: { id: true, name: true, email: true },
        }),
        prisma.plan.findUnique({
            where: { id: parsed.data.planId },
        }),
    ]);

    if (!user) {
        return NextResponse.json({ error: 'User dengan email tersebut tidak ditemukan.' }, { status: 404 });
    }

    if (!plan) {
        return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }

    const days = parsed.data.customDays ?? plan.durationDays;
    const durationMs = days * 24 * 60 * 60 * 1000;
    const now = new Date();

    const activeSub = await prisma.subscription.findFirst({
        where: {
            userId: user.id,
            status: 'ACTIVE',
            endsAt: { gt: now },
        },
        orderBy: { endsAt: 'desc' },
    });

    let resultId: string;
    let mode: 'extended' | 'created';
    let finalEndsAt: Date;

    if (activeSub) {
        finalEndsAt = new Date(activeSub.endsAt.getTime() + durationMs);
        await prisma.subscription.update({
            where: { id: activeSub.id },
            data: {
                planId: plan.id,
                endsAt: finalEndsAt,
            },
        });
        resultId = activeSub.id;
        mode = 'extended';
    } else {
        finalEndsAt = new Date(now.getTime() + durationMs);
        const created = await prisma.subscription.create({
            data: {
                userId: user.id,
                planId: plan.id,
                status: 'ACTIVE',
                startsAt: now,
                endsAt: finalEndsAt,
            },
        });
        resultId = created.id;
        mode = 'created';
    }

    await redisDel(`cache:sub:${user.id}`);

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'SUBSCRIPTION_GRANT',
        targetType: 'subscription',
        targetId: resultId,
        metadata: {
            mode,
            userId: user.id,
            userEmail: user.email,
            planId: plan.id,
            days,
            endsAt: finalEndsAt.toISOString(),
            reason: parsed.data.reason,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        id: resultId,
        mode,
        endsAt: finalEndsAt.toISOString(),
    });
}
