import type { NextResponse } from 'next/server';
import { AdminGameController } from '@/controllers/admin/admin-game.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminGameController.list(request);
}

export function POST(request: Request): Promise<NextResponse> {
    return AdminGameController.create(request);
}
