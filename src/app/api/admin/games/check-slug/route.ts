import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/admin-auth';
import { validateGameSlug } from '@/lib/game-slug';

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const { searchParams } = new URL(request.url);
    const rawSlug = searchParams.get('slug') ?? '';
    const excludeId = searchParams.get('excludeId')?.trim();
    const slug = rawSlug.trim().toLowerCase();

    const validationError = validateGameSlug(slug);
    if (validationError) {
        return NextResponse.json({
            available: false,
            slug,
            reason: validationError,
        });
    }

    const existing = await prisma.game.findUnique({
        where: { slug },
        select: { id: true, title: true },
    });

    if (existing && existing.id !== excludeId) {
        return NextResponse.json({
            available: false,
            slug,
            reason: `Sudah dipakai oleh "${existing.title}".`,
        });
    }

    return NextResponse.json({
        available: true,
        slug,
    });
}
