import type { NextResponse } from 'next/server';
import { AdminGameController } from '@/controllers/admin/admin-game.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext): Promise<NextResponse> {
    void request;
    const { id } = await context.params;
    return AdminGameController.getById(id);
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminGameController.update(request, id);
}

export async function DELETE(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminGameController.remove(request, id);
}
