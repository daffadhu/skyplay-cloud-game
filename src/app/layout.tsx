import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Audiowide, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { AppShell } from '@/components/layout/app.shell';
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

export const metadata: Metadata = {
    title: 'SkyPlay Cloud | Cloud Gaming for Every Device',
    description:
        'Play AAA PC games from cloud servers directly on your desktop, laptop, smartphone, and Smart TV with zero local installs.',
    icons: {
        icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    },
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html
            lang="en"
            data-theme="dark"
            suppressHydrationWarning
            className={`${plusJakartaSans.variable} ${audiowide.variable} ${jetBrainsMono.variable}`}
        >
            <body>
                <AppShell>{children}</AppShell>
            </body>
        </html>
    );
}
