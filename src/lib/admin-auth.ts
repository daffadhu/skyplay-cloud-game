import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getClientIp, getServerSessionUser } from '@/lib/session';

export interface VerifiedAdminUser {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN';
}

export async function getVerifiedAdminUser(): Promise<VerifiedAdminUser | undefined> {
    const sessionUser = await getServerSessionUser();
    if (!sessionUser) {
        return undefined;
    }

    const dbUser = await prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });

    if (!dbUser || dbUser.role !== 'ADMIN') {
        return undefined;
    }

    return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: 'ADMIN',
    };
}

export async function requireAdminApi(): Promise<
    { admin: VerifiedAdminUser; errorResponse?: undefined } | { admin?: undefined; errorResponse: NextResponse }
> {
    const sessionUser = await getServerSessionUser();
    if (!sessionUser) {
        return {
            errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
        };
    }

    const dbUser = await prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });

    if (!dbUser || dbUser.role !== 'ADMIN') {
        return {
            errorResponse: NextResponse.json({ error: 'Forbidden: akses khusus admin' }, { status: 403 }),
        };
    }

    return {
        admin: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: 'ADMIN',
        },
    };
}

export async function recordAdminAuditLog(params: {
    admin: VerifiedAdminUser;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Prisma.InputJsonValue;
    request?: Request;
}): Promise<void> {
    const ipAddress = params.request ? getClientIp(params.request) : undefined;

    await prisma.adminAuditLog.create({
        data: {
            adminId: params.admin.id,
            adminEmail: params.admin.email,
            action: params.action,
            targetType: params.targetType,
            targetId: params.targetId,
            metadata: params.metadata,
            ipAddress,
        },
    });
}
