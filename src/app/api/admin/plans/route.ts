import type { NextResponse } from 'next/server';
import { AdminPlanController } from '@/controllers/admin/admin-plan.controller';

export function GET(): Promise<NextResponse> {
    return AdminPlanController.list();
}

export function POST(request: Request): Promise<NextResponse> {
    return AdminPlanController.create(request);
}
