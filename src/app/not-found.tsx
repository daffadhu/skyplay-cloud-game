import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
            <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                404 // PAGE NOT FOUND
            </p>
            <h1 className="mt-2 font-display text-3xl" style={{ color: 'var(--sp-text)' }}>
                Unknown coordinates
            </h1>
            <p className="mt-3 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                The page you are looking for is not available on SkyPlay Cloud.
            </p>
            <Link href="/" className="sp-btn-primary chamfer-sm mt-6 inline-flex min-h-12 items-center px-6 text-xs">
                Back to Home
            </Link>
        </div>
    );
}
