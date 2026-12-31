import { headers } from 'next/headers';
import { auth } from './auth';
import { prisma } from './prisma';
import { redisGet } from './redis';

export interface ServerSessionUser {
    id: string;
    name: string;
    email: string;
    image?: string;
    role: string;
}

export async function getServerSessionUser(): Promise<ServerSessionUser | undefined> {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
        headers: requestHeaders,
    });

    if (!session?.user) {
        return undefined;
    }

    const revokedBeforeRaw = await redisGet(`auth:revoked_before:${session.user.id}`);
    if (revokedBeforeRaw) {
        const revokedBeforeMs = Number(revokedBeforeRaw);
        const sessionCreatedMs = new Date(session.session.createdAt).getTime();
        if (Number.isFinite(revokedBeforeMs) && sessionCreatedMs <= revokedBeforeMs) {
            return undefined;
        }
    }

    const dbUser = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true,
        },
    });

    if (!dbUser) {
        return undefined;
    }

    return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image ?? undefined,
        role: dbUser.role,
    };
}

export function getClientIp(request: Request): string {
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor) {
        return forwardedFor.split(',')[0].trim();
    }
    const realIp = request.headers.get('x-real-ip');
    if (realIp) {
        return realIp.trim();
    }
    return 'unknown';
}
