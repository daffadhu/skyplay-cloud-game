import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { prisma } from './prisma';
import { redisDel, redisGet, redisGetAndDelete, redisIncrement, redisSet } from './redis';
import { sendEmail } from './email';
import { escapeHtml } from './html';

const SESSION_PREFIX = 'auth:session:';

function resolveAuthSecret(): string {
    const secret = process.env.BETTER_AUTH_SECRET?.trim();
    if (secret && secret.length >= 32) {
        return secret;
    }
    if (process.env.NODE_ENV === 'production') {
        throw new Error('BETTER_AUTH_SECRET wajib diisi minimal 32 karakter di lingkungan production.');
    }
    return secret && secret.length > 0
        ? secret
        : 'dev-only-insecure-secret-change-in-production-32ch';
}

const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
};

if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
    socialProviders.facebook = {
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
    };
}

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    secret: resolveAuthSecret(),
    database: prismaAdapter(prisma, {
        provider: 'postgresql',
    }),
    secondaryStorage: {
        get: async (key: string) => {
            const value = await redisGet(`${SESSION_PREFIX}${key}`);
            return value ?? null;
        },
        getAndDelete: async (key: string) => {
            const value = await redisGetAndDelete(`${SESSION_PREFIX}${key}`);
            return value ?? null;
        },
        increment: async (key: string, ttl: number) => {
            return redisIncrement(`${SESSION_PREFIX}${key}`, ttl);
        },
        set: async (key: string, value: string, ttl?: number) => {
            await redisSet(`${SESSION_PREFIX}${key}`, value, ttl);
        },
        delete: async (key: string) => {
            await redisDel(`${SESSION_PREFIX}${key}`);
        },
    },
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
        sendResetPassword: async ({ user, url }) => {
            const safeName = escapeHtml(user.name);
            const safeUrl = escapeHtml(url);
            await sendEmail({
                to: user.email,
                subject: 'Reset Password Akun SkyPlay Cloud',
                text: `Halo ${user.name},\n\nKlik tautan berikut untuk mengatur ulang password akun SkyPlay Cloud kamu:\n${url}\n\nAbaikan email ini jika kamu tidak meminta reset password.`,
                html: `<p>Halo <strong>${safeName}</strong>,</p><p>Klik tombol di bawah untuk mengatur ulang password akun SkyPlay Cloud kamu:</p><p><a href="${safeUrl}">Reset Password</a></p><p>Abaikan email ini jika kamu tidak meminta reset password.</p>`,
            });
        },
    },
    socialProviders,
    user: {
        additionalFields: {
            role: {
                type: 'string',
                defaultValue: 'USER',
                input: false,
            },
            phone: {
                type: 'string',
                required: false,
            },
        },
    },
    session: {
        storeSessionInDatabase: true,
        expiresIn: 60 * 60 * 24 * 7,
        updateAge: 60 * 60 * 24,
        cookieCache: {
            enabled: true,
            maxAge: 60 * 5,
        },
    },
    advanced: {
        defaultCookieAttributes: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
        },
    },
    plugins: [nextCookies()],
});
