import type { NextResponse } from 'next/server';
import { AdminTransactionController } from '@/controllers/admin/admin-transaction.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminTransactionController.list(request);
}
