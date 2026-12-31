import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getServerSessionUser } from '@/lib/session';

const sessionPreferenceSchema = z.object({
    targetDevice: z.enum(['desktop', 'laptop', 'mobile', 'tv']),
    serverNode: z.enum(['jkt', 'sgp', 'tyo']),
    inputMode: z.string().trim().min(1).max(64),
    resolution: z.string().trim().min(1).max(64),
});

const DEFAULT_PREFERENCE = {
    targetDevice: 'desktop',
    serverNode: 'jkt',
    inputMode: 'Keyboard & Mouse',
    resolution: '1080p · 60 FPS',
};

export async function GET(): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const preference = await prisma.userSessionPreference.findUnique({
        where: { userId: user.id },
        select: {
            targetDevice: true,
            serverNode: true,
            inputMode: true,
            resolution: true,
            updatedAt: true,
        },
    });

    return NextResponse.json({
        preference: preference ?? DEFAULT_PREFERENCE,
    });
}

export async function PUT(request: Request): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = sessionPreferenceSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: 'Invalid session preference payload', details: parsed.error.flatten() },
            { status: 400 },
        );
    }

    const saved = await prisma.userSessionPreference.upsert({
        where: { userId: user.id },
        update: parsed.data,
        create: {
            userId: user.id,
            ...parsed.data,
        },
        select: {
            targetDevice: true,
            serverNode: true,
            inputMode: true,
            resolution: true,
            updatedAt: true,
        },
    });

    return NextResponse.json({ preference: saved });
}
