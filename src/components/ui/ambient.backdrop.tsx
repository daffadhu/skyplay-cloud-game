'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/theme.context';

interface Particle {
    x: number;
    y: number;
    radius: number;
    speedY: number;
    driftX: number;
    alpha: number;
}

const PARTICLE_COUNT = 38;

export function AmbientBackdrop() {
    const canvasRef = useRef<HTMLCanvasElement | undefined>(undefined);
    const { theme } = useTheme();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            return;
        }

        const context = canvas.getContext('2d');
        if (!context) {
            return;
        }

        let width = window.innerWidth;
        let height = window.innerHeight;
        let rafId = 0;

        function resize(): void {
            if (!canvas) {
                return;
            }
            width = window.innerWidth;
            height = window.innerHeight;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context?.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        resize();

        const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 1.6 + 0.6,
            speedY: Math.random() * 0.35 + 0.14,
            driftX: (Math.random() - 0.5) * 0.22,
            alpha: Math.random() * 0.45 + 0.12,
        }));

        const fillRgb = theme === 'dark' ? '125, 211, 252' : '3, 105, 161';

        function draw(): void {
            if (!context) {
                return;
            }
            context.clearRect(0, 0, width, height);

            for (const item of particles) {
                item.y += item.speedY;
                item.x += item.driftX;

                if (item.y > height + 8) {
                    item.y = -8;
                    item.x = Math.random() * width;
                }
                if (item.x < -8) {
                    item.x = width + 8;
                } else if (item.x > width + 8) {
                    item.x = -8;
                }

                context.beginPath();
                context.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
                context.fillStyle = `rgba(${fillRgb}, ${item.alpha})`;
                context.fill();
            }

            rafId = window.requestAnimationFrame(draw);
        }

        rafId = window.requestAnimationFrame(draw);
        window.addEventListener('resize', resize, { passive: true });

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
        };
    }, [theme]);

    return (
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="none"
                className="h-full w-full"
                style={{ opacity: theme === 'dark' ? 0.14 : 0.1 }}
            >
                <defs>
                    <linearGradient id="sp-orbit-line" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--sp-accent)" stopOpacity="0" />
                        <stop offset="50%" stopColor="var(--sp-accent)" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="var(--sp-accent-soft)" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path
                    d="M1180 -80 C920 180 1320 360 1120 560 S880 780 1040 980"
                    fill="none"
                    stroke="url(#sp-orbit-line)"
                    strokeWidth="1.5"
                />
                <path
                    d="M1320 -60 C1060 220 1040 440 1240 600 S1200 820 960 980"
                    fill="none"
                    stroke="url(#sp-orbit-line)"
                    strokeWidth="1"
                />
                <path
                    d="M180 -60 C340 240 110 420 260 620 S440 800 300 980"
                    fill="none"
                    stroke="url(#sp-orbit-line)"
                    strokeWidth="1"
                />
            </svg>

            <canvas
                ref={(node) => {
                    canvasRef.current = node ?? undefined;
                }}
                className="absolute inset-0 h-full w-full"
            />
        </div>
    );
}
