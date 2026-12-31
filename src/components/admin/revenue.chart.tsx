'use client';

import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { formatIdr } from '@/lib/admin-format';
import { useHydratedReducedMotion } from '@/components/admin/admin.primitives';

export interface RevenuePoint {
    dateKey: string;
    label: string;
    amountIdr: number;
    count: number;
}

interface RevenueChartProps {
    series: readonly RevenuePoint[];
    total7dIdr: number;
    totalAllTimeIdr: number;
    loading: boolean;
}

function formatCompactIdr(amount: number): string {
    if (amount === 0) {
        return 'Rp 0';
    }
    if (amount >= 1_000_000) {
        const value = amount / 1_000_000;
        return `Rp ${Number.isInteger(value) ? value : value.toFixed(1)}jt`;
    }
    if (amount >= 1_000) {
        return `Rp ${Math.round(amount / 1_000)}rb`;
    }
    return `Rp ${amount}`;
}

function buildSmoothPath(points: ReadonlyArray<{ x: number; y: number }>): string {
    if (points.length === 0) {
        return '';
    }
    if (points.length === 1) {
        return `M ${points[0].x} ${points[0].y}`;
    }

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i += 1) {
        const current = points[i];
        const next = points[i + 1];
        const midX = (current.x + next.x) / 2;
        path += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
    }
    return path;
}

export function RevenueChart({
    series,
    total7dIdr,
    totalAllTimeIdr,
    loading,
}: RevenueChartProps) {
    const prefersReducedMotion = useHydratedReducedMotion();
    const gradientId = useId();
    const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

    const width = 640;
    const height = 240;
    const padTop = 20;
    const padRight = 22;
    const padBottom = 34;
    const padLeft = 64;
    const chartWidth = width - padLeft - padRight;
    const chartHeight = height - padTop - padBottom;

    const rawMax = Math.max(0, ...series.map((item) => item.amountIdr));
    const yMax = rawMax === 0 ? 100_000 : Math.ceil((rawMax * 1.15) / 10_000) * 10_000;
    const yTicks = [0, 0.33, 0.66, 1].map((ratio) => Math.round(yMax * ratio));

    const plotted = series.map((item, index) => {
        const step = series.length > 1 ? chartWidth / (series.length - 1) : 0;
        const x = series.length > 1 ? padLeft + step * index : padLeft + chartWidth / 2;
        const ratio = yMax > 0 ? item.amountIdr / yMax : 0;
        const y = padTop + chartHeight - ratio * chartHeight;
        return { ...item, x, y };
    });

    const linePath = buildSmoothPath(plotted);
    const areaPath =
        plotted.length > 0
            ? `${linePath} L ${plotted[plotted.length - 1].x} ${padTop + chartHeight} L ${plotted[0].x} ${padTop + chartHeight} Z`
            : '';

    const peakDay =
        series.length > 0
            ? series.reduce((best, item) => (item.amountIdr > best.amountIdr ? item : best), series[0])
            : undefined;
    const avgDaily = series.length > 0 ? Math.round(total7dIdr / series.length) : 0;
    const activePoint = activeIndex !== undefined ? plotted[activeIndex] : undefined;

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold tracking-tight">Tren Omzet PAID 7 Hari Terakhir</h2>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                        Total 7 hari:{' '}
                        <span className="font-mono-tech font-semibold" style={{ color: 'var(--adm-text)' }}>
                            {formatIdr(total7dIdr)}
                        </span>
                        {' · '}
                        All-time: <span className="font-mono-tech">{formatIdr(totalAllTimeIdr)}</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div
                        className="rounded-lg border px-2.5 py-1 text-[11px]"
                        style={{
                            backgroundColor: 'var(--adm-bg-panel)',
                            borderColor: 'var(--adm-border)',
                        }}
                    >
                        <span style={{ color: 'var(--adm-muted)' }}>Rata-rata: </span>
                        <span className="font-mono-tech font-semibold">{formatCompactIdr(avgDaily)}/hari</span>
                    </div>
                    {peakDay && (
                        <div
                            className="rounded-lg border px-2.5 py-1 text-[11px]"
                            style={{
                                backgroundColor: 'var(--adm-bg-panel)',
                                borderColor: 'var(--adm-border)',
                            }}
                        >
                            <span style={{ color: 'var(--adm-muted)' }}>Puncak ({peakDay.label}): </span>
                            <span className="font-mono-tech font-semibold" style={{ color: 'var(--adm-accent)' }}>
                                {formatCompactIdr(peakDay.amountIdr)}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {loading && series.length === 0 ? (
                <div className="adm-skeleton h-[230px] w-full rounded-lg" />
            ) : (
                <div className="relative">
                    {activePoint && (
                        <div
                            className="pointer-events-none absolute top-2 z-20 -translate-x-1/2 rounded-lg border px-3 py-2 text-xs shadow-lg"
                            style={{
                                left: `${Math.min(84, Math.max(16, (activePoint.x / width) * 100))}%`,
                                backgroundColor: 'var(--adm-bg-elevated)',
                                borderColor: 'var(--adm-border-strong)',
                            }}
                        >
                            <p className="font-mono-tech text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                {activePoint.dateKey}
                            </p>
                            <p className="mt-0.5 font-mono-tech text-xs font-bold" style={{ color: 'var(--adm-accent)' }}>
                                {formatIdr(activePoint.amountIdr)}
                            </p>
                            <p className="font-mono-tech text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                {activePoint.count} transaksi PAID
                            </p>
                        </div>
                    )}

                    <svg
                        viewBox={`0 0 ${width} ${height}`}
                        role="img"
                        aria-label="Grafik tren omzet PAID 7 hari terakhir"
                        className="h-[230px] w-full overflow-visible"
                        onMouseLeave={() => setActiveIndex(undefined)}
                    >
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.32" />
                                <stop offset="100%" stopColor="var(--adm-accent)" stopOpacity="0.01" />
                            </linearGradient>
                        </defs>

                        {yTicks.map((tick) => {
                            const ratio = yMax > 0 ? tick / yMax : 0;
                            const y = padTop + chartHeight - ratio * chartHeight;
                            return (
                                <g key={tick}>
                                    <line
                                        x1={padLeft}
                                        x2={width - padRight}
                                        y1={y}
                                        y2={y}
                                        stroke="var(--adm-border)"
                                        strokeDasharray={tick === 0 ? undefined : '4 4'}
                                        strokeWidth={1}
                                    />
                                    <text
                                        x={padLeft - 10}
                                        y={y + 4}
                                        textAnchor="end"
                                        fill="var(--adm-muted)"
                                        fontSize={10}
                                        fontFamily="var(--font-jetbrains-mono), monospace"
                                    >
                                        {formatCompactIdr(tick)}
                                    </text>
                                </g>
                            );
                        })}

                        {areaPath && (
                            <motion.path
                                d={areaPath}
                                fill={`url(#${gradientId})`}
                                initial={prefersReducedMotion ? false : { opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                            />
                        )}

                        {linePath && (
                            <motion.path
                                d={linePath}
                                fill="none"
                                stroke="var(--adm-accent)"
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={prefersReducedMotion ? false : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                            />
                        )}

                        {activePoint && (
                            <line
                                x1={activePoint.x}
                                x2={activePoint.x}
                                y1={padTop}
                                y2={padTop + chartHeight}
                                stroke="var(--adm-border-strong)"
                                strokeDasharray="3 3"
                                strokeWidth={1.2}
                            />
                        )}

                        {plotted.map((point, index) => {
                            const isSelected = activeIndex === index;
                            const hitWidth = plotted.length > 1 ? chartWidth / (plotted.length - 1) : chartWidth;
                            return (
                                <g key={point.dateKey}>
                                    <rect
                                        x={point.x - hitWidth / 2}
                                        y={padTop}
                                        width={hitWidth}
                                        height={chartHeight + padBottom}
                                        fill="transparent"
                                        style={{ cursor: 'pointer' }}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => setActiveIndex(index)}
                                    />
                                    {isSelected && (
                                        <circle
                                            cx={point.x}
                                            cy={point.y}
                                            r={9}
                                            fill="var(--adm-accent-soft)"
                                        />
                                    )}
                                    <circle
                                        cx={point.x}
                                        cy={point.y}
                                        r={isSelected ? 5 : 3.5}
                                        fill="var(--adm-bg-elevated)"
                                        stroke="var(--adm-accent)"
                                        strokeWidth={isSelected ? 2.5 : 2}
                                    />
                                    <text
                                        x={point.x}
                                        y={height - 10}
                                        textAnchor="middle"
                                        fill={isSelected ? 'var(--adm-accent)' : 'var(--adm-muted)'}
                                        fontWeight={isSelected ? 700 : 400}
                                        fontSize={11}
                                        fontFamily="var(--font-jetbrains-mono), monospace"
                                    >
                                        {point.label}
                                    </text>
                                </g>
                            );
                        })}
                    </svg>
                </div>
            )}
        </div>
    );
}
