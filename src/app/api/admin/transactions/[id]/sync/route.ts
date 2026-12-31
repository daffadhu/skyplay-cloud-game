import type { NextResponse } from 'next/server';
import { AdminTransactionController } from '@/controllers/admin/admin-transaction.controller';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
    const { id } = await context.params;
    return AdminTransactionController.syncWithGorekk(request, id);
}
