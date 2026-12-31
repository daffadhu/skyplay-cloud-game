import type { NextResponse } from 'next/server';
import { SupportController } from '@/controllers/support.controller';

export function POST(request: Request): Promise<NextResponse> {
    return SupportController.createTicket(request);
}
