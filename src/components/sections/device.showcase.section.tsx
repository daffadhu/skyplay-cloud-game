'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DEVICE_SHOWCASE, type DeviceShowcaseItem } from '../../data/games.data';

gsap.registerPlugin(ScrollTrigger);

function findDevice(id: string): DeviceShowcaseItem {
    return DEVICE_SHOWCASE.find((item) => item.id === id) ?? DEVICE_SHOWCASE[0];
}

interface ScreenCaptionProps {
    title: string;
}

function ScreenGameBadge({ title }: ScreenCaptionProps) {
    return (
        <span
            className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-xs border px-2.5 py-1 font-mono-tech text-[10px] font-semibold tracking-wide text-slate-100 sm:bottom-3 sm:left-3 sm:text-[11px]"
            style={{
                backgroundColor: 'rgba(5, 8, 17, 0.86)',
                borderColor: 'rgba(248, 250, 252, 0.16)',
            }}
        >
            {title}
        </span>
    );
}

interface DeviceCaptionProps {
    device: string;
    note: string;
}

function DeviceCaption({ device, note }: DeviceCaptionProps) {
    return (
        <figcaption className="mt-3.5 text-center">
            <div
                className="font-mono-tech text-xs font-semibold uppercase tracking-widest transition-colors duration-200 group-hover:text-[var(--sp-accent)]"
                style={{ color: 'var(--sp-text)' }}
            >
                {device}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                {note}
            </p>
        </figcaption>
    );
}

export function DeviceShowcaseSection() {
    const sectionRef = useRef<HTMLElement>(undefined as unknown as HTMLElement);

    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced || !sectionRef.current) {
            return;
        }

        const ctx = gsap.context(() => {
            gsap.from('.gsap-device-item', {
                y: 32,
                opacity: 0,
                duration: 0.7,
                stagger: 0.1,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: sectionRef.current,
                    start: 'top 78%',
                    once: true,
                },
            });
        }, sectionRef);

        return () => ctx.revert();
    }, []);

    const tv = findDevice('tv');
    const laptop = findDevice('laptop');
    const desktop = findDevice('desktop');
    const tablet = findDevice('tablet');
    const smartphone = findDevice('smartphone');

    return (
        <section
            ref={sectionRef}
            className="sp-device-stage mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24"
        >
            <div className="gsap-device-item mx-auto max-w-2xl text-center">
                <p
                    className="font-mono-tech text-xs font-semibold uppercase tracking-widest"
                    style={{ color: 'var(--sp-accent)' }}
                >
                    CROSS-DEVICE ECOSYSTEM
                </p>
                <h2
                    className="mt-2 font-display text-2xl sm:text-4xl"
                    style={{ color: 'var(--sp-text)' }}
                >
                    One universe, every screen
                </h2>
                <p
                    className="mt-3 text-sm leading-relaxed sm:text-base"
                    style={{ color: 'var(--sp-text-muted)' }}
                >
                    Play the same AAA titles on your living-room TV, laptop, desktop, tablet, and smartphone with progress synced to one SkyPlay account.
                </p>
            </div>

            <div className="mx-auto mt-12 flex max-w-[1040px] flex-col gap-12 sm:mt-14 sm:gap-16">
                {/* Tier 1: Smart TV */}
                <figure className="gsap-device-item group mx-auto w-full max-w-[680px] transition-transform duration-300 ease-out hover:-translate-y-1.5">
                    <div className="sp-device-chassis relative rounded-[10px] p-1.5 sm:p-2">
                        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[4px] bg-[#050811]">
                            <img
                                src={tv.gameplayImage}
                                alt={`${tv.gameTitle} gameplay preview on ${tv.device}`}
                                width={1920}
                                height={1080}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                            />
                            <div
                                className="pointer-events-none absolute inset-0"
                                style={{
                                    background: 'linear-gradient(180deg, rgba(5, 8, 17, 0) 62%, rgba(5, 8, 17, 0.56) 100%)',
                                }}
                            />
                            <ScreenGameBadge title={tv.gameTitle} />
                        </div>
                    </div>
                    <div className="mx-auto flex w-[46%] justify-between px-4" aria-hidden="true">
                        <div className="flex flex-col items-center">
                            <div className="sp-device-metal h-2.5 w-1.5 rounded-b-xs" />
                            <div className="sp-device-metal h-[3px] w-7 rounded-full" />
                        </div>
                        <div className="flex flex-col items-center">
                            <div className="sp-device-metal h-2.5 w-1.5 rounded-b-xs" />
                            <div className="sp-device-metal h-[3px] w-7 rounded-full" />
                        </div>
                    </div>
                    <DeviceCaption device={tv.device} note={tv.note} />
                </figure>

                {/* Tier 2: Laptop & Desktop PC */}
                <div className="grid grid-cols-1 items-end gap-12 md:grid-cols-12 md:gap-8 lg:gap-10">
                    <figure className="gsap-device-item group mx-auto w-full max-w-[560px] transition-transform duration-300 ease-out hover:-translate-y-1.5 md:col-span-7 md:max-w-none">
                        <div className="px-2 sm:px-3">
                            <div className="sp-device-chassis relative rounded-t-[14px] p-2 pb-2.5 sm:p-2.5 sm:pb-3">
                                <span
                                    className="mx-auto mb-1.5 block h-1 w-1 rounded-full bg-slate-500/70"
                                    aria-hidden="true"
                                />
                                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-[#050811]">
                                    <img
                                        src={laptop.gameplayImage}
                                        alt={`${laptop.gameTitle} gameplay preview on ${laptop.device}`}
                                        width={1920}
                                        height={1080}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                    />
                                    <div
                                        className="pointer-events-none absolute inset-0"
                                        style={{
                                            background: 'linear-gradient(180deg, rgba(5, 8, 17, 0) 62%, rgba(5, 8, 17, 0.56) 100%)',
                                        }}
                                    />
                                    <ScreenGameBadge title={laptop.gameTitle} />
                                </div>
                            </div>
                        </div>
                        <div
                            className="sp-device-metal relative mx-auto h-3 w-full rounded-b-[10px] border-t border-slate-400/25 sm:h-3.5"
                            aria-hidden="true"
                        >
                            <div className="mx-auto h-1 w-16 rounded-b-full bg-slate-900/70" />
                        </div>
                        <DeviceCaption device={laptop.device} note={laptop.note} />
                    </figure>

                    <figure className="gsap-device-item group mx-auto w-full max-w-[440px] transition-transform duration-300 ease-out hover:-translate-y-1.5 md:col-span-5 md:max-w-none">
                        <div className="sp-device-chassis relative rounded-[10px] p-1.5 pb-2.5 sm:p-2 sm:pb-3">
                            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[4px] bg-[#050811]">
                                <img
                                    src={desktop.gameplayImage}
                                    alt={`${desktop.gameTitle} gameplay preview on ${desktop.device}`}
                                    width={1920}
                                    height={1080}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0) 62%, rgba(5, 8, 17, 0.56) 100%)',
                                    }}
                                />
                                <ScreenGameBadge title={desktop.gameTitle} />
                            </div>
                        </div>
                        <div className="flex flex-col items-center" aria-hidden="true">
                            <div className="sp-device-metal h-7 w-14 border-x border-slate-500/20 sm:h-8 sm:w-16" />
                            <div className="sp-device-metal h-1.5 w-32 rounded-full border-t border-slate-400/25 sm:w-36" />
                        </div>
                        <DeviceCaption device={desktop.device} note={desktop.note} />
                    </figure>
                </div>

                {/* Tier 3: Tablet & Smartphone */}
                <div className="mx-auto grid w-full max-w-[820px] grid-cols-1 items-center gap-12 sm:grid-cols-12 sm:gap-8 lg:gap-12">
                    <figure className="gsap-device-item group mx-auto w-full max-w-[460px] transition-transform duration-300 ease-out hover:-translate-y-1.5 sm:col-span-7 sm:max-w-none">
                        <div className="sp-device-chassis relative rounded-[20px] p-2.5 sm:p-3">
                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[11px] bg-[#050811]">
                                <img
                                    src={tablet.gameplayImage}
                                    alt={`${tablet.gameTitle} gameplay preview on ${tablet.device}`}
                                    width={1920}
                                    height={1080}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0) 62%, rgba(5, 8, 17, 0.56) 100%)',
                                    }}
                                />
                                <ScreenGameBadge title={tablet.gameTitle} />
                            </div>
                        </div>
                        <DeviceCaption device={tablet.device} note={tablet.note} />
                    </figure>

                    <figure className="gsap-device-item group mx-auto w-full max-w-[200px] transition-transform duration-300 ease-out hover:-translate-y-1.5 sm:col-span-5 sm:max-w-[210px]">
                        <div className="sp-device-chassis relative rounded-[30px] p-2">
                            <div className="relative aspect-[9/19] w-full overflow-hidden rounded-[22px] bg-[#050811]">
                                <span
                                    className="pointer-events-none absolute top-2.5 left-1/2 z-10 h-3.5 w-16 -translate-x-1/2 rounded-full bg-[#050811]/90"
                                    aria-hidden="true"
                                />
                                <img
                                    src={smartphone.gameplayImage}
                                    alt={`${smartphone.gameTitle} gameplay preview on ${smartphone.device}`}
                                    width={1920}
                                    height={1080}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.14) 0%, rgba(5, 8, 17, 0) 24%, rgba(5, 8, 17, 0) 66%, rgba(5, 8, 17, 0.62) 100%)',
                                    }}
                                />
                                <ScreenGameBadge title={smartphone.gameTitle} />
                                <span
                                    className="pointer-events-none absolute bottom-1.5 left-1/2 z-10 h-[3px] w-14 -translate-x-1/2 rounded-full bg-white/40"
                                    aria-hidden="true"
                                />
                            </div>
                        </div>
                        <DeviceCaption device={smartphone.device} note={smartphone.note} />
                    </figure>
                </div>
            </div>
        </section>
    );
}
