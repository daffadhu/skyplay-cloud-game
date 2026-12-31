import type { NextResponse } from 'next/server';
import { AccountController } from '@/controllers/account.controller';

interface RouteContext {
    params: Promise<{ slug: string }>;
}

export async function DELETE(request: Request, context: RouteContext): Promise<NextResponse> {
    void request;
    const { slug } = await context.params;
    return AccountController.removeFavorite(slug);
}
