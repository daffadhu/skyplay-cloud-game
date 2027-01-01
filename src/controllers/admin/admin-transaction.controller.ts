import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import {
    getGorekkShopeePayInvoiceStatus,
    isGorekkConfigured,
    isGorekkInvoiceMatchingTransaction,
} from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';
import { manualSettleSchema, TransactionModel } from '@/models/transaction.model';

function escapeCsvCell(value: string | number | undefined): string {
    const raw = value === undefined ? '' : String(value);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    if (/[",\n\r]/.test(safe)) {
        return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
}

export const AdminTransactionController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const url = new URL(request.url);
        const status = url.searchParams.get('status')?.toUpperCase() ?? 'ALL';
        const query = url.searchParams.get('q')?.trim() ?? '';
        const format = url.searchParams.get('format')?.toLowerCase();
        const limitParam = Number(url.searchParams.get('limit') ?? '100');
        const take = Number.isFinite(limitParam) ? Math.min(500, Math.max(1, Math.floor(limitParam))) : 100;

        const transactions = await TransactionModel.listForAdmin({ status, query, take });

        if (format === 'csv') {
            const header = [
                'Order ID',
                'Nama User',
                'Email',
                'Paket',
                'Nominal IDR',
                'Metode',
                'Status',
                'Gateway Ref',
                'Dibayar',
                'Dibuat',
            ];
            const rows = transactions.map((tx) => [
                escapeCsvCell(tx.orderId),
                escapeCsvCell(tx.user.name),
                escapeCsvCell(tx.user.email),
                escapeCsvCell(tx.plan.name),
                escapeCsvCell(tx.amountIdr),
                escapeCsvCell(tx.paymentMethod ?? ''),
                escapeCsvCell(tx.status),
                escapeCsvCell(tx.gatewayRef ?? ''),
                escapeCsvCell(tx.paidAt?.toISOString() ?? ''),
                escapeCsvCell(tx.createdAt.toISOString()),
            ]);
            const csvContent = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');

            return new NextResponse(csvContent, {
                status: 200,
                headers: {
                    'Content-Type': 'text/csv; charset=utf-8',
                    'Content-Disposition': 'attachment; filename="skyplay-transactions.csv"',
                },
            });
        }

        return NextResponse.json({
            transactions: transactions.map((tx) => ({
                id: tx.id,
                orderId: tx.orderId,
                amountIdr: tx.amountIdr,
                paymentMethod: tx.paymentMethod ?? undefined,
                status: tx.status,
                gatewayRef: tx.gatewayRef ?? undefined,
                paidAt: tx.paidAt?.toISOString(),
                createdAt: tx.createdAt.toISOString(),
                user: tx.user,
                plan: tx.plan,
            })),
        });
    },

    async syncWithGorekk(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const transaction = await TransactionModel.findByIdWithPlan(id);
        if (!transaction) {
            return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
        }
        if (transaction.status === 'PAID') {
            return NextResponse.json({
                status: 'PAID',
                message: 'Transaksi sudah berstatus PAID.',
                synced: false,
            });
        }
        if (!transaction.gatewayRef) {
            return NextResponse.json(
                { error: 'Transaksi ini tidak memiliki gatewayRef GOREKK.' },
                { status: 400 },
            );
        }
        if (!isGorekkConfigured()) {
            return NextResponse.json(
                { error: 'Layanan pembayaran GOREKK belum aktif di server.' },
                { status: 400 },
            );
        }

        try {
            const invoice = await getGorekkShopeePayInvoiceStatus(transaction.gatewayRef);
            const mappedStatus = mapGorekkStatusToTransactionStatus(invoice.status);

            if (mappedStatus === 'PAID') {
                const matchCheck = isGorekkInvoiceMatchingTransaction(invoice, transaction);
                if (!matchCheck.valid) {
                    return NextResponse.json(
                        { error: matchCheck.reason ?? 'Verifikasi invoice GOREKK tidak cocok.' },
                        { status: 422 },
                    );
                }

                const parsedPaidAt = invoice.paidAt ? new Date(invoice.paidAt) : new Date();
                const safePaidAt = Number.isNaN(parsedPaidAt.getTime()) ? new Date() : parsedPaidAt;

                const settlement = await settlePaidTransaction({
                    transaction,
                    gatewayRef: invoice.id,
                    paidAt: safePaidAt,
                });

                await recordAdminAuditLog({
                    admin: authResult.admin,
                    action: 'TRANSACTION_SYNC_GOREKK',
                    targetType: 'transaction',
                    targetId: transaction.id,
                    metadata: {
                        orderId: transaction.orderId,
                        previousStatus: transaction.status,
                        newStatus: 'PAID',
                        idempotent: settlement.idempotent,
                        gatewayRef: invoice.id,
                    },
                    request,
                });

                return NextResponse.json({
                    status: 'PAID',
                    message: 'Sinkronisasi berhasil: pembayaran terkonfirmasi PAID dan paket diaktifkan.',
                    synced: true,
                });
            }

            if (mappedStatus !== transaction.status) {
                await TransactionModel.updateStatus(transaction.id, mappedStatus);
                await recordAdminAuditLog({
                    admin: authResult.admin,
                    action: 'TRANSACTION_SYNC_GOREKK',
                    targetType: 'transaction',
                    targetId: transaction.id,
                    metadata: {
                        orderId: transaction.orderId,
                        previousStatus: transaction.status,
                        newStatus: mappedStatus,
                        gatewayRef: invoice.id,
                    },
                    request,
                });
            }

            return NextResponse.json({
                status: mappedStatus,
                message: `Status GOREKK saat ini: ${mappedStatus}.`,
                synced: true,
            });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Gagal menghubungi API GOREKK.';
            return NextResponse.json({ error: message }, { status: 502 });
        }
    },

    async manualSettle(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = manualSettleSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        const transaction = await TransactionModel.findByIdWithPlan(id);
        if (!transaction) {
            return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
        }
        if (transaction.status === 'PAID') {
            return NextResponse.json({ error: 'Transaksi sudah berstatus PAID.' }, { status: 409 });
        }

        const settlement = await settlePaidTransaction({
            transaction,
            paymentMethod: transaction.paymentMethod ?? 'manual_admin',
            paidAt: new Date(),
        });

        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'TRANSACTION_MANUAL_SETTLE',
            targetType: 'transaction',
            targetId: transaction.id,
            metadata: {
                orderId: transaction.orderId,
                userId: transaction.userId,
                planId: transaction.planId,
                amountIdr: transaction.amountIdr,
                previousStatus: transaction.status,
                reason: parsed.data.reason,
                idempotent: settlement.idempotent,
            },
            request,
        });

        return NextResponse.json({ ok: true, status: 'PAID', idempotent: settlement.idempotent });
    },
};
