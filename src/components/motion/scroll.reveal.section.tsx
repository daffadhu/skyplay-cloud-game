'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ScrollRevealSectionProps {
    children: ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

export function ScrollRevealSection({ children, className = '', style }: ScrollRevealSectionProps) {
    const ref = useRef<HTMLElement>(undefined as unknown as HTMLElement);

    useEffect(() => {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced || !ref.current) {
            return;
        }

        const isTouch = window.matchMedia('(pointer: coarse)').matches;

        const ctx = gsap.context(() => {
            const revealItems = ref.current.querySelectorAll('.gsap-reveal');
            if (revealItems.length > 0) {
                gsap.from(revealItems, {
                    y: 34,
                    opacity: 0,
                    duration: 0.72,
                    stagger: 0.08,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: ref.current,
                        start: 'top 84%',
                        once: true,
                    },
                });
            }

            if (!isTouch) {
                const parallaxNodes = ref.current.querySelectorAll('.gsap-parallax-media');
                parallaxNodes.forEach((node) => {
                    gsap.fromTo(
                        node,
                        { yPercent: -6, scale: 1.07 },
                        {
                            yPercent: 6,
                            scale: 1.07,
                            ease: 'none',
                            scrollTrigger: {
                                trigger: node.parentElement ?? ref.current,
                                start: 'top bottom',
                                end: 'bottom top',
                                scrub: 1.1,
                            },
                        },
                    );
                });
            }
        }, ref);

        return () => ctx.revert();
    }, []);

    return (
        <section ref={ref} className={className} style={style}>
            {children}
        </section>
    );
}
