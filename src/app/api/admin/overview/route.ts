import type { NextResponse } from 'next/server';
import { AdminOverviewController } from '@/controllers/admin/admin-overview.controller';

export function GET(): Promise<NextResponse> {
    return AdminOverviewController.getOverview();
}
