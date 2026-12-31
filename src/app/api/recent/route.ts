import type { NextResponse } from 'next/server';
import { AccountController } from '@/controllers/account.controller';

export function POST(request: Request): Promise<NextResponse> {
    return AccountController.recordRecent(request);
}
