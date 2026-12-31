'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CaretDown, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { useAccount } from '../context/account.context';
import { formatPlanPriceIdr, getPeriodLabel, type ActivePlanRecord } from '../lib/plan-format';

interface SupportPageProps {
    activePlans?: ActivePlanRecord[];
}

const BASE_FAQ_ITEMS = [
    {
        question: 'Can I stream games live right now?',
        answer: 'You can create an account, sync favorites, configure cloud session preferences, and select plans. The live GPU streaming orchestrator is in preparation and coming soon.',
    },
    {
        question: 'Do I need to download game files to my laptop or phone?',
        answer: 'No. All game files and updates run on remote SkyPlay servers, so your local device stays free of massive installs.',
    },
    {
        question: 'Which devices are planned to support SkyPlay Cloud?',
        answer: 'Desktop PCs, laptops, tablets, smartphones, and Smart TVs via modern web browsers. Final device support will align with the streaming backend specifications at launch.',
    },
];

function buildPlansFaqAnswer(activePlans?: ActivePlanRecord[]): string {
    if (!activePlans || activePlans.length === 0) {
        return 'Plans are built for flexibility with Daily, Weekly, and Monthly passes and no annual commitment. Check the Pricing page for the latest active options.';
    }
    const summary = activePlans
        .map((plan) => `${plan.name} (${formatPlanPriceIdr(plan.priceIdr)} ${getPeriodLabel(plan.durationDays)})`)
        .join(', ');
    return `Plans are built for flexibility with no annual commitment. Active plans currently include: ${summary}.`;
}

export function SupportPage({ activePlans }: SupportPageProps) {
    const { user } = useAccount();
    const faqItems = useMemo(
        () => [
            ...BASE_FAQ_ITEMS,
            {
                question: 'How do SkyPlay subscription passes work?',
                answer: buildPlansFaqAnswer(activePlans),
            },
        ],
        [activePlans],
    );
    const [openIndex, setOpenIndex] = useState<number | undefined>(0);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorText, setErrorText] = useState<string | undefined>(undefined);
    const [ticketId, setTicketId] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (user) {
            setName((prev) => prev || user.name);
            setEmail((prev) => prev || user.email);
        }
    }, [user]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setErrorText(undefined);
        setTicketId(undefined);

        if (!name.trim() || !email.trim() || !message.trim()) {
            setErrorText('Please fill in your name, email address, and message first.');
            return;
        }
        if (!email.includes('@')) {
            setErrorText('Please enter a valid email address.');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch('/api/support/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    message: message.trim(),
                }),
            });

            const data = (await response.json()) as { ticket?: { id: string }; error?: string };
            if (!response.ok) {
                setErrorText(data.error ?? 'Failed to submit support ticket. Please try again.');
                return;
            }

            setTicketId(data.ticket?.id ?? 'SUBMITTED');
            setMessage('');
        } catch {
            setErrorText('Unable to reach the support server. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
            <div className="max-w-2xl">
                <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                    HELP CENTER
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-5xl" style={{ color: 'var(--sp-text)' }}>
                    FAQ &amp; Support
                </h1>
                <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--sp-text-muted)' }}>
                    Find answers about how SkyPlay cloud gaming works or send a message directly to our team.
                </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                    <h2 className="font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                        Frequently asked questions
                    </h2>
                    <div className="mt-5 flex flex-col gap-3">
                        {faqItems.map((item, idx) => {
                            const isOpen = openIndex === idx;
                            return (
                                <div key={item.question} className="sp-surface chamfer-sm overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => setOpenIndex(isOpen ? undefined : idx)}
                                        aria-expanded={isOpen}
                                        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold transition-colors"
                                        style={{ color: 'var(--sp-text)' }}
                                    >
                                        <span className="text-sm sm:text-base">{item.question}</span>
                                        <CaretDown
                                            size={18}
                                            weight="bold"
                                            aria-hidden="true"
                                            className="shrink-0 transition-transform"
                                            style={{
                                                color: 'var(--sp-accent)',
                                                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                            }}
                                        />
                                    </button>
                                    {isOpen && (
                                        <div
                                            className="border-t px-5 py-4 text-sm leading-relaxed"
                                            style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}
                                        >
                                            {item.answer}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="lg:col-span-5">
                    <div className="sp-surface chamfer-md p-6 sm:p-8">
                        <h2 className="font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                            Send us a message
                        </h2>
                        <p className="mt-2 text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                            Or email us directly at support@skyplaycloud.id
                        </p>

                        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 flex flex-col gap-4" noValidate>
                            <div className="flex flex-col gap-2">
                                <label htmlFor="support-name" className="font-mono-tech text-xs font-semibold uppercase" style={{ color: 'var(--sp-text-muted)' }}>
                                    Your name
                                </label>
                                <input
                                    id="support-name"
                                    type="text"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Full name"
                                    className="sp-panel chamfer-sm min-h-12 px-3.5 text-sm"
                                    style={{ color: 'var(--sp-text)' }}
                                />
                            </div>

                            <div className="flex flex-col gap-2">
                                <label htmlFor="support-email" className="font-mono-tech text-xs font-semibold uppercase" style={{ color: 'var(--sp-text-muted)' }}>
                                    Email address
                                </label>
                                <input
                                    id="support-email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="email@example.com"
                                    className="sp-panel chamfer-sm min-h-12 px-3.5 text-sm"
                                    style={{ color: 'var(--sp-text)' }}
                                />
                            </div>

                            <div className="flex flex-col gap-2">
                                <label htmlFor="support-message" className="font-mono-tech text-xs font-semibold uppercase" style={{ color: 'var(--sp-text-muted)' }}>
                                    Message or issue
                                </label>
                                <textarea
                                    id="support-message"
                                    rows={4}
                                    value={message}
                                    onChange={(event) => setMessage(event.target.value)}
                                    placeholder="Write your question or issue details here..."
                                    className="sp-panel chamfer-sm p-3.5 text-sm"
                                    style={{ color: 'var(--sp-text)' }}
                                />
                            </div>

                            {errorText && (
                                <div role="alert" className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--sp-danger)' }}>
                                    <WarningCircle size={16} weight="bold" aria-hidden="true" />
                                    <span>{errorText}</span>
                                </div>
                            )}

                            {ticketId && (
                                <div role="status" className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--sp-success)' }}>
                                    <CheckCircle size={16} weight="bold" aria-hidden="true" />
                                    <span>Support ticket #{ticketId} received. Our team will follow up via email.</span>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="sp-btn-primary chamfer-sm mt-2 flex min-h-12 items-center justify-center px-5 text-xs disabled:opacity-60"
                            >
                                {submitting ? 'Sending...' : 'Send Message'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
