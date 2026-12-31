import type { NextResponse } from 'next/server';
import { AdminSubscriptionController } from '@/controllers/admin/admin-subscription.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminSubscriptionController.list(request);
}
