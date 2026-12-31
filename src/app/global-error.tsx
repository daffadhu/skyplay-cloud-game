'use client';

import { useEffect } from 'react';
import { Audiowide, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { ErrorStateView } from '@/components/ui/error.state';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '800'],
    variable: '--font-plus-jakarta',
    display: 'swap',
});

const audiowide = Audiowide({
    subsets: ['latin'],
    weight: ['400'],
    variable: '--font-audiowide',
    display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-jetbrains-mono',
    display: 'swap',
});

interface GlobalErrorProps {
    error: unknown;
    retry: () => void;
}

function extractErrorDigest(error: unknown): string | undefined {
    if (error instanceof Error && 'digest' in error && typeof error.digest === 'string') {
        return error.digest;
    }
    return undefined;
}

export default function GlobalError({ error, retry }: GlobalErrorProps) {
    const digest = extractErrorDigest(error);

    useEffect(() => {
        console.error(error);
    }, [error]);

    useEffect(() => {
        try {
            const stored = window.localStorage.getItem('skyplay_theme_mode');
            if (stored === 'light' || stored === 'dark') {
                document.documentElement.setAttribute('data-theme', stored);
            }
        } catch {
            // Keep default dark theme when storage is unavailable.
        }
    }, []);

    return (
        <html
            lang="en"
            data-theme="dark"
            suppressHydrationWarning
            className={`${plusJakartaSans.variable} ${audiowide.variable} ${jetBrainsMono.variable}`}
        >
            <body>
                <title>500 | SkyPlay Cloud</title>
                <main className="flex min-h-[100dvh] flex-col items-center justify-center px-4">
                    <ErrorStateView
                        code="500"
                        label="APPLICATION ERROR"
                        title="Critical service interruption"
                        description="The application layout could not recover from a fatal error. Retry the request or return to the main landing page."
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
                            label: 'Return Home',
                            href: '/',
                            icon: 'home',
                            hardNavigation: true,
                        }}
                    />
                </main>
            </body>
        </html>
    );
}
