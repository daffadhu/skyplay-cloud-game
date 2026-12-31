import type { NextResponse } from 'next/server';
import { AdminPlanController } from '@/controllers/admin/admin-plan.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminPlanController.update(request, id);
}
