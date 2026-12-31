import type { NextResponse } from 'next/server';
import { AdminUserController } from '@/controllers/admin/admin-user.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminUserController.revokeSessions(request, id);
}
