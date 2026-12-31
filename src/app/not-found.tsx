import Link from 'next/link';
import { ErrorStateView } from '@/components/ui/error.state';

export default function NotFound() {
    return (
        <ErrorStateView
            code="404"
            label="PAGE NOT FOUND"
            title="Unknown coordinates"
            description="The page you requested does not exist or may have moved to another address on SkyPlay Cloud."
            icon="compass"
            tone="accent"
            primaryAction={{
                kind: 'link',
                label: 'Back to Home',
                href: '/',
                icon: 'home',
            }}
            secondaryAction={{
                kind: 'link',
                label: 'Browse Games',
                href: '/games',
                icon: 'games',
            }}
            footerNote={
                <p>
                    Looking for help with a broken link? Visit{' '}
                    <Link
                        href="/support"
                        className="font-semibold underline underline-offset-4"
                        style={{ color: 'var(--sp-accent-soft)' }}
                    >
                        Support
                    </Link>
                    .
                </p>
            }
        />
    );
}
