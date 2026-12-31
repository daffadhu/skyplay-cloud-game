import Link from 'next/link';
import { ErrorStateView } from '@/components/ui/error.state';

export default function Forbidden() {
    return (
        <ErrorStateView
            code="403"
            label="ACCESS DENIED"
            title="Permission required"
            description="Your current account does not have permission to open this resource on SkyPlay Cloud."
            icon="shield"
            tone="danger"
            primaryAction={{
                kind: 'link',
                label: 'Back to Home',
                href: '/',
                icon: 'home',
            }}
            secondaryAction={{
                kind: 'link',
                label: 'Open Dashboard',
                href: '/dashboard',
            }}
            footerNote={
                <p>
                    Believe this is a mistake? Contact{' '}
                    <Link
                        href="/support"
                        className="font-semibold underline underline-offset-4"
                        style={{ color: 'var(--sp-accent-soft)' }}
                    >
                        SkyPlay Support
                    </Link>
                    .
                </p>
            }
        />
    );
}
