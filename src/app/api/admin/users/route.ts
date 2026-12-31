import type { NextResponse } from 'next/server';
import { AdminUserController } from '@/controllers/admin/admin-user.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminUserController.list(request);
}
