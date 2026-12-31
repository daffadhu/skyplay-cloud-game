import { ErrorStateView } from '@/components/ui/error.state';

export default function Unauthorized() {
    return (
        <ErrorStateView
            code="401"
            label="SIGN IN REQUIRED"
            title="Authentication needed"
            description="Sign in to your SkyPlay Cloud account to access this page and sync your cloud gaming profile."
            icon="lock"
            tone="accent"
            primaryAction={{
                kind: 'link',
                label: 'Sign In',
                href: '/login',
                icon: 'signin',
            }}
            secondaryAction={{
                kind: 'link',
                label: 'Back to Home',
                href: '/',
                icon: 'home',
            }}
        />
    );
}
