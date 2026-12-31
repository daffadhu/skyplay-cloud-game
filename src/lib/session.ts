import { headers } from 'next/headers';
import { auth } from './auth';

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

    const rawRole = (session.user as { role?: unknown }).role;
    return {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? undefined,
        role: typeof rawRole === 'string' ? rawRole : 'USER',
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
