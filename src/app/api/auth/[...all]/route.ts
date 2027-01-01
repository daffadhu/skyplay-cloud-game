import { toNextJsHandler } from 'better-auth/next-js';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/session';

const handler = toNextJsHandler(auth);

const RATE_LIMITED_PATHS = new Set([
    '/api/auth/sign-in/email',
    '/api/auth/sign-up/email',
    '/api/auth/forget-password',
    '/api/auth/request-password-reset',
    '/api/auth/reset-password',
]);

export const GET = handler.GET;

export async function POST(request: Request): Promise<Response> {
    const pathname = new URL(request.url).pathname;

    if (RATE_LIMITED_PATHS.has(pathname)) {
        const ip = getClientIp(request);
        const routeKey = pathname.replaceAll('/', '_');
        const rate = await checkRateLimit(routeKey, ip, 15, 60 * 15);
        if (!rate.allowed) {
            return NextResponse.json(
                {
                    error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
                    retryAfterSeconds: rate.retryAfterSeconds,
                },
                {
                    status: 429,
                    headers: { 'Retry-After': String(rate.retryAfterSeconds) },
                },
            );
        }
    }

    return handler.POST(request);
}
