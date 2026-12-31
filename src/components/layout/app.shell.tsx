'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '../../context/theme.context';
import { AccountProvider } from '../../context/account.context';
import { SoundProvider } from '../../context/sound.context';
import { SmoothScrollController } from '../motion/smooth.scroll';
import { AmbientBackdrop } from '../ui/ambient.backdrop';
import { Navbar } from './navbar';
import { Footer } from './footer';

interface AppShellProps {
    children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
    const pathname = usePathname();
    const isAdminRoute = pathname?.startsWith('/admin') ?? false;

    if (isAdminRoute) {
        return (
            <MotionConfig reducedMotion="user">
                <ThemeProvider>
                    <AccountProvider>{children}</AccountProvider>
                </ThemeProvider>
            </MotionConfig>
        );
    }

    return (
        <MotionConfig reducedMotion={process.env.NODE_ENV === 'production' ? 'user' : 'never'}>
            <ThemeProvider>
                <SoundProvider>
                    <AccountProvider>
                        <SmoothScrollController />
                        <AmbientBackdrop />
                        <div className="relative z-0 flex min-h-[100dvh] flex-col">
                            <Navbar />
                            <main className="flex-1">{children}</main>
                            <Footer />
                        </div>
                    </AccountProvider>
                </SoundProvider>
            </ThemeProvider>
        </MotionConfig>
    );
}
