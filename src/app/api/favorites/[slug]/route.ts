import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSessionUser } from '@/lib/session';

interface RouteContext {
    params: Promise<{ slug: string }>;
}

export async function DELETE(_request: Request, context: RouteContext): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = await context.params;
    const normalizedSlug = decodeURIComponent(slug).trim();
    if (!normalizedSlug) {
        return NextResponse.json({ error: 'Invalid game slug' }, { status: 400 });
    }

    await prisma.userFavorite.deleteMany({
        where: {
            userId: user.id,
            gameSlug: normalizedSlug,
        },
    });

    return NextResponse.json({ ok: true, slug: normalizedSlug });
}
