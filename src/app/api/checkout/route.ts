import type { NextResponse } from 'next/server';
import { CheckoutController } from '@/controllers/checkout.controller';

export function POST(request: Request): Promise<NextResponse> {
    return CheckoutController.createInvoice(request);
}
