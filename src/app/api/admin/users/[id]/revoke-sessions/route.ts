import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redisDel, redisSet } from '@/lib/redis';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const { id } = await context.params;
    const targetUser = await prisma.user.findUnique({
        where: { id },
        select: {
            id: true,
            email: true,
            sessions: { select: { token: true } },
        },
    });

    if (!targetUser) {
        return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });
    }

    const tokens = targetUser.sessions.map((session) => session.token);
    await prisma.session.deleteMany({
        where: { userId: targetUser.id },
    });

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
        metadata: {
            email: targetUser.email,
            revokedCount: tokens.length,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        revokedCount: tokens.length,
    });
}
