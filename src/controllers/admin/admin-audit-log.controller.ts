import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { AuditLogModel } from '@/models/audit-log.model';

export const AdminAuditLogController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const url = new URL(request.url);
        const logs = await AuditLogModel.listForAdmin({
            action: url.searchParams.get('action')?.trim() ?? '',
            query: url.searchParams.get('q')?.trim() ?? '',
        });

        return NextResponse.json({ logs });
    },
};
