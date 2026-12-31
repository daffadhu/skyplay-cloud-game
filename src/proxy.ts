import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAMES = [
    'better-auth.session_token',
    '__Secure-better-auth.session_token',
];

export function proxy(request: NextRequest): NextResponse {
    const hasSessionCookie = SESSION_COOKIE_NAMES.some((cookieName) =>
        Boolean(request.cookies.get(cookieName)?.value),
    );

    if (!hasSessionCookie) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', request.nextUrl.pathname);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/dashboard/:path*', '/admin/:path*'],
};
