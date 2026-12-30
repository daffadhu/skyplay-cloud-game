'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CreditCard, Desktop, DeviceMobile, GameController, Laptop, Television, UserPlus } from '@phosphor-icons/react';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
    {
        code: '01',
        title: 'Create a SkyPlay account',
        description: 'Sign up with an active email to save your favorite games and session history.',
        icon: UserPlus,
    },
    {
        code: '02',
        title: 'Pick an access plan',
        description: 'Match your play schedule with flexible Daily, Weekly, or Monthly passes.',
        icon: CreditCard,
    },
    {
        code: '03',
        title: 'Choose a game and play',
        description: 'Open any title from the catalog, pick your target device, and stream with zero installs.',
        icon: GameController,
    },
];

const SUPPORTED_DEVICES = [
    { label: 'Desktop PC', icon: Desktop },
    { label: 'Laptop', icon: Laptop },
    { label: 'Smartphone', icon: DeviceMobile },
    { label: 'Smart TV', icon: Television },
];

export function HowItWorksSection() {
    const containerRef = useRef<HTMLElement>(undefined as unknown as HTMLElement);

    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced || !containerRef.current) {
            return;
        }

        const ctx = gsap.context(() => {
            gsap.from('.gsap-step-card', {
                y: 32,
                opacity: 0,
                duration: 0.6,
                stagger: 0.14,
                ease: 'power2.out',
                scrollTrigger: {
                    trigger: containerRef.current,
                    start: 'top 80%',
                    once: true,
                },
            });

            gsap.from('.gsap-progress-beam', {
                scaleX: 0,
                transformOrigin: 'left center',
                duration: 0.85,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: containerRef.current,
                    start: 'top 76%',
                    once: true,
                },
            });
        }, containerRef);

        return () => ctx.revert();
    }, []);

    return (
        <section ref={containerRef} className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                <div className="lg:col-span-5">
                    <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                        ACCESS FLOW
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                        How SkyPlay works
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                        Built so you can go from sign-up to playing in minutes without downloading a single local
                        installer.
                    </p>

                    <div className="mt-8 border-t pt-6" style={{ borderColor: 'var(--sp-border)' }}>
                        <h3 className="font-mono-tech text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--sp-text)' }}>
                            Supported devices
                        </h3>
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            {SUPPORTED_DEVICES.map((device) => {
                                const IconComp = device.icon;
                                return (
                                    <div
                                        key={device.label}
                                        className="sp-surface chamfer-sm flex items-center gap-3 px-3.5 py-3"
                                    >
                                        <IconComp size={20} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                        <span className="text-sm font-semibold" style={{ color: 'var(--sp-text)' }}>
                                            {device.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="mt-3 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                            Final device compatibility depends on the streaming backend launch.
                        </p>
                    </div>
                </div>

                <div className="lg:col-span-7">
                    <div
                        className="gsap-progress-beam mb-6 h-0.5 w-full"
                        style={{ backgroundColor: 'var(--sp-accent)' }}
                        aria-hidden="true"
                    />
                    <ol className="flex flex-col gap-4">
                        {STEPS.map((step) => {
                            const IconComp = step.icon;
                            return (
                                <li
                                    key={step.code}
                                    className="gsap-step-card sp-surface chamfer-md flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6"
                                >
                                    <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                                        <span
                                            className="chamfer-sm flex h-11 w-11 items-center justify-center"
                                            style={{
                                                backgroundColor: 'var(--sp-accent-surface)',
                                                color: 'var(--sp-accent)',
                                            }}
                                        >
                                            <IconComp size={22} weight="bold" aria-hidden="true" />
                                        </span>
                                        <span className="font-mono-tech text-xs font-bold" style={{ color: 'var(--sp-accent)' }}>
                                            STEP {step.code}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-display text-lg" style={{ color: 'var(--sp-text)' }}>
                                            {step.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                            {step.description}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                    <div className="mt-6">
                        <Link
                            href="/pricing"
                            className="sp-btn-primary chamfer-sm inline-flex min-h-12 items-center px-6 text-xs"
                        >
                            Compare Pricing Plans
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
