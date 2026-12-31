import type { NextResponse } from 'next/server';
import { AdminSubscriptionController } from '@/controllers/admin/admin-subscription.controller';

export function POST(request: Request): Promise<NextResponse> {
    return AdminSubscriptionController.grant(request);
}
