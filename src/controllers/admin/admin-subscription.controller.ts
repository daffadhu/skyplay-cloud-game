import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { redisDel } from '@/lib/redis';
import { PlanModel } from '@/models/plan.model';
import {
    cancelSubscriptionSchema,
    grantSubscriptionSchema,
    SubscriptionModel,
} from '@/models/subscription.model';
import { UserModel } from '@/models/user.model';

export const AdminSubscriptionController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const url = new URL(request.url);
        const subscriptions = await SubscriptionModel.listForAdmin({
            status: url.searchParams.get('status')?.toUpperCase() ?? 'ALL',
            query: url.searchParams.get('q')?.trim() ?? '',
        });

        return NextResponse.json({ subscriptions });
    },

    async cancel(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = cancelSubscriptionSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        const subscription = await SubscriptionModel.findById(id);
        if (!subscription) {
            return NextResponse.json({ error: 'Subscription tidak ditemukan.' }, { status: 404 });
        }

        const updated = await SubscriptionModel.cancel(subscription);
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
    },

    async grant(request: Request): Promise<NextResponse> {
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
            UserModel.findByEmailBasic(parsed.data.userEmail),
            PlanModel.findById(parsed.data.planId),
        ]);

        if (!user) {
            return NextResponse.json({ error: 'User dengan email tersebut tidak ditemukan.' }, { status: 404 });
        }
        if (!plan) {
            return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
        }

        const days = parsed.data.customDays ?? plan.durationDays;
        const result = await SubscriptionModel.grantOrExtend({
            userId: user.id,
            planId: plan.id,
            days,
        });

        await redisDel(`cache:sub:${user.id}`);

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'SUBSCRIPTION_GRANT',
            targetType: 'subscription',
            targetId: result.id,
            metadata: {
                mode: result.mode,
                userId: user.id,
                userEmail: user.email,
                planId: plan.id,
                days,
                endsAt: result.endsAt.toISOString(),
                reason: parsed.data.reason,
            },
            request,
        });

        return NextResponse.json({
            ok: true,
            id: result.id,
            mode: result.mode,
            endsAt: result.endsAt.toISOString(),
        });
    },
};
