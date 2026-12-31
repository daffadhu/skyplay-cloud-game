import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { redisDel, redisSet } from '@/lib/redis';
import { updateUserRoleSchema, UserModel } from '@/models/user.model';

export const AdminUserController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const url = new URL(request.url);
        const users = await UserModel.listForAdmin({
            query: url.searchParams.get('q')?.trim() ?? '',
            role: url.searchParams.get('role')?.toUpperCase() ?? 'ALL',
        });

        return NextResponse.json({ users });
    },

    async updateRole(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = updateUserRoleSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        if (id === authResult.admin.id && parsed.data.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Tidak bisa menurunkan role akun admin Anda sendiri.' },
                { status: 400 },
            );
        }

        const targetUser = await UserModel.findRoleTarget(id);
        if (!targetUser) {
            return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });
        }

        if (targetUser.role === parsed.data.role) {
            return NextResponse.json({ ok: true, role: targetUser.role });
        }

        await UserModel.updateRole(id, parsed.data.role);
        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'USER_ROLE_CHANGE',
            targetType: 'user',
            targetId: targetUser.id,
            metadata: {
                email: targetUser.email,
                previousRole: targetUser.role,
                newRole: parsed.data.role,
            },
            request,
        });

        return NextResponse.json({ ok: true, role: parsed.data.role });
    },

    async revokeSessions(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const targetUser = await UserModel.findWithSessionTokens(id);
        if (!targetUser) {
            return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });
        }

        const tokens = targetUser.sessions.map((session) => session.token);
        await UserModel.deleteAllSessions(targetUser.id);

        await Promise.all([
            ...tokens.map((token) => redisDel(`auth:session:${token}`)),
            redisDel(`auth:session:active-sessions-${targetUser.id}`),
            redisSet(`auth:revoked_before:${targetUser.id}`, String(Date.now()), 60 * 10),
        ]);

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'USER_REVOKE_SESSIONS',
            targetType: 'user',
            targetId: targetUser.id,
            metadata: { email: targetUser.email, revokedCount: tokens.length },
            request,
        });

        return NextResponse.json({ ok: true, revokedCount: tokens.length });
    },
};
