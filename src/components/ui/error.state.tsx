import type { ReactNode } from 'react';
import Link from 'next/link';
import {
    ArrowClockwise,
    Compass,
    GameController,
    House,
    LockKey,
    ShieldWarning,
    SignIn,
    WarningOctagon,
} from '@phosphor-icons/react/ssr';

export type ErrorIconName = 'compass' | 'warning' | 'lock' | 'shield';
export type ErrorTone = 'accent' | 'danger';
export type ActionIconName = 'home' | 'games' | 'retry' | 'signin';

export interface ErrorLinkAction {
    kind: 'link';
    label: string;
    href: string;
    icon?: ActionIconName;
    hardNavigation?: boolean;
}

export interface ErrorButtonAction {
    kind: 'button';
    label: string;
    onClick: () => void;
    icon?: ActionIconName;
}

export type ErrorAction = ErrorLinkAction | ErrorButtonAction;

export interface ErrorStateViewProps {
    code: string;
    label: string;
    title: string;
    description: string;
    icon: ErrorIconName;
    tone?: ErrorTone;
    digest?: string;
    primaryAction: ErrorAction;
    secondaryAction?: ErrorLinkAction;
    footerNote?: ReactNode;
}

function renderStatusIcon(icon: ErrorIconName, color: string): ReactNode {
    const props = { size: 24, weight: 'duotone' as const, color, 'aria-hidden': true as const };

    if (icon === 'warning') {
        return <WarningOctagon {...props} />;
    }
    if (icon === 'lock') {
        return <LockKey {...props} />;
    }
    if (icon === 'shield') {
        return <ShieldWarning {...props} />;
    }
    return <Compass {...props} />;
}

function renderActionIcon(icon: ActionIconName | undefined): ReactNode {
    if (!icon) {
        return undefined;
    }

    const props = { size: 16, weight: 'bold' as const, 'aria-hidden': true as const };

    if (icon === 'retry') {
        return <ArrowClockwise {...props} />;
    }
    if (icon === 'games') {
        return <GameController {...props} />;
    }
    if (icon === 'signin') {
        return <SignIn {...props} />;
    }
    return <House {...props} />;
}

function ActionControl({ action, variant }: { action: ErrorAction; variant: 'primary' | 'outline' }) {
    const baseClass = variant === 'primary'
        ? 'sp-btn-primary chamfer-sm inline-flex min-h-12 items-center justify-center gap-2 px-6 text-xs'
        : 'sp-btn-outline chamfer-sm inline-flex min-h-12 items-center justify-center gap-2 px-5 text-xs';

    if (action.kind === 'button') {
        return (
            <button type="button" onClick={action.onClick} className={baseClass}>
                {renderActionIcon(action.icon)}
                <span>{action.label}</span>
            </button>
        );
    }

    if (action.hardNavigation) {
        return (
            <a href={action.href} className={baseClass}>
                {renderActionIcon(action.icon)}
                <span>{action.label}</span>
            </a>
        );
    }

    return (
        <Link href={action.href} className={baseClass}>
            {renderActionIcon(action.icon)}
            <span>{action.label}</span>
        </Link>
    );
}

export function ErrorStateView({
    code,
    label,
    title,
    description,
    icon,
    tone = 'accent',
    digest,
    primaryAction,
    secondaryAction,
    footerNote,
}: ErrorStateViewProps) {
    const toneColor = tone === 'danger' ? 'var(--sp-danger)' : 'var(--sp-accent)';
    const topBarStyle = { backgroundColor: toneColor };

    return (
        <section
            aria-labelledby="error-state-title"
            className="mx-auto flex min-h-[calc(100dvh-13rem)] w-full max-w-2xl items-center justify-center px-4 py-14 sm:px-6 sm:py-20"
        >
            <div className="sp-surface chamfer-lg relative w-full overflow-hidden">
                <div className="h-0.5 w-full" style={topBarStyle} aria-hidden="true" />

                <div className="p-6 sm:p-10">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex shrink-0 items-center justify-center">
                            {renderStatusIcon(icon, toneColor)}
                        </span>
                        <p
                            className="font-mono-tech text-xs font-semibold uppercase tracking-widest"
                            style={{ color: toneColor }}
                        >
                            {code} / {label}
                        </p>
                    </div>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-5">
                        <span
                            className="font-display text-5xl leading-none tracking-tight sm:text-6xl"
                            style={{ color: toneColor }}
                            aria-hidden="true"
                        >
                            {code}
                        </span>
                        <h1
                            id="error-state-title"
                            className="font-display text-2xl leading-tight sm:text-3xl"
                            style={{ color: 'var(--sp-text)' }}
                        >
                            {title}
                        </h1>
                    </div>

                    <p
                        className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
                        style={{ color: 'var(--sp-text-muted)' }}
                    >
                        {description}
                    </p>

                    {digest ? (
                        <div className="sp-auth-msg is-error mt-5 px-4 py-3">
                            <p className="font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                                Reference ID:{' '}
                                <span className="font-semibold" style={{ color: 'var(--sp-text)' }}>
                                    {digest}
                                </span>
                            </p>
                        </div>
                    ) : undefined}

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <ActionControl action={primaryAction} variant="primary" />
                        {secondaryAction ? (
                            <ActionControl action={secondaryAction} variant="outline" />
                        ) : undefined}
                    </div>

                    {footerNote ? (
                        <div
                            className="mt-7 border-t pt-4 text-xs"
                            style={{
                                borderColor: 'var(--sp-border)',
                                color: 'var(--sp-text-muted)',
                            }}
                        >
                            {footerNote}
                        </div>
                    ) : undefined}
                </div>
            </div>
        </section>
    );
}
