'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ErrorStateView } from '@/components/ui/error.state';

interface ErrorPageProps {
    error: unknown;
    retry: () => void;
}

function extractErrorDigest(error: unknown): string | undefined {
    if (error instanceof Error && 'digest' in error && typeof error.digest === 'string') {
        return error.digest;
    }
    return undefined;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
    const digest = extractErrorDigest(error);

    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <ErrorStateView
            code="500"
            label="RUNTIME ERROR"
            title="Something went wrong"
            description="An unexpected error interrupted this page. Try reloading the view, or return home while we keep your session intact."
            icon="warning"
            tone="danger"
            digest={digest}
            primaryAction={{
                kind: 'button',
                label: 'Try Again',
                onClick: () => retry(),
                icon: 'retry',
            }}
            secondaryAction={{
                kind: 'link',
                label: 'Back to Home',
                href: '/',
                icon: 'home',
            }}
            footerNote={
                <p>
                    If this keeps happening, share the reference ID above through{' '}
                    <Link
                        href="/support"
                        className="font-semibold underline underline-offset-4"
                        style={{ color: 'var(--sp-accent-soft)' }}
                    >
                        SkyPlay Support
                    </Link>
                    .
                </p>
            }
        />
    );
}
