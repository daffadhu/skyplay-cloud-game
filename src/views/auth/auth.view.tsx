'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle, Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react';
import { AuthBackdrop } from './auth.backdrop';
import { AuthSocialButtons } from './auth.social';
import { AUTH_BACKDROP_SLIDES, useAuthController, type AuthMode } from './use-auth.controller';

interface AuthPageProps {
    mode: AuthMode;
}

export function AuthPage({ mode }: AuthPageProps) {
    const auth = useAuthController(mode);
    const isBusy = auth.submitting || auth.socialLoading !== undefined;

    return (
        <section className="sp-auth-stage grid grid-cols-1 items-center lg:grid-cols-[1.2fr_1fr]">
            <AuthBackdrop
                mode={mode}
                sideTitle={auth.copy.sideTitle}
                slides={AUTH_BACKDROP_SLIDES}
                activeSlideIndex={auth.activeSlideIndex}
                onSelectSlide={auth.setActiveSlideIndex}
            />

            <div className="relative z-10 flex w-full items-center justify-center px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
                <motion.div
                    key={auth.isResetPassword ? 'reset-password' : mode}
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
                        {auth.copy.cardTitle}
                    </h1>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                        {auth.copy.subtitle}
                    </p>

                    <form
                        onSubmit={(event) => void auth.handleSubmit(event)}
                        className="mt-5 flex flex-col gap-3.5"
                        noValidate
                    >
                        {auth.isRegister && (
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
                                    value={auth.name}
                                    onChange={(event) => auth.setName(event.target.value)}
                                    placeholder="Your player name"
                                    autoComplete="name"
                                    className="sp-auth-input chamfer-sm min-h-12 px-3.5 text-sm"
                                />
                            </div>
                        )}

                        {!auth.isResetPassword && (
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
                                    value={auth.email}
                                    onChange={(event) => auth.setEmail(event.target.value)}
                                    placeholder="Email (Gmail or other)"
                                    autoComplete="email"
                                    className="sp-auth-input chamfer-sm min-h-12 px-3.5 text-sm"
                                />
                            </div>
                        )}

                        {!auth.isForgot && (
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="auth-password"
                                    className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider"
                                    style={{ color: 'var(--sp-text-muted)' }}
                                >
                                    {auth.isResetPassword ? 'New password' : 'Password'}
                                </label>
                                <div className="relative">
                                    <input
                                        id="auth-password"
                                        type={auth.showPassword ? 'text' : 'password'}
                                        value={auth.password}
                                        onChange={(event) => auth.setPassword(event.target.value)}
                                        placeholder="At least 6 characters"
                                        autoComplete={auth.isRegister || auth.isResetPassword ? 'new-password' : 'current-password'}
                                        className="sp-auth-input chamfer-sm min-h-12 w-full pr-12 pl-3.5 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => auth.setShowPassword((prev) => !prev)}
                                        aria-label={auth.showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center"
                                        style={{ color: 'var(--sp-text-muted)' }}
                                    >
                                        {auth.showPassword ? (
                                            <EyeSlash size={18} weight="bold" aria-hidden="true" />
                                        ) : (
                                            <Eye size={18} weight="bold" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {(auth.isRegister || auth.isResetPassword) && (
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
                                        type={auth.showConfirmPassword ? 'text' : 'password'}
                                        value={auth.confirmPassword}
                                        onChange={(event) => auth.setConfirmPassword(event.target.value)}
                                        placeholder="Repeat your password"
                                        autoComplete="new-password"
                                        className="sp-auth-input chamfer-sm min-h-12 w-full pr-12 pl-3.5 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => auth.setShowConfirmPassword((prev) => !prev)}
                                        aria-label={auth.showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                        className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center"
                                        style={{ color: 'var(--sp-text-muted)' }}
                                    >
                                        {auth.showConfirmPassword ? (
                                            <EyeSlash size={18} weight="bold" aria-hidden="true" />
                                        ) : (
                                            <Eye size={18} weight="bold" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {auth.feedback && (
                            <div
                                role={auth.feedback.tone === 'error' ? 'alert' : 'status'}
                                className={`sp-auth-msg ${auth.feedback.tone === 'error' ? 'is-error' : ''} flex items-start gap-2.5 px-3 py-2.5 text-xs leading-relaxed`}
                                style={{
                                    color: auth.feedback.tone === 'error' ? 'var(--sp-danger)' : 'var(--sp-text)',
                                }}
                            >
                                {auth.feedback.tone === 'error' ? (
                                    <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
                                ) : (
                                    <CheckCircle
                                        size={16}
                                        weight="bold"
                                        className="mt-0.5 shrink-0"
                                        style={{ color: 'var(--sp-accent)' }}
                                        aria-hidden="true"
                                    />
                                )}
                                <span>{auth.feedback.text}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isBusy}
                            className="sp-btn-primary chamfer-sm mt-1 flex min-h-12 items-center justify-center px-5 text-xs disabled:opacity-60"
                        >
                            {auth.submitting ? 'Please wait...' : auth.copy.submitLabel}
                        </button>
                    </form>

                    {!auth.isForgot && !auth.isResetPassword && (
                        <AuthSocialButtons
                            disabled={isBusy}
                            socialLoading={auth.socialLoading}
                            onSocialSignIn={auth.handleSocialSignIn}
                        />
                    )}

                    <div
                        className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs"
                        style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}
                    >
                        <Link
                            href={mode === 'login' && !auth.isResetPassword ? '/register' : '/login'}
                            className="font-semibold hover:underline"
                            style={{ color: 'var(--sp-accent)' }}
                        >
                            {mode === 'login' && !auth.isResetPassword ? 'Create an account' : 'Back to login'}
                        </Link>
                        {mode === 'login' && !auth.isResetPassword && (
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
