import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getServerSessionUser } from '@/lib/session';

const favoriteSchema = z.object({
    slug: z.string().trim().min(1).max(120),
});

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

    const parsed = favoriteSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
    }

    await prisma.userFavorite.upsert({
        where: {
            userId_gameSlug: {
                userId: user.id,
                gameSlug: parsed.data.slug,
            },
        },
        update: {},
        create: {
            userId: user.id,
            gameSlug: parsed.data.slug,
        },
    });

    return NextResponse.json({ ok: true, slug: parsed.data.slug }, { status: 201 });
}
