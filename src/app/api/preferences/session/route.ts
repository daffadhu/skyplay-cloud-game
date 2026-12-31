import type { NextResponse } from 'next/server';
import { AccountController } from '@/controllers/account.controller';

export function GET(): Promise<NextResponse> {
    return AccountController.getSessionPreference();
}

export function PUT(request: Request): Promise<NextResponse> {
    return AccountController.updateSessionPreference(request);
}
