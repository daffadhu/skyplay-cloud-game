import type { NextResponse } from 'next/server';
import { CheckoutController } from '@/controllers/checkout.controller';

export function GET(request: Request): Promise<NextResponse> {
    return CheckoutController.proxyQrImage(request);
}
