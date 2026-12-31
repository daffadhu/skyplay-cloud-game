import type { NextResponse } from 'next/server';
import { AdminAuditLogController } from '@/controllers/admin/admin-audit-log.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminAuditLogController.list(request);
}
