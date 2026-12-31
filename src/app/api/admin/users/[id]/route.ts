import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const updateUserSchema = z.object({
    role: z.enum(['USER', 'ADMIN']),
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
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    if (id === authResult.admin.id && parsed.data.role !== 'ADMIN') {
        return NextResponse.json(
            { error: 'Tidak bisa menurunkan role akun admin Anda sendiri.' },
            { status: 400 },
        );
    }

    const targetUser = await prisma.user.findUnique({
        where: { id },
        select: { id: true, email: true, role: true },
    });

    if (!targetUser) {
        return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });
    }

    if (targetUser.role === parsed.data.role) {
        return NextResponse.json({ ok: true, role: targetUser.role });
    }

    await prisma.user.update({
        where: { id },
        data: { role: parsed.data.role },
    });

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
}
