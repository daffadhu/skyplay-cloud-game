'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollController() {
    const pathname = usePathname();
    const lenisRef = useRef<Lenis | undefined>(undefined);
    const progressRef = useRef<HTMLDivElement>(undefined as unknown as HTMLDivElement);

    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            return;
        }

        const lenis = new Lenis({
            duration: 1.15,
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.4,
        });

        lenisRef.current = lenis;

        function handleScroll(): void {
            ScrollTrigger.update();
            if (progressRef.current) {
                const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
                progressRef.current.style.transform = `scaleX(${ratio})`;
            }
        }

        lenis.on('scroll', handleScroll);

        function tick(time: number): void {
            lenis.raf(time * 1000);
        }

        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        return () => {
            lenis.off('scroll', handleScroll);
            gsap.ticker.remove(tick);
            lenis.destroy();
            lenisRef.current = undefined;
        };
    }, []);

    useEffect(() => {
        if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { immediate: true });
        } else {
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
        if (progressRef.current) {
            progressRef.current.style.transform = 'scaleX(0)';
        }
        const refreshId = window.setTimeout(() => {
            ScrollTrigger.refresh();
        }, 120);
        return () => window.clearTimeout(refreshId);
    }, [pathname]);

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-0.5 origin-left"
            style={{ backgroundColor: 'transparent' }}
        >
            <div
                ref={progressRef}
                className="h-full w-full origin-left"
                style={{
                    backgroundColor: 'var(--sp-accent)',
                    transform: 'scaleX(0)',
                    willChange: 'transform',
                }}
            />
        </div>
    );
}
