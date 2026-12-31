import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { OverviewModel } from '@/models/overview.model';

export const AdminOverviewController = {
    async getOverview(): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const data = await OverviewModel.getAdminOverviewData();
        return NextResponse.json(data);
    },
};
