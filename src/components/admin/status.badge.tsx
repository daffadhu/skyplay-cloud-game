interface StatusBadgeProps {
    status: string;
}

const POSITIVE_STATUSES = new Set(['PAID', 'ACTIVE', 'RESOLVED', 'ADMIN']);
const WARNING_STATUSES = new Set(['PENDING', 'OPEN', 'IN_PROGRESS']);
const NEGATIVE_STATUSES = new Set(['FAILED', 'EXPIRED', 'CANCELED', 'INACTIVE']);

export function StatusBadge({ status }: StatusBadgeProps) {
    const upper = status.toUpperCase();
    let backgroundColor = 'var(--adm-accent-soft)';
    let borderColor = 'var(--adm-border)';
    let color = 'var(--adm-accent)';

    if (POSITIVE_STATUSES.has(upper)) {
        backgroundColor = 'var(--adm-success-bg)';
        borderColor = 'var(--adm-success-border)';
        color = 'var(--adm-success)';
    } else if (WARNING_STATUSES.has(upper)) {
        backgroundColor = 'var(--adm-warning-bg)';
        borderColor = 'var(--adm-warning-border)';
        color = 'var(--adm-warning)';
    } else if (NEGATIVE_STATUSES.has(upper)) {
        backgroundColor = 'var(--adm-danger-bg)';
        borderColor = 'var(--adm-danger-border)';
        color = 'var(--adm-danger)';
    }

    return (
        <span
            className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono-tech text-[11px] font-semibold tracking-tight"
            style={{ backgroundColor, borderColor, color }}
        >
            <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
            />
            <span>{upper}</span>
        </span>
    );
}
