'use client';

interface AuthSocialButtonsProps {
    disabled: boolean;
    socialLoading?: 'google' | 'facebook';
    onSocialSignIn: (provider: 'google' | 'facebook') => Promise<void>;
}

function GoogleMark() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.86z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.25a12 12 0 0 0 0 10.74l4-3.1z"
            />
            <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.88 8.86 4.76 12 4.76z"
            />
        </svg>
    );
}

function FacebookMark() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#1877F2"
                d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07z"
            />
        </svg>
    );
}

export function AuthSocialButtons({
    disabled,
    socialLoading,
    onSocialSignIn,
}: AuthSocialButtonsProps) {
    return (
        <>
            <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--sp-border)' }} />
                <span
                    className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: 'var(--sp-text-muted)' }}
                >
                    or continue with
                </span>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--sp-border)' }} />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void onSocialSignIn('google')}
                    className="sp-auth-social-btn chamfer-sm flex min-h-11 items-center justify-center gap-2.5 px-3 text-xs font-semibold disabled:opacity-60"
                >
                    <GoogleMark />
                    <span>{socialLoading === 'google' ? 'Redirecting...' : 'Google'}</span>
                </button>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void onSocialSignIn('facebook')}
                    className="sp-auth-social-btn chamfer-sm flex min-h-11 items-center justify-center gap-2.5 px-3 text-xs font-semibold disabled:opacity-60"
                >
                    <FacebookMark />
                    <span>{socialLoading === 'facebook' ? 'Redirecting...' : 'Facebook'}</span>
                </button>
            </div>
        </>
    );
}
