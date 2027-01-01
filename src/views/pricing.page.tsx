'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle, Crown, Minus, QrCode, WarningCircle } from '@phosphor-icons/react';
import { PRICING_PLANS, type PricingPlan } from '../data/games.data';
import { mapDbPlanToPricingPlan, type ActivePlanRecord } from '../lib/plan-format';
import { useAccount } from '../context/account.context';
import { useSound } from '../context/sound.context';
import { QrisCheckoutModal, type CheckoutInvoiceSession } from '../components/ui/qris.checkout.modal';

interface PricingPageProps {
    initialPlans?: ActivePlanRecord[];
}

interface ComparisonRow {
    feature: string;
    free: boolean;
    premium: boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
    { feature: 'Browse the game catalog and title details', free: true, premium: true },
    { feature: 'Full access to the AAA game library', free: false, premium: true },
    { feature: 'Cloud gaming straight from remote servers', free: false, premium: true },
    { feature: 'Zero local game downloads on your device', free: false, premium: true },
    { feature: 'High-quality streaming scaled to server capacity', free: false, premium: true },
    { feature: 'Access across Desktop, Laptop, Mobile, and Smart TV', free: false, premium: true },
    { feature: 'Cross-device synced progress (where supported by title)', free: false, premium: true },
];

interface CheckoutApiResponse {
    orderId?: string;
    invoiceId?: string;
    paymentUrl?: string;
    redirectUrl?: string;
    imageUrl?: string;
    amountIdr?: number;
    expectedAmountIdr?: number;
    expiresAt?: string;
    planName?: string;
    error?: string;
}

export function PricingPage({ initialPlans }: PricingPageProps) {
    const router = useRouter();
    const { user, subscription, refreshProfile } = useAccount();
    const { playCue } = useSound();
    const [plans, setPlans] = useState<PricingPlan[]>(() =>
        initialPlans !== undefined
            ? initialPlans.map(mapDbPlanToPricingPlan)
            : PRICING_PLANS,
    );
    const [selectedPlan, setSelectedPlan] = useState<PricingPlan | undefined>(undefined);
    const [loadingPlanId, setLoadingPlanId] = useState<string | undefined>(undefined);
    const [checkoutError, setCheckoutError] = useState<string | undefined>(undefined);
    const [activeInvoice, setActiveInvoice] = useState<CheckoutInvoiceSession | undefined>(undefined);
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function syncPlans(): Promise<void> {
            try {
                const response = await fetch('/api/plans', { cache: 'no-store' });
                if (!response.ok) {
                    return;
                }
                const data = (await response.json()) as { plans?: ActivePlanRecord[] };
                if (!cancelled && Array.isArray(data.plans)) {
                    setPlans(data.plans.map(mapDbPlanToPricingPlan));
                }
            } catch {
                // Keep initial SSR or fallback plans on transient network errors
            }
        }

        void syncPlans();
        return () => {
            cancelled = true;
        };
    }, []);

    const handlePaymentPaid = useCallback(async (): Promise<void> => {
        await refreshProfile();
        window.setTimeout(() => {
            setIsCheckoutModalOpen(false);
            setActiveInvoice(undefined);
            router.push('/dashboard');
            router.refresh();
        }, 1200);
    }, [refreshProfile, router]);

    async function handleChoosePlan(plan: PricingPlan): Promise<void> {
        playCue('open');
        setSelectedPlan(plan);
        setCheckoutError(undefined);

        if (!user) {
            router.push('/login?redirect=/pricing');
            return;
        }

        setLoadingPlanId(plan.id);
        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ planId: plan.id }),
            });

            const data = (await response.json()) as CheckoutApiResponse;

            if (!response.ok) {
                setCheckoutError(data.error ?? 'Gagal memulai checkout. Coba lagi.');
                return;
            }

            const paymentUrl = data.paymentUrl ?? data.redirectUrl ?? '';
            if (!data.orderId || !data.invoiceId) {
                setCheckoutError('Respons pembayaran tidak lengkap. Silakan coba lagi.');
                return;
            }

            setActiveInvoice({
                orderId: data.orderId,
                invoiceId: data.invoiceId,
                paymentUrl,
                imageUrl: data.imageUrl ?? '',
                amountIdr: data.amountIdr ?? plan.priceIdr,
                expectedAmountIdr: data.expectedAmountIdr ?? data.amountIdr ?? plan.priceIdr,
                expiresAt: data.expiresAt ?? new Date(Date.now() + 15 * 60 * 1000).toISOString(),
                planName: data.planName ?? plan.name,
            });
            setIsCheckoutModalOpen(true);
        } catch {
            setCheckoutError('Tidak dapat terhubung ke server pembayaran. Coba lagi.');
        } finally {
            setLoadingPlanId(undefined);
        }
    }

    return (
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
            <div className="max-w-2xl">
                <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                    SKYPLAY PREMIUM
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-5xl" style={{ color: 'var(--sp-text)' }}>
                    Pay for the time you play
                </h1>
                <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--sp-text-muted)' }}>
                    Choose a Daily, Weekly, or Monthly pass. Hover any plan card to preview titles included with
                    Premium access.
                </p>
            </div>

            {subscription && (
                <div
                    role="status"
                    className="sp-panel chamfer-md mt-8 flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-center"
                    style={{ borderColor: 'var(--sp-success)' }}
                >
                    <div className="flex items-start gap-3">
                        <Crown size={24} weight="bold" style={{ color: 'var(--sp-success)' }} aria-hidden="true" />
                        <div>
                            <p className="font-display text-base" style={{ color: 'var(--sp-text)' }}>
                                SkyPlay Premium Aktif: {subscription.planName} ({subscription.remainingDays} hari tersisa)
                            </p>
                            <p className="mt-1 text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                                Aktif sampai{' '}
                                {new Date(subscription.endsAt).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                                . Membeli paket lagi akan otomatis memperpanjang masa aktif kamu.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/games"
                        className="sp-btn-outline chamfer-sm inline-flex min-h-11 shrink-0 items-center px-5 text-xs"
                    >
                        Mainkan Game
                    </Link>
                </div>
            )}

            {selectedPlan && (
                <div
                    role={checkoutError ? 'alert' : 'status'}
                    aria-live="polite"
                    className="sp-panel chamfer-md mt-8 flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-center"
                    style={{ borderColor: checkoutError ? 'var(--sp-danger)' : 'var(--sp-accent)' }}
                >
                    <div className="flex items-start gap-3">
                        {checkoutError ? (
                            <WarningCircle size={24} weight="bold" style={{ color: 'var(--sp-danger)' }} aria-hidden="true" />
                        ) : (
                            <CheckCircle size={24} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                        )}
                        <div>
                            <p className="font-display text-base" style={{ color: 'var(--sp-text)' }}>
                                Selected plan: {selectedPlan.name} ({selectedPlan.formattedPrice} {selectedPlan.periodLabel})
                            </p>
                            <p className="mt-1 text-xs" style={{ color: checkoutError ? 'var(--sp-danger)' : 'var(--sp-text-muted)' }}>
                                {checkoutError
                                    ? checkoutError
                                    : (activeInvoice
                                          ? `Menunggu pembayaran QRIS (${activeInvoice.orderId}). Selesaikan scan agar otomatis kembali ke Dashboard.`
                                          : (user
                                                ? 'Preparing your ShopeePay QRIS payment invoice...'
                                                : 'Sign in or create an account first to purchase a plan.'))}
                            </p>
                        </div>
                    </div>
                    {activeInvoice && !checkoutError ? (
                        <button
                            type="button"
                            onClick={() => setIsCheckoutModalOpen(true)}
                            className="sp-btn-primary chamfer-sm inline-flex min-h-11 shrink-0 items-center gap-2 px-5 text-xs"
                        >
                            <QrCode size={16} weight="bold" aria-hidden="true" />
                            <span>Tampilkan QRIS</span>
                        </button>
                    ) : (
                        <Link
                            href={user ? '/dashboard' : '/register'}
                            className="sp-btn-primary chamfer-sm inline-flex min-h-11 shrink-0 items-center px-5 text-xs"
                        >
                            {user ? 'Open Dashboard' : 'Create Account'}
                        </Link>
                    )}
                </div>
            )}

            {plans.length === 0 ? (
                <div className="sp-surface chamfer-lg mt-12 p-8 text-center">
                    <p className="font-display text-lg" style={{ color: 'var(--sp-text)' }}>
                        No active plans available right now
                    </p>
                    <p className="mt-2 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                        Please check back shortly or contact our support team for assistance.
                    </p>
                </div>
            ) : (
            <div className="mt-12 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-3 lg:gap-7">
                {plans.map((plan) => {
                    const isPicked = selectedPlan?.id === plan.id;
                    const isHighlighted = plan.recommended || isPicked;
                    const isProcessing = loadingPlanId === plan.id;

                    return (
                        <article
                            key={plan.id}
                            tabIndex={0}
                            onMouseEnter={() => playCue('hover')}
                            className="sp-plan-card group flex flex-col"
                        >
                            <div className="sp-plan-shards" aria-hidden="true">
                                {plan.shardImages.map((imageUrl, idx) => (
                                    <i
                                        key={`${plan.id}-${idx}`}
                                        className="sp-plan-shard"
                                        style={{
                                            backgroundImage: `url(${imageUrl})`,
                                        }}
                                    />
                                ))}
                            </div>

                            <div
                                className={`sp-surface chamfer-lg relative z-10 flex h-full flex-col justify-between p-6 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 sm:p-8 ${plan.recommended ? 'sp-accent-focus' : ''}`}
                                style={{
                                    borderColor: isHighlighted ? 'var(--sp-accent)' : 'var(--sp-border)',
                                    borderWidth: isHighlighted ? '2px' : '1px',
                                }}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-3">
                                        <h2 className="font-display text-xl sm:text-2xl" style={{ color: 'var(--sp-text)' }}>
                                            {plan.name}
                                        </h2>
                                        {plan.recommended && (
                                            <span
                                                className="chamfer-sm px-2.5 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
                                                style={{ backgroundColor: 'var(--sp-accent)', color: 'var(--sp-accent-ink)' }}
                                            >
                                                Best Value
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                        {plan.description}
                                    </p>

                                    <div className="mt-5">
                                        <div className="font-display text-3xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                                            {plan.formattedPrice}
                                        </div>
                                        <p className="mt-1 font-mono-tech text-xs uppercase tracking-wider" style={{ color: 'var(--sp-accent)' }}>
                                            {plan.durationText}
                                        </p>
                                    </div>

                                    <ul className="mt-6 flex flex-col gap-3 border-t pt-6" style={{ borderColor: 'var(--sp-border)' }}>
                                        {plan.features.map((feature) => (
                                            <li key={feature} className="flex items-start gap-2.5 text-sm" style={{ color: 'var(--sp-text)' }}>
                                                <Check size={17} weight="bold" className="mt-0.5 shrink-0" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                                <span>{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <button
                                    type="button"
                                    disabled={loadingPlanId !== undefined}
                                    onClick={() => void handleChoosePlan(plan)}
                                    className={`${isHighlighted ? 'sp-btn-primary' : 'sp-btn-outline'} chamfer-sm mt-8 flex min-h-12 w-full items-center justify-center px-5 text-xs disabled:opacity-60`}
                                >
                                    {isProcessing
                                        ? 'Processing...'
                                        : (subscription ? `Extend with ${plan.name}` : `Choose ${plan.name}`)}
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>
            )}

            <p className="mt-8 text-center font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                Supports instant QRIS payments (ShopeePay, GoPay, OVO, DANA, and Indonesian mobile banking) via GOREKK ShopeePay.
            </p>

            <section className="mt-16 border-t pt-12" style={{ borderColor: 'var(--sp-border)' }}>
                <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                    ACCESS COMPARISON
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl" style={{ color: 'var(--sp-text)' }}>
                    Free vs. Premium
                </h2>

                <div className="sp-surface chamfer-md mt-6 overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b font-mono-tech text-xs uppercase tracking-wider" style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}>
                                <th scope="col" className="px-5 py-4 font-semibold">Feature</th>
                                <th scope="col" className="w-28 px-5 py-4 text-center font-semibold">Free</th>
                                <th scope="col" className="w-32 px-5 py-4 text-center font-semibold" style={{ color: 'var(--sp-accent)' }}>Premium</th>
                            </tr>
                        </thead>
                        <tbody>
                            {COMPARISON_ROWS.map((row) => (
                                <tr key={row.feature} className="border-b last:border-b-0" style={{ borderColor: 'var(--sp-border)' }}>
                                    <td className="px-5 py-3.5" style={{ color: 'var(--sp-text)' }}>
                                        {row.feature}
                                    </td>
                                    <td className="px-5 py-3.5 text-center">
                                        {row.free ? (
                                            <span className="inline-flex items-center justify-center gap-1 font-mono-tech text-xs font-semibold" style={{ color: 'var(--sp-success)' }}>
                                                <Check size={15} weight="bold" aria-hidden="true" />
                                                <span>Yes</span>
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center justify-center gap-1 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                                                <Minus size={14} weight="bold" aria-hidden="true" />
                                                <span>No</span>
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5 text-center">
                                        <span className="inline-flex items-center justify-center gap-1 font-mono-tech text-xs font-semibold" style={{ color: 'var(--sp-accent)' }}>
                                            <Check size={15} weight="bold" aria-hidden="true" />
                                            <span>Yes</span>
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <QrisCheckoutModal
                invoice={isCheckoutModalOpen ? activeInvoice : undefined}
                onClose={() => setIsCheckoutModalOpen(false)}
                onPaid={handlePaymentPaid}
            />
        </div>
    );
}
