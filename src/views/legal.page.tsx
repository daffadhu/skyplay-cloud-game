interface LegalPageProps {
    type: 'privacy' | 'terms';
}

export function LegalPage({ type }: LegalPageProps) {
    const isPrivacy = type === 'privacy';

    return (
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
            <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                LEGAL DOCUMENT
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h1>
            <p className="mt-3 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                Effective for the SkyPlay Cloud preview interface (2026)
            </p>

            <div className="sp-surface chamfer-md mt-8 flex flex-col gap-5 p-6 text-sm leading-relaxed sm:p-8" style={{ color: 'var(--sp-text-muted)' }}>
                {isPrivacy ? (
                    <>
                        <p>
                            During this frontend preview stage, SkyPlay Cloud does not transmit your personal data to
                            external servers. Theme preferences, favorite games, recently viewed history, and demo
                            account profiles are stored entirely in your browser&apos;s localStorage.
                        </p>
                        <p>
                            You can remove all local data at any time by signing out of your profile or clearing site
                            data in your browser settings.
                        </p>
                    </>
                ) : (
                    <>
                        <p>
                            This interface is provided as a preview of the SkyPlay Cloud gaming service. Game
                            availability, final device support, and official payment methods will be announced when the
                            streaming backend goes live.
                        </p>
                        <p>
                            All trademarks and game cover artwork displayed belong to their respective publishers and
                            developers.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
