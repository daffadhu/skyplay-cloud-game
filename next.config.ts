import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    images: {
        unoptimized: true,
    },
    experimental: {
        authInterrupts: true,
    },
    async headers() {
        const securityHeaders = [
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
            ...(process.env.NODE_ENV === 'production'
                ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
                : []),
        ];
        const isolationHeaders = [
            { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
            { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ];
        return [
            { source: '/(.*)', headers: securityHeaders },
            { source: '/', headers: isolationHeaders },
            { source: '/games/:path*', headers: isolationHeaders },
            { source: '/api/play/:path*', headers: isolationHeaders },
            { source: '/api/arcade/:path*', headers: isolationHeaders },
        ];
    },
    async rewrites() {
        const enginePaths = [
            '/_proxy/:path+',
            '/games/gtasan/:path+',
            '/games/gta4/:path+',
            '/games/pes/:path+',
            '/eaglercraft/:path+',
            '/emulation/:path+',
            '/flash/:path+',
            '/revc/:path+',
            '/vc-data/:path+',
            '/gta3sky/:path+',
            '/gta3-assets/:path+',
            '/pack/:path+',
            '/data/:path+',
            '/assets/:path+',
            '/wasm/:path+',
            '/exe/:path+',
            '/files/:path+',
            '/chunks/:path+',
        ];

        return enginePaths.map((source) => ({
            source,
            destination: `/api/arcade${source}`,
        }));
    },
};

export default nextConfig;
