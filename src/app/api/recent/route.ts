import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getServerSessionUser } from '@/lib/session';

const recentSchema = z.object({
    slug: z.string().trim().min(1).max(120),
});

const MAX_RECENT_GAMES = 8;

export async function POST(request: Request): Promise<NextResponse> {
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

    const parsed = recentSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
    }

    await prisma.userRecentGame.upsert({
        where: {
            userId_gameSlug: {
                userId: user.id,
                gameSlug: parsed.data.slug,
            },
        },
        update: { viewedAt: new Date() },
        create: {
            userId: user.id,
            gameSlug: parsed.data.slug,
        },
    });

    const staleEntries = await prisma.userRecentGame.findMany({
        where: { userId: user.id },
        orderBy: { viewedAt: 'desc' },
        skip: MAX_RECENT_GAMES,
        select: { id: true },
    });

    if (staleEntries.length > 0) {
        await prisma.userRecentGame.deleteMany({
            where: {
                id: { in: staleEntries.map((item) => item.id) },
            },
        });
    }

    return NextResponse.json({ ok: true, slug: parsed.data.slug });
}
