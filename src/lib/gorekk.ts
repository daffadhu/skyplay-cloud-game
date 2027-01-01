import { createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_GOREKK_BASE_URL = 'https://www.gorekk.web.id';
const DEFAULT_INVOICE_EXPIRES_SECONDS = 900;

export type GorekkInvoiceStatus = 'pending' | 'paid' | 'expired' | 'cancelled';

export interface GorekkCreateInvoiceRequest {
    orderId: string;
    amount: number;
    callbackUrl?: string;
    expiresIn?: number;
    sessionId?: string;
}

export interface GorekkCreateInvoiceResponse {
    invoiceId: string;
    paymentUrl: string;
    imageUrl: string;
    status: GorekkInvoiceStatus;
    amount: number;
    expectedAmount: number;
    expiresAt: string;
    providerOrderSn?: string;
}

export interface GorekkInvoiceDetail {
    id: string;
    orderId?: string;
    amount: number;
    expectedAmount: number;
    status: GorekkInvoiceStatus;
    txId?: string;
    providerOrderSn?: string;
    paidAt?: string;
    createdAt?: string;
    expiresAt?: string;
    paymentUrl?: string;
    imageUrl?: string;
}

interface GorekkShopeeInvoiceRawData {
    id?: string;
    session_id?: string;
    order_id?: string;
    amount?: number;
    expected_amount?: number;
    status?: string;
    provider_order_sn?: string;
    tx_id?: string;
    paid_at?: string;
    created_at?: string;
    expires_at?: string;
    pay_url?: string;
    payment_url?: string;
    image_url?: string;
}

interface GorekkShopeeCreateApiRawResponse {
    success?: boolean;
    error?: string;
    message?: string;
    invoice_id?: string;
    payment_url?: string;
    image_url?: string;
    status?: string;
    amount?: number;
    expected_amount?: number;
    order_id?: string;
    expires_at?: string;
    data?: GorekkShopeeInvoiceRawData;
}

interface GorekkShopeeDetailApiRawResponse {
    success?: boolean;
    error?: string;
    message?: string;
    data?: GorekkShopeeInvoiceRawData;
}

function getGorekkBaseUrl(): string {
    const configured = process.env.GOREKK_BASE_URL?.trim();
    if (!configured) {
        return DEFAULT_GOREKK_BASE_URL;
    }
    return configured.replace(/\/+$/, '');
}

export function resolveGorekkImageUrl(invoiceId: string, rawUrl?: string): string {
    const trimmed = rawUrl?.trim();
    if (trimmed) {
        if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
            return trimmed;
        }
        if (trimmed.startsWith('/')) {
            return `${getGorekkBaseUrl()}${trimmed}`;
        }
    }
    return `${getGorekkBaseUrl()}/api/shorekk/pay/${encodeURIComponent(invoiceId)}/qr.png`;
}

function getGorekkApiKey(): string | undefined {
    const key = process.env.GOREKK_API_KEY?.trim();
    return key && key.length > 0 ? key : undefined;
}

function normalizeGorekkStatus(status: string | undefined): GorekkInvoiceStatus {
    const lowered = status?.toLowerCase();
    if (lowered === 'paid' || lowered === 'expired' || lowered === 'cancelled') {
        return lowered;
    }
    return 'pending';
}

export function isGorekkConfigured(): boolean {
    return Boolean(getGorekkApiKey());
}

export function buildGorekkCallbackUrl(): string | undefined {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (!appUrl || !appUrl.startsWith('https://')) {
        return undefined;
    }
    const cleanBase = appUrl.replace(/\/+$/, '');
    return `${cleanBase}/api/webhooks/payment`;
}

export async function createGorekkShopeePayInvoice(
    payload: GorekkCreateInvoiceRequest,
): Promise<GorekkCreateInvoiceResponse> {
    const apiKey = getGorekkApiKey();
    if (!apiKey) {
        throw new Error('GOREKK_API_KEY is not configured');
    }

    const expiresInEnv = Number(process.env.GOREKK_INVOICE_EXPIRES_SECONDS);
    const rawExpires = payload.expiresIn
        ?? (Number.isFinite(expiresInEnv) && expiresInEnv >= 60 ? Math.floor(expiresInEnv) : DEFAULT_INVOICE_EXPIRES_SECONDS);
    const expiresIn = Math.min(86400, Math.max(60, rawExpires));

    const callbackUrl = payload.callbackUrl ?? buildGorekkCallbackUrl();
    const sessionId = payload.sessionId ?? process.env.GOREKK_SHOPEEPAY_SESSION_ID?.trim();
    const staticQr = process.env.GOREKK_SHOPEEPAY_STATIC_QR?.trim();

    const requestBody: Record<string, unknown> = {
        amount: Math.round(payload.amount),
        order_id: payload.orderId,
        expires_in: expiresIn,
    };

    if (callbackUrl && callbackUrl.startsWith('https://')) {
        requestBody.callback_url = callbackUrl;
    }

    if (sessionId) {
        requestBody.session_id = sessionId;
    }

    if (staticQr) {
        requestBody.static_qr = staticQr;
        requestBody.unique_amount = process.env.GOREKK_UNIQUE_AMOUNT === 'true';
    }

    const endpoint = `${getGorekkBaseUrl()}/api/v1/shorekk/invoices`;
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
        },
        body: JSON.stringify(requestBody),
        cache: 'no-store',
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GOREKK ShopeePay invoice create error (${response.status}): ${errorText}`);
    }

    const raw = (await response.json()) as GorekkShopeeCreateApiRawResponse;
    const invoiceId = raw.invoice_id ?? raw.data?.id;
    const paymentUrl = raw.payment_url ?? raw.data?.pay_url ?? raw.data?.payment_url;

    if (!raw.success || !invoiceId || !paymentUrl) {
        throw new Error(raw.message ?? raw.error ?? 'GOREKK ShopeePay response missing invoice_id or payment_url');
    }

    const imageUrl = resolveGorekkImageUrl(invoiceId, raw.image_url ?? raw.data?.image_url);

    return {
        invoiceId,
        paymentUrl,
        imageUrl,
        status: normalizeGorekkStatus(raw.status ?? raw.data?.status),
        amount: typeof raw.amount === 'number'
            ? raw.amount
            : (typeof raw.data?.amount === 'number' ? raw.data.amount : payload.amount),
        expectedAmount: typeof raw.expected_amount === 'number'
            ? raw.expected_amount
            : (typeof raw.data?.expected_amount === 'number' ? raw.data.expected_amount : payload.amount),
        expiresAt: raw.expires_at ?? raw.data?.expires_at ?? new Date(Date.now() + expiresIn * 1000).toISOString(),
        providerOrderSn: raw.data?.provider_order_sn,
    };
}

export async function getGorekkShopeePayInvoiceStatus(invoiceId: string): Promise<GorekkInvoiceDetail> {
    const apiKey = getGorekkApiKey();
    if (!apiKey) {
        throw new Error('GOREKK_API_KEY is not configured');
    }

    const endpoint = `${getGorekkBaseUrl()}/api/v1/shorekk/invoices/${encodeURIComponent(invoiceId)}`;
    const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            'X-API-Key': apiKey,
        },
        cache: 'no-store',
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GOREKK ShopeePay invoice detail error (${response.status}): ${errorText}`);
    }

    const raw = (await response.json()) as GorekkShopeeDetailApiRawResponse;
    const inv = raw.data;
    const idValue = inv?.id;

    if (!raw.success || !inv || !idValue) {
        throw new Error(raw.message ?? raw.error ?? 'GOREKK ShopeePay invoice detail response invalid');
    }

    return {
        id: idValue,
        orderId: inv.order_id,
        amount: typeof inv.amount === 'number' ? inv.amount : 0,
        expectedAmount: typeof inv.expected_amount === 'number' ? inv.expected_amount : 0,
        status: normalizeGorekkStatus(inv.status),
        txId: inv.tx_id,
        providerOrderSn: inv.provider_order_sn,
        paidAt: inv.paid_at,
        createdAt: inv.created_at,
        expiresAt: inv.expires_at,
        paymentUrl: inv.pay_url ?? inv.payment_url,
        imageUrl: resolveGorekkImageUrl(idValue, inv.image_url),
    };
}

export async function cancelGorekkShopeePayInvoice(invoiceId: string): Promise<GorekkInvoiceDetail> {
    const apiKey = getGorekkApiKey();
    if (!apiKey) {
        throw new Error('GOREKK_API_KEY is not configured');
    }

    const endpoint = `${getGorekkBaseUrl()}/api/v1/shorekk/invoices/${encodeURIComponent(invoiceId)}/cancel`;
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'X-API-Key': apiKey,
        },
        cache: 'no-store',
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GOREKK ShopeePay invoice cancel error (${response.status}): ${errorText}`);
    }

    const raw = (await response.json()) as GorekkShopeeDetailApiRawResponse;
    const inv = raw.data;
    const idValue = inv?.id;

    if (!raw.success || !inv || !idValue) {
        throw new Error(raw.message ?? raw.error ?? 'GOREKK ShopeePay cancel response invalid');
    }

    return {
        id: idValue,
        orderId: inv.order_id,
        amount: typeof inv.amount === 'number' ? inv.amount : 0,
        expectedAmount: typeof inv.expected_amount === 'number' ? inv.expected_amount : 0,
        status: normalizeGorekkStatus(inv.status),
        providerOrderSn: inv.provider_order_sn,
        paymentUrl: inv.pay_url ?? inv.payment_url,
        imageUrl: resolveGorekkImageUrl(idValue, inv.image_url),
    };
}

export function isGorekkInvoiceMatchingTransaction(
    invoice: GorekkInvoiceDetail,
    transaction: { orderId: string; amountIdr: number },
): { valid: boolean; reason?: string } {
    if (invoice.orderId && invoice.orderId !== transaction.orderId) {
        return { valid: false, reason: 'Order ID invoice GOREKK tidak cocok dengan transaksi.' };
    }
    const effectiveAmount = Math.max(invoice.amount, invoice.expectedAmount);
    if (effectiveAmount < transaction.amountIdr) {
        return { valid: false, reason: 'Nominal pembayaran GOREKK lebih kecil dari nominal transaksi.' };
    }
    return { valid: true };
}

export function verifyGorekkWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
    const secret = process.env.GOREKK_WEBHOOK_SECRET?.trim();
    if (!secret) {
        if (process.env.NODE_ENV === 'production') {
            console.error('[gorekk] GOREKK_WEBHOOK_SECRET is not set in production; rejecting webhook');
            return false;
        }
        console.warn('[gorekk] GOREKK_WEBHOOK_SECRET is not set; skipping HMAC verification in development');
        return true;
    }

    if (!signatureHeader) {
        return false;
    }

    const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
    const provided = signatureHeader.trim().toLowerCase();

    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');

    if (expectedBuf.length !== providedBuf.length) {
        return false;
    }

    return timingSafeEqual(expectedBuf, providedBuf);
}
