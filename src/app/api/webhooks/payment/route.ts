import type { NextResponse } from 'next/server';
import { WebhookController } from '@/controllers/webhook.controller';

export function POST(request: Request): Promise<NextResponse> {
    return WebhookController.handlePaymentWebhook(request);
}
