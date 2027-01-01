'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useAccount } from '@/context/account.context';
import { GAMES_CATALOG, type GameItem } from '@/data/games.data';

export type AuthMode = 'login' | 'register' | 'forgot';

export interface AuthFeedback {
    tone: 'error' | 'info';
    text: string;
}

export const AUTH_BACKDROP_SLIDES: GameItem[] = GAMES_CATALOG.filter((game) =>
    game.sections.includes('hero'),
).slice(0, 6);

export const AUTH_MODE_COPY: Record<
    AuthMode,
    { sideTitle: string; cardTitle: string; subtitle: string; submitLabel: string }
> = {
    login: {
        sideTitle: 'Welcome back, player',
        cardTitle: 'Sign in',
        subtitle: 'Access your saved library, favorites, and active cloud plan.',
        submitLabel: 'Continue',
    },
    register: {
        sideTitle: 'Create your player account',
        cardTitle: 'Create account',
        subtitle: 'Set up your SkyPlay profile to save favorites and pick a plan.',
        submitLabel: 'Create account',
    },
    forgot: {
        sideTitle: 'Recover your access',
        cardTitle: 'Reset password',
        subtitle: 'Enter your account email and we will send a password reset link to your inbox.',
        submitLabel: 'Send reset link',
    },
};

const RESET_PASSWORD_COPY = {
    sideTitle: 'Set a new password',
    cardTitle: 'Create new password',
    subtitle: 'Enter a new password for your SkyPlay Cloud account.',
    submitLabel: 'Update password',
};

function resolveSafeRedirectPath(rawRedirect: string | null): string | undefined {
    if (!rawRedirect) {
        return undefined;
    }
    const trimmed = rawRedirect.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
        return undefined;
    }
    try {
        const parsed = new URL(trimmed, window.location.origin);
        if (parsed.origin !== window.location.origin) {
            return undefined;
        }
        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        return undefined;
    }
}

export function useAuthController(mode: AuthMode) {
    const router = useRouter();
    const { refreshProfile } = useAccount();

    const [callbackUrl, setCallbackUrl] = useState('/dashboard');
    const [resetToken, setResetToken] = useState<string | undefined>(undefined);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | undefined>(undefined);
    const [feedback, setFeedback] = useState<AuthFeedback | undefined>(undefined);

    const isResetPassword = Boolean(resetToken) && (mode === 'forgot' || mode === 'login');
    const isRegister = mode === 'register';
    const isForgot = mode === 'forgot' && !isResetPassword;

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const safeRedirect = resolveSafeRedirectPath(params.get('redirect'));
        if (safeRedirect) {
            setCallbackUrl(safeRedirect);
        }

        const tokenParam = params.get('token')?.trim();
        if (tokenParam && (mode === 'forgot' || mode === 'login')) {
            setResetToken(tokenParam);
        }

        const errorParam = params.get('error')?.trim();
        if (errorParam === 'INVALID_TOKEN') {
            setFeedback({
                tone: 'error',
                text: 'Tautan reset password tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.',
            });
        }
    }, [mode]);

    useEffect(() => {
        if (AUTH_BACKDROP_SLIDES.length <= 1) {
            return;
        }
        const timerId = window.setInterval(() => {
            setActiveSlideIndex((prev) => (prev + 1) % AUTH_BACKDROP_SLIDES.length);
        }, 6200);
        return () => window.clearInterval(timerId);
    }, []);

    async function handleSocialSignIn(provider: 'google' | 'facebook'): Promise<void> {
        setFeedback(undefined);
        setSocialLoading(provider);
        try {
            const result = await authClient.signIn.social({ provider, callbackURL: callbackUrl });
            if (result?.error) {
                setFeedback({
                    tone: 'error',
                    text:
                        result.error.message ||
                        `Gagal login dengan ${provider === 'google' ? 'Google' : 'Facebook'}.`,
                });
            }
        } catch {
            setFeedback({
                tone: 'error',
                text: `Gagal menghubungkan ke ${provider === 'google' ? 'Google' : 'Facebook'} OAuth. Silakan coba lagi nanti.`,
            });
        } finally {
            setSocialLoading(undefined);
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setFeedback(undefined);

        if (isResetPassword && resetToken) {
            if (password.length < 6) {
                setFeedback({ tone: 'error', text: 'Password baru minimal 6 karakter.' });
                return;
            }
            if (password !== confirmPassword) {
                setFeedback({ tone: 'error', text: 'Konfirmasi password tidak cocok.' });
                return;
            }
            setSubmitting(true);
            try {
                const result = await authClient.resetPassword({
                    newPassword: password,
                    token: resetToken,
                });
                if (result?.error) {
                    setFeedback({
                        tone: 'error',
                        text: result.error.message || 'Gagal mengatur ulang password. Tautan mungkin sudah kedaluwarsa.',
                    });
                    return;
                }
                setResetToken(undefined);
                setPassword('');
                setConfirmPassword('');
                setFeedback({
                    tone: 'info',
                    text: 'Password berhasil diperbarui. Silakan login dengan password baru kamu.',
                });
                router.replace('/login');
            } catch {
                setFeedback({
                    tone: 'error',
                    text: 'Tidak dapat menghubungi server autentikasi. Coba lagi.',
                });
            } finally {
                setSubmitting(false);
            }
            return;
        }

        if (isForgot) {
            if (!email.includes('@')) {
                setFeedback({ tone: 'error', text: 'Enter a valid email address to reset your password.' });
                return;
            }
            setSubmitting(true);
            try {
                const result = await authClient.requestPasswordReset({
                    email: email.trim(),
                    redirectTo: `${window.location.origin}/forgot`,
                });
                if (result?.error) {
                    setFeedback({
                        tone: 'error',
                        text: result.error.message || 'Gagal mengirim tautan reset password.',
                    });
                    return;
                }
                setFeedback({
                    tone: 'info',
                    text: `Jika email ${email.trim()} terdaftar, tautan reset password telah dikirim ke inbox kamu.`,
                });
            } catch {
                setFeedback({
                    tone: 'error',
                    text: 'Tidak dapat menghubungi server autentikasi. Coba lagi.',
                });
            } finally {
                setSubmitting(false);
            }
            return;
        }

        if (isRegister && name.trim().length < 2) {
            setFeedback({ tone: 'error', text: 'Display name must be at least 2 characters.' });
            return;
        }
        if (!email.includes('@')) {
            setFeedback({ tone: 'error', text: 'Please enter a valid email address.' });
            return;
        }
        if (password.length < 6) {
            setFeedback({ tone: 'error', text: 'Password must be at least 6 characters.' });
            return;
        }
        if (isRegister && password !== confirmPassword) {
            setFeedback({ tone: 'error', text: 'Passwords do not match.' });
            return;
        }

        setSubmitting(true);
        try {
            const result = isRegister
                ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
                : await authClient.signIn.email({ email: email.trim(), password });

            if (result?.error) {
                setFeedback({
                    tone: 'error',
                    text:
                        result.error.message ||
                        (isRegister
                            ? 'Gagal membuat akun. Email mungkin sudah terdaftar.'
                            : 'Email atau password salah.'),
                });
                return;
            }

            await refreshProfile();
            router.push(callbackUrl);
            router.refresh();
        } catch {
            setFeedback({
                tone: 'error',
                text: 'Tidak dapat menghubungi server autentikasi. Silakan coba lagi.',
            });
        } finally {
            setSubmitting(false);
        }
    }

    return {
        copy: isResetPassword ? RESET_PASSWORD_COPY : AUTH_MODE_COPY[mode],
        isRegister,
        isForgot,
        isResetPassword,
        activeSlideIndex,
        setActiveSlideIndex,
        name,
        setName,
        email,
        setEmail,
        password,
        setPassword,
        confirmPassword,
        setConfirmPassword,
        showPassword,
        setShowPassword,
        showConfirmPassword,
        setShowConfirmPassword,
        submitting,
        socialLoading,
        feedback,
        handleSocialSignIn,
        handleSubmit,
    };
}
