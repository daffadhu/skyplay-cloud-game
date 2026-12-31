import type { NextResponse } from 'next/server';
import { AdminTicketController } from '@/controllers/admin/admin-ticket.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminTicketController.list(request);
}
