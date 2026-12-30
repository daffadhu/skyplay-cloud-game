'use client';

import Link from 'next/link';
import { Cloud, Cpu, Devices, ShieldCheck } from '@phosphor-icons/react';

const PILLARS = [
    {
        title: 'Cloud Server Compute',
        description: 'Graphics rendering runs on remote servers, so your local device only needs to display the interactive video stream.',
        icon: Cpu,
    },
    {
        title: 'Zero Local Installs',
        description: 'No need to clear tens or hundreds of gigabytes of storage every time you want to jump into a new title.',
        icon: Cloud,
    },
    {
        title: 'One Profile Across Screens',
        description: 'Your favorites, recently viewed history, and plan choices stay synced under one account for desktop, laptop, mobile, and Smart TV.',
        icon: Devices,
    },
    {
        title: 'Transparent Development Stage',
        description: 'This build is the SkyPlay Cloud frontend preview. Real-time streaming infrastructure and official billing will connect in the next release.',
        icon: ShieldCheck,
    },
];

export function AboutPage() {
    return (
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
            <div className="max-w-3xl">
                <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                    ABOUT SKYPLAY CLOUD
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-5xl" style={{ color: 'var(--sp-text)' }}>
                    Unlocking PC gaming beyond hardware limits
                </h1>
                <p className="mt-5 text-base leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                    SkyPlay Cloud was built with a straightforward goal: let players enjoy a modern PC game library
                    on the screens they already own, without buying a high-end graphics card or waiting hours for
                    downloads.
                </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
                {PILLARS.map((item) => {
                    const IconComp = item.icon;
                    return (
                        <article key={item.title} className="sp-surface chamfer-md p-6 sm:p-8">
                            <span
                                className="chamfer-sm flex h-12 w-12 items-center justify-center"
                                style={{ backgroundColor: 'var(--sp-accent-surface)', color: 'var(--sp-accent)' }}
                            >
                                <IconComp size={24} weight="bold" aria-hidden="true" />
                            </span>
                            <h2 className="mt-5 font-display text-xl" style={{ color: 'var(--sp-text)' }}>
                                {item.title}
                            </h2>
                            <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                {item.description}
                            </p>
                        </article>
                    );
                })}
            </div>

            <div className="mt-12 flex flex-wrap gap-3">
                <Link href="/games" className="sp-btn-primary chamfer-sm inline-flex min-h-12 items-center px-6 text-xs">
                    Explore Game Catalog
                </Link>
                <Link href="/support" className="sp-btn-outline chamfer-sm inline-flex min-h-12 items-center px-6 text-xs">
                    Contact Help Center
                </Link>
            </div>
        </div>
    );
}
