import type { NextResponse } from 'next/server';
import { AdminTicketController } from '@/controllers/admin/admin-ticket.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminTicketController.updateStatus(request, id);
}
