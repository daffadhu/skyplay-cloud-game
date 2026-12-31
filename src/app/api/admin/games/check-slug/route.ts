import type { NextResponse } from 'next/server';
import { AdminGameController } from '@/controllers/admin/admin-game.controller';

export function GET(request: Request): Promise<NextResponse> {
    return AdminGameController.checkSlug(request);
}
