import type { NextResponse } from 'next/server';
import { AdminSubscriptionController } from '@/controllers/admin/admin-subscription.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminSubscriptionController.cancel(request, id);
}
