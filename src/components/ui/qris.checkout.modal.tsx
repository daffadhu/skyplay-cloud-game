'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowSquareOut,
    ArrowsClockwise,
    CheckCircle,
    Clock,
    Copy,
    QrCode,
    WarningCircle,
    X,
} from '@phosphor-icons/react';

export interface CheckoutInvoiceSession {
    orderId: string;
    invoiceId: string;
    paymentUrl: string;
    imageUrl: string;
    amountIdr: number;
    expectedAmountIdr: number;
    expiresAt: string;
    planName: string;
}

type PaymentPollingStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED';

interface CheckoutStatusResponse {
    orderId: string;
    invoiceId?: string;
    status: PaymentPollingStatus;
    amountIdr: number;
    expectedAmountIdr?: number;
    expiresAt?: string;
    paidAt?: string;
    paymentUrl?: string;
    imageUrl?: string;
    error?: string;
}

interface QrisCheckoutModalProps {
    invoice: CheckoutInvoiceSession | undefined;
    onClose: () => void;
    onPaid: () => Promise<void> | void;
}

// GOREKK Plan Basic requires minimum 6000ms between requests
const POLL_INTERVAL_MS = 7500;
const MIN_AUTO_POLL_GAP_MS = 6500;

function formatRupiah(amount: number): string {
    return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

function formatRemainingTime(expiresAtIso: string, nowMs: number): { label: string; expired: boolean } {
    const expiresMs = Date.parse(expiresAtIso);
    if (!Number.isFinite(expiresMs)) {
        return { label: '--:--', expired: false };
    }
    const diffSeconds = Math.max(0, Math.floor((expiresMs - nowMs) / 1000));
    const minutes = Math.floor(diffSeconds / 60);
    const seconds = diffSeconds % 60;
    return {
        label: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
        expired: diffSeconds <= 0,
    };
}

interface QrisCheckoutModalContentProps {
    invoice: CheckoutInvoiceSession;
    onClose: () => void;
    onPaid: () => Promise<void> | void;
}

export function QrisCheckoutModal({ invoice, onClose, onPaid }: QrisCheckoutModalProps) {
    return (
        <AnimatePresence>
            {invoice && (
                <QrisCheckoutModalContent
                    key={invoice.orderId}
                    invoice={invoice}
                    onClose={onClose}
                    onPaid={onPaid}
                />
            )}
        </AnimatePresence>
    );
}

function QrisCheckoutModalContent({ invoice, onClose, onPaid }: QrisCheckoutModalContentProps) {
    const [status, setStatus] = useState<PaymentPollingStatus>('PENDING');
    const [checking, setChecking] = useState(false);
    const [statusError, setStatusError] = useState<string | undefined>(undefined);
    const [qrImageError, setQrImageError] = useState(false);
    const [qrRetryCount, setQrRetryCount] = useState(0);
    const [copiedOrderId, setCopiedOrderId] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [resolvedAmount, setResolvedAmount] = useState<number>(() =>
        invoice.expectedAmountIdr || invoice.amountIdr,
    );

    const paidHandledRef = useRef(false);
    const checkingRef = useRef(false);
    const lastPollAtRef = useRef(0);

    useEffect(() => {
        lastPollAtRef.current = Date.now();
    }, []);

    const checkPaymentStatus = useCallback(async (forceManual = false): Promise<void> => {
        if (paidHandledRef.current || checkingRef.current) {
            return;
        }
        const now = Date.now();
        if (!forceManual && now - lastPollAtRef.current < MIN_AUTO_POLL_GAP_MS) {
            return;
        }
        lastPollAtRef.current = now;

        checkingRef.current = true;
        setChecking(true);
        try {
            const response = await fetch(
                `/api/checkout/status?orderId=${encodeURIComponent(invoice.orderId)}`,
                {
                    credentials: 'include',
                    cache: 'no-store',
                },
            );

            if (!response.ok) {
                const errBody = (await response.json().catch(() => ({}))) as { error?: string };
                setStatusError(errBody.error ?? 'Gagal memeriksa status pembayaran.');
                return;
            }

            const data = (await response.json()) as CheckoutStatusResponse;
            setStatusError(undefined);

            if (typeof data.expectedAmountIdr === 'number' && data.expectedAmountIdr > 0) {
                setResolvedAmount(data.expectedAmountIdr);
            }

            setStatus(data.status);

            if (data.status === 'PAID' && !paidHandledRef.current) {
                paidHandledRef.current = true;
                await onPaid();
            }
        } catch {
            setStatusError('Koneksi terganggu saat cek status. Akan dicoba otomatis...');
        } finally {
            checkingRef.current = false;
            setChecking(false);
        }
    }, [invoice.orderId, onPaid]);

    const countdown = formatRemainingTime(invoice.expiresAt, nowMs);
    const effectiveStatus: PaymentPollingStatus =
        status === 'PENDING' && countdown.expired ? 'EXPIRED' : status;

    useEffect(() => {
        if (effectiveStatus !== 'PENDING') {
            return;
        }

        const intervalId = window.setInterval(() => {
            void checkPaymentStatus();
        }, POLL_INTERVAL_MS);

        function handleResumeCheck(): void {
            if (document.visibilityState === 'visible') {
                void checkPaymentStatus();
            }
        }

        window.addEventListener('focus', handleResumeCheck);
        document.addEventListener('visibilitychange', handleResumeCheck);

        return () => {
            window.clearInterval(intervalId);
            window.removeEventListener('focus', handleResumeCheck);
            document.removeEventListener('visibilitychange', handleResumeCheck);
        };
    }, [effectiveStatus, checkPaymentStatus]);

    useEffect(() => {
        if (effectiveStatus !== 'PENDING') {
            return;
        }
        const timerId = window.setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        return () => window.clearInterval(timerId);
    }, [effectiveStatus]);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape' && effectiveStatus !== 'PAID') {
                onClose();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [effectiveStatus, onClose]);

    async function handleCopyOrderId(): Promise<void> {
        try {
            await navigator.clipboard.writeText(invoice.orderId);
            setCopiedOrderId(true);
            window.setTimeout(() => setCopiedOrderId(false), 2000);
        } catch {
            // Ignore clipboard errors on restricted contexts
        }
    }

    const displayAmount = resolvedAmount || invoice.expectedAmountIdr || invoice.amountIdr;
    const qrProxyUrl = `/api/checkout/qr?orderId=${encodeURIComponent(invoice.orderId)}&v=${qrRetryCount}`;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qris-checkout-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={effectiveStatus === 'PAID' ? undefined : onClose}
                        className="fixed inset-0"
                        style={{ backgroundColor: 'var(--sp-scrim)' }}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="sp-surface chamfer-lg relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto p-6 sm:p-7"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p
                                    className="font-mono-tech text-xs font-semibold uppercase tracking-widest"
                                    style={{ color: 'var(--sp-accent)' }}
                                >
                                    PEMBAYARAN QRIS
                                </p>
                                <h2
                                    id="qris-checkout-modal-title"
                                    className="mt-1 font-display text-xl sm:text-2xl"
                                    style={{ color: 'var(--sp-text)' }}
                                >
                                    {invoice.planName}
                                </h2>
                            </div>
                            {effectiveStatus !== 'PAID' && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Tutup dialog pembayaran"
                                    className="sp-panel chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                    style={{ color: 'var(--sp-text)' }}
                                >
                                    <X size={18} weight="bold" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        {effectiveStatus === 'PAID' ? (
                            <div
                                className="mt-6 flex flex-col items-center border p-6 text-center"
                                style={{
                                    borderColor: 'var(--sp-success)',
                                    backgroundColor: 'rgba(74, 222, 128, 0.08)',
                                }}
                            >
                                <CheckCircle size={44} weight="bold" style={{ color: 'var(--sp-success)' }} aria-hidden="true" />
                                <p className="mt-3 font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                                    Pembayaran Berhasil
                                </p>
                                <p className="mt-1.5 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                                    Paket {invoice.planName} sudah aktif di akun kamu. Mengarahkan ke Dashboard...
                                </p>
                            </div>
                        ) : effectiveStatus === 'EXPIRED' || effectiveStatus === 'FAILED' ? (
                            <div
                                className="mt-6 flex flex-col items-center border p-6 text-center"
                                style={{
                                    borderColor: 'var(--sp-danger)',
                                    backgroundColor: 'rgba(248, 113, 113, 0.08)',
                                }}
                            >
                                <WarningCircle size={44} weight="bold" style={{ color: 'var(--sp-danger)' }} aria-hidden="true" />
                                <p className="mt-3 font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                                    {effectiveStatus === 'EXPIRED' ? 'Invoice Kedaluwarsa' : 'Pembayaran Gagal'}
                                </p>
                                <p className="mt-1.5 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                                    Waktu pembayaran sudah habis atau transaksi dibatalkan. Tutup dialog ini lalu pilih paket lagi untuk membuat QRIS baru.
                                </p>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="sp-btn-primary chamfer-sm mt-5 inline-flex min-h-11 items-center justify-center px-5 text-xs"
                                >
                                    Tutup & Buat Ulang
                                </button>
                            </div>
                        ) : (
                            <>
                                <div
                                    className="sp-panel chamfer-md mt-5 flex flex-wrap items-center justify-between gap-3 border p-4"
                                    style={{ borderColor: 'var(--sp-border)' }}
                                >
                                    <div>
                                        <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                            Total Bayar
                                        </p>
                                        <p className="mt-0.5 font-display text-2xl" style={{ color: 'var(--sp-text)' }}>
                                            {formatRupiah(displayAmount)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                            Batas Waktu
                                        </p>
                                        <p
                                            className="mt-0.5 inline-flex items-center gap-1.5 font-mono-tech text-base font-bold"
                                            style={{ color: 'var(--sp-accent)' }}
                                        >
                                            <Clock size={16} weight="bold" aria-hidden="true" />
                                            <span>{countdown.label}</span>
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-5 flex flex-col items-center">
                                    {!qrImageError ? (
                                        <div className="rounded-lg bg-white p-3 shadow-sm">
                                            <img
                                                src={qrProxyUrl}
                                                alt={`Kode QRIS untuk ${invoice.planName}`}
                                                onError={() => setQrImageError(true)}
                                                className="h-60 w-60 object-contain sm:h-64 sm:w-64"
                                            />
                                        </div>
                                    ) : (
                                        <div
                                            className="sp-panel chamfer-md flex w-full flex-col items-center border p-6 text-center"
                                            style={{ borderColor: 'var(--sp-border)' }}
                                        >
                                            <QrCode size={40} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                            <p className="mt-3 text-sm font-medium" style={{ color: 'var(--sp-text)' }}>
                                                Gambar QRIS belum termuat
                                            </p>
                                            <p className="mt-1 text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                                                Klik muat ulang QR atau buka halaman pembayaran di tab baru. Halaman ini tetap otomatis kembali ke Dashboard setelah lunas.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setQrImageError(false);
                                                    setQrRetryCount((prev) => prev + 1);
                                                }}
                                                className="sp-btn-outline chamfer-sm mt-4 inline-flex min-h-10 items-center gap-2 px-4 text-xs"
                                            >
                                                <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
                                                <span>Muat Ulang QR</span>
                                            </button>
                                        </div>
                                    )}

                                    <p className="mt-3 text-center text-xs leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                        Scan QRIS pakai ShopeePay, GoPay, OVO, DANA, atau Mobile Banking. Jangan tutup halaman ini — status dicek otomatis tiap beberapa detik.
                                    </p>
                                </div>

                                <div
                                    className="mt-4 flex items-center justify-between gap-2 border px-3.5 py-2.5 font-mono-tech text-xs"
                                    style={{
                                        borderColor: 'var(--sp-border)',
                                        backgroundColor: 'var(--sp-bg-panel)',
                                        color: 'var(--sp-text-muted)',
                                    }}
                                >
                                    <span className="truncate">Order: {invoice.orderId}</span>
                                    <button
                                        type="button"
                                        onClick={() => void handleCopyOrderId()}
                                        className="inline-flex shrink-0 items-center gap-1 font-semibold"
                                        style={{ color: 'var(--sp-accent)' }}
                                    >
                                        <Copy size={14} weight="bold" aria-hidden="true" />
                                        <span>{copiedOrderId ? 'Tersalin' : 'Salin'}</span>
                                    </button>
                                </div>

                                {statusError && (
                                    <p
                                        role="alert"
                                        className="mt-3 text-xs"
                                        style={{ color: 'var(--sp-danger)' }}
                                    >
                                        {statusError}
                                    </p>
                                )}

                                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                                    <button
                                        type="button"
                                        disabled={checking}
                                        onClick={() => void checkPaymentStatus(true)}
                                        className="sp-btn-primary chamfer-sm flex min-h-11 flex-1 items-center justify-center gap-2 px-4 text-xs disabled:opacity-60"
                                    >
                                        <ArrowsClockwise
                                            size={16}
                                            weight="bold"
                                            className={checking ? 'animate-spin' : ''}
                                            aria-hidden="true"
                                        />
                                        <span>{checking ? 'Mengecek...' : 'Saya Sudah Bayar'}</span>
                                    </button>

                                    {invoice.paymentUrl && (
                                        <a
                                            href={invoice.paymentUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="sp-btn-outline chamfer-sm flex min-h-11 items-center justify-center gap-2 px-4 text-xs"
                                        >
                                            <ArrowSquareOut size={16} weight="bold" aria-hidden="true" />
                                            <span>Buka di Tab Baru</span>
                                        </a>
                                    )}
                                </div>
                            </>
                        )}
                    </motion.div>
        </div>
    );
}
