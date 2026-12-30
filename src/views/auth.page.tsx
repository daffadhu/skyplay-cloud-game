'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
    CheckCircle,
    DeviceMobile,
    EnvelopeSimple,
    Eye,
    EyeSlash,
    WarningCircle,
} from '@phosphor-icons/react';
import { useAccount } from '../context/account.context';
import { GAMES_CATALOG, type GameItem } from '../data/games.data';

type AuthMode = 'login' | 'register' | 'forgot';
type AuthMethod = 'email' | 'phone';

interface AuthPageProps {
    mode: AuthMode;
}

interface AuthFeedback {
    tone: 'error' | 'info';
    text: string;
}

const BACKDROP_SLIDES: GameItem[] = GAMES_CATALOG.filter((game) => game.sections.includes('hero')).slice(0, 6);
const DEMO_OTP_CODE = '482910';

const MODE_COPY: Record<AuthMode, { sideTitle: string; cardTitle: string; subtitle: string; submitLabel: string }> = {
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
        subtitle: 'Enter your account email and we will prepare a reset link in preview mode.',
        submitLabel: 'Send reset link',
    },
};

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

export function AuthPage({ mode }: AuthPageProps) {
    const router = useRouter();
    const { loginDemo } = useAccount();

    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [method, setMethod] = useState<AuthMethod>('email');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [feedback, setFeedback] = useState<AuthFeedback | undefined>(undefined);

    const isRegister = mode === 'register';
    const isForgot = mode === 'forgot';
    const copy = MODE_COPY[mode];
    const activeSlide = BACKDROP_SLIDES[activeSlideIndex] ?? BACKDROP_SLIDES[0];

    useEffect(() => {
        if (BACKDROP_SLIDES.length <= 1) {
            return;
        }
        const timerId = window.setInterval(() => {
            setActiveSlideIndex((prev) => (prev + 1) % BACKDROP_SLIDES.length);
        }, 6200);
        return () => window.clearInterval(timerId);
    }, []);

    function handleSwitchMethod(nextMethod: AuthMethod): void {
        setMethod(nextMethod);
        setFeedback(undefined);
        setOtpSent(false);
        setOtpCode('');
    }

    function handleSocialPreview(provider: 'Google' | 'Facebook'): void {
        const providerSlug = provider.toLowerCase();
        loginDemo(`${provider} Player`, `player.${providerSlug}@skyplay.preview`);
        router.push('/dashboard');
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        setFeedback(undefined);

        if (isForgot) {
            if (!email.includes('@')) {
                setFeedback({ tone: 'error', text: 'Enter a valid email address to reset your password.' });
                return;
            }
            setFeedback({
                tone: 'info',
                text: `Preview mode: reset link prepared for ${email.trim()}. Check your inbox or return to sign in.`,
            });
            return;
        }

        if (method === 'phone') {
            const digitsOnly = phone.replace(/\D/g, '');
            if (digitsOnly.length < 9) {
                setFeedback({ tone: 'error', text: 'Enter a valid phone number (e.g. +628123456789).' });
                return;
            }
            if (!otpSent) {
                setOtpSent(true);
                setFeedback({
                    tone: 'info',
                    text: `Preview SMS code sent to ${phone.trim()}. Use code ${DEMO_OTP_CODE} to continue.`,
                });
                return;
            }
            if (otpCode.trim().length !== 6) {
                setFeedback({ tone: 'error', text: `Enter the 6-digit verification code (preview: ${DEMO_OTP_CODE}).` });
                return;
            }
            if (otpCode.trim() !== DEMO_OTP_CODE) {
                setFeedback({ tone: 'error', text: `Verification code mismatch. Use ${DEMO_OTP_CODE} for preview.` });
                return;
            }
            const displayName = isRegister && name.trim().length >= 2 ? name.trim() : `Player ${digitsOnly.slice(-4)}`;
            loginDemo(displayName, `${digitsOnly}@phone.skyplay.preview`);
            router.push('/dashboard');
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

        const displayName = isRegister ? name.trim() : email.split('@')[0];
        loginDemo(displayName, email);
        router.push('/dashboard');
    }

    const submitButtonLabel = method === 'phone' && !isForgot
        ? (otpSent ? 'Verify & continue' : 'Send code')
        : copy.submitLabel;

    return (
        <section className="sp-auth-stage grid grid-cols-1 items-center lg:grid-cols-[1.2fr_1fr]">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {BACKDROP_SLIDES.map((game, index) => (
                    <img
                        key={game.slug}
                        src={game.heroImage}
                        alt=""
                        className={`sp-auth-bg-img ${index === activeSlideIndex ? 'is-active' : ''}`}
                    />
                ))}
                <div className="sp-auth-scrim" />
            </div>

            <div className="relative z-10 hidden h-full flex-col justify-end px-10 pb-24 lg:flex xl:px-16">
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="max-w-xl"
                >
                    <p
                        className="font-mono-tech text-xs font-semibold uppercase tracking-[0.22em]"
                        style={{ color: '#7dd3fc' }}
                    >
                        SKYPLAY CLOUD // SESSION ACCESS
                    </p>
                    <h2
                        className="mt-3 font-display text-4xl leading-[1.08] tracking-tight xl:text-5xl"
                        style={{ color: '#f8fafc' }}
                    >
                        {copy.sideTitle}
                    </h2>
                    {activeSlide && (
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <span
                                className="font-mono-tech text-xs font-semibold uppercase tracking-wider"
                                style={{ color: '#f8fafc' }}
                            >
                                {activeSlide.title}
                            </span>
                            <span className="h-1 w-1 rounded-full bg-sky-400" aria-hidden="true" />
                            <span className="text-xs" style={{ color: '#cbd5e1' }}>
                                {activeSlide.developer} &middot; {activeSlide.genres.slice(0, 2).join(' / ')}
                            </span>
                        </div>
                    )}

                    <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Featured game backdrops">
                        {BACKDROP_SLIDES.map((game, index) => {
                            const isCurrent = index === activeSlideIndex;
                            return (
                                <button
                                    key={game.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={isCurrent}
                                    aria-label={`Show ${game.title} backdrop`}
                                    onClick={() => setActiveSlideIndex(index)}
                                    className="h-1.5 rounded-full transition-all duration-300"
                                    style={{
                                        width: isCurrent ? '2.5rem' : '0.85rem',
                                        backgroundColor: isCurrent ? '#38bdf8' : 'rgba(248, 250, 252, 0.32)',
                                    }}
                                />
                            );
                        })}
                    </div>
                </motion.div>
            </div>

            <div className="relative z-10 flex w-full items-center justify-center px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className="sp-auth-card chamfer-lg w-full max-w-[440px] p-6 sm:p-8"
                >
                    <div className="flex items-center gap-2.5">
                        <span
                            className="chamfer-sm flex h-8 w-8 items-center justify-center font-display text-xs font-bold"
                            style={{ backgroundColor: 'var(--sp-accent)', color: 'var(--sp-accent-ink)' }}
                            aria-hidden="true"
                        >
                            SP
                        </span>
                        <span className="font-display text-sm tracking-wider" style={{ color: 'var(--sp-text)' }}>
                            SKYPLAY
                            <span style={{ color: 'var(--sp-accent)' }}>//CLOUD</span>
                        </span>
                    </div>

                    <h1 className="mt-4 font-display text-2xl sm:text-3xl" style={{ color: 'var(--sp-text)' }}>
                        {copy.cardTitle}
                    </h1>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                        {copy.subtitle}
                    </p>

                    {!isForgot && (
                        <div
                            className="mt-5 grid grid-cols-2 gap-2 p-1"
                            style={{
                                backgroundColor: 'var(--sp-bg-panel)',
                                border: '1px solid var(--sp-border)',
                            }}
                            role="tablist"
                            aria-label="Authentication method"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={method === 'email'}
                                onClick={() => handleSwitchMethod('email')}
                                className="chamfer-sm flex min-h-10 items-center justify-center gap-2 font-mono-tech text-xs font-semibold uppercase tracking-wider transition-colors"
                                style={{
                                    backgroundColor: method === 'email' ? 'var(--sp-accent)' : 'transparent',
                                    color: method === 'email' ? 'var(--sp-accent-ink)' : 'var(--sp-text-muted)',
                                }}
                            >
                                <EnvelopeSimple size={15} weight="bold" aria-hidden="true" />
                                <span>Email</span>
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={method === 'phone'}
                                onClick={() => handleSwitchMethod('phone')}
                                className="chamfer-sm flex min-h-10 items-center justify-center gap-2 font-mono-tech text-xs font-semibold uppercase tracking-wider transition-colors"
                                style={{
                                    backgroundColor: method === 'phone' ? 'var(--sp-accent)' : 'transparent',
                                    color: method === 'phone' ? 'var(--sp-accent-ink)' : 'var(--sp-text-muted)',
                                }}
                            >
                                <DeviceMobile size={15} weight="bold" aria-hidden="true" />
                                <span>Phone</span>
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" noValidate>
                        {isRegister && (
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="auth-name"
                                    className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                    style={{ color: 'var(--sp-text-muted)' }}
                                >
                                    Display name
                                </label>
                                <input
                                    id="auth-name"
                                    type="text"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Your player name"
                                    autoComplete="name"
                                    className="sp-auth-input chamfer-sm min-h-12 px-3.5 text-sm"
                                />
                            </div>
                        )}

                        {method === 'phone' && !isForgot ? (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="auth-phone"
                                        className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                        style={{ color: 'var(--sp-text-muted)' }}
                                    >
                                        Phone number
                                    </label>
                                    <input
                                        id="auth-phone"
                                        type="tel"
                                        value={phone}
                                        onChange={(event) => setPhone(event.target.value)}
                                        placeholder="+628123456789"
                                        autoComplete="tel"
                                        className="sp-auth-input chamfer-sm min-h-12 px-3.5 text-sm"
                                    />
                                </div>

                                {otpSent && (
                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="auth-otp"
                                            className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                            style={{ color: 'var(--sp-text-muted)' }}
                                        >
                                            6-digit verification code
                                        </label>
                                        <input
                                            id="auth-otp"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={6}
                                            value={otpCode}
                                            onChange={(event) => setOtpCode(event.target.value)}
                                            placeholder={DEMO_OTP_CODE}
                                            autoComplete="one-time-code"
                                            className="sp-auth-input chamfer-sm min-h-12 px-3.5 font-mono-tech text-sm tracking-[0.25em]"
                                        />
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="auth-email"
                                        className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                        style={{ color: 'var(--sp-text-muted)' }}
                                    >
                                        Email address
                                    </label>
                                    <input
                                        id="auth-email"
                                        type="email"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        placeholder="Email (Gmail or other)"
                                        autoComplete="email"
                                        className="sp-auth-input chamfer-sm min-h-12 px-3.5 text-sm"
                                    />
                                </div>

                                {!isForgot && (
                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="auth-password"
                                            className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                            style={{ color: 'var(--sp-text-muted)' }}
                                        >
                                            Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="auth-password"
                                                type={showPassword ? 'text' : 'password'}
                                                value={password}
                                                onChange={(event) => setPassword(event.target.value)}
                                                placeholder="At least 6 characters"
                                                autoComplete={isRegister ? 'new-password' : 'current-password'}
                                                className="sp-auth-input chamfer-sm min-h-12 w-full pr-12 pl-3.5 text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center"
                                                style={{ color: 'var(--sp-text-muted)' }}
                                            >
                                                {showPassword ? (
                                                    <EyeSlash size={18} weight="bold" aria-hidden="true" />
                                                ) : (
                                                    <Eye size={18} weight="bold" aria-hidden="true" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {isRegister && (
                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="auth-confirm-password"
                                            className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                            style={{ color: 'var(--sp-text-muted)' }}
                                        >
                                            Confirm password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="auth-confirm-password"
                                                type={showConfirmPassword ? 'text' : 'password'}
                                                value={confirmPassword}
                                                onChange={(event) => setConfirmPassword(event.target.value)}
                                                placeholder="Repeat your password"
                                                autoComplete="new-password"
                                                className="sp-auth-input chamfer-sm min-h-12 w-full pr-12 pl-3.5 text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                                className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center"
                                                style={{ color: 'var(--sp-text-muted)' }}
                                            >
                                                {showConfirmPassword ? (
                                                    <EyeSlash size={18} weight="bold" aria-hidden="true" />
                                                ) : (
                                                    <Eye size={18} weight="bold" aria-hidden="true" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {feedback && (
                            <div
                                role={feedback.tone === 'error' ? 'alert' : 'status'}
                                className={`sp-auth-msg ${feedback.tone === 'error' ? 'is-error' : ''} flex items-start gap-2.5 px-3 py-2.5 text-xs leading-relaxed`}
                                style={{ color: feedback.tone === 'error' ? 'var(--sp-danger)' : 'var(--sp-text)' }}
                            >
                                {feedback.tone === 'error' ? (
                                    <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                                ) : (
                                    <CheckCircle size={16} weight="bold" className="mt-0.5 shrink-0" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                )}
                                <span>{feedback.text}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="sp-btn-primary chamfer-sm mt-1 flex min-h-12 items-center justify-center px-5 text-xs"
                        >
                            {submitButtonLabel}
                        </button>
                    </form>

                    {!isForgot && (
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
                                    onClick={() => handleSocialPreview('Google')}
                                    className="sp-auth-social-btn chamfer-sm flex min-h-11 items-center justify-center gap-2.5 px-3 text-xs font-semibold"
                                >
                                    <GoogleMark />
                                    <span>Google</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSocialPreview('Facebook')}
                                    className="sp-auth-social-btn chamfer-sm flex min-h-11 items-center justify-center gap-2.5 px-3 text-xs font-semibold"
                                >
                                    <FacebookMark />
                                    <span>Facebook</span>
                                </button>
                            </div>
                        </>
                    )}

                    <p className="mt-4 text-[11px] leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                        Frontend preview mode: account session is stored locally in your browser.
                    </p>

                    <div
                        className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs"
                        style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}
                    >
                        <Link
                            href={mode === 'login' ? '/register' : '/login'}
                            className="font-semibold hover:underline"
                            style={{ color: 'var(--sp-accent)' }}
                        >
                            {mode === 'login' ? 'Create an account' : 'Back to login'}
                        </Link>
                        {mode === 'login' && (
                            <Link
                                href="/forgot"
                                className="hover:underline"
                                style={{ color: 'var(--sp-text-muted)' }}
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
