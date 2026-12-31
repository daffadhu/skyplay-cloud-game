import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { resolveGorekkImageUrl } from '@/lib/gorekk';
import { getServerSessionUser } from '@/lib/session';

export async function GET(request: Request): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId')?.trim();
    if (!orderId) {
        return NextResponse.json({ error: 'Parameter orderId wajib diisi.' }, { status: 400 });
    }

    const transaction = await prisma.transaction.findUnique({
        where: { orderId },
        select: {
            userId: true,
            gatewayRef: true,
        },
    });

    if (!transaction || transaction.userId !== user.id || !transaction.gatewayRef) {
        return NextResponse.json({ error: 'QR invoice tidak ditemukan.' }, { status: 404 });
    }

    const qrUrl = resolveGorekkImageUrl(transaction.gatewayRef);

    try {
        const upstream = await fetch(qrUrl, {
            method: 'GET',
            headers: {
                Accept: 'image/png,image/*;q=0.9,*/*;q=0.8',
            },
            cache: 'no-store',
        });

        if (!upstream.ok) {
            return NextResponse.json(
                { error: `Gagal memuat gambar QRIS (${upstream.status}).` },
                { status: 502 },
            );
        }

        const contentType = upstream.headers.get('content-type') ?? 'image/png';
        const imageBuffer = await upstream.arrayBuffer();

        return new NextResponse(imageBuffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'no-store, max-age=0',
            },
        });
    } catch (error: unknown) {
        console.error('[checkout/qr] Failed proxying GOREKK QR image:', error);
        return NextResponse.json({ error: 'Tidak dapat mengambil gambar QRIS.' }, { status: 502 });
    }
}
