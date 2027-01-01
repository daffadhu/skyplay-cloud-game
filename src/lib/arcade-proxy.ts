import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const UPSTREAM_ORIGIN = 'https://wasmarcade.com';
const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const LOCAL_CACHE_DIR = path.join(process.cwd(), '.cache', 'arcade');
const LEGACY_SITE_DIR =
    process.env.ARCADE_LOCAL_SITE_DIR ??
    path.resolve(process.cwd(), '..', '..', 'wasmarcade-recreate', 'site');

const MIME_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.wasm': 'application/wasm',
    '.zip': 'application/zip',
    '.swf': 'application/x-shockwave-flash',
    '.data': 'application/octet-stream',
    '.bin': 'application/octet-stream',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
};

export const ARCADE_SECURITY_HEADERS: Record<string, string> = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'credentialless',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Access-Control-Allow-Origin': '*',
};

function getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    return MIME_TYPES[ext] ?? 'application/octet-stream';
}

function safeResolve(baseDir: string, urlPath: string): string | undefined {
    let decoded: string;
    try {
        decoded = decodeURIComponent(urlPath);
    } catch {
        decoded = urlPath;
    }
    const normalized = path.posix.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
    const full = path.join(baseDir, normalized.replace(/^\/+/, ''));
    const resolvedBase = path.resolve(baseDir);
    const resolvedFull = path.resolve(full);
    if (resolvedFull !== resolvedBase && !resolvedFull.startsWith(`${resolvedBase}${path.sep}`)) {
        return undefined;
    }
    return resolvedFull;
}

function findExistingFile(relativePath: string): string | undefined {
    const candidates = [LOCAL_CACHE_DIR, LEGACY_SITE_DIR];
    for (const baseDir of candidates) {
        const resolved = safeResolve(baseDir, relativePath);
        if (!resolved) {
            continue;
        }
        try {
            const stat = fs.statSync(resolved);
            if (stat.isFile()) {
                return resolved;
            }
            if (stat.isDirectory()) {
                const indexFile = path.join(resolved, 'index.html');
                if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
                    return indexFile;
                }
            }
        } catch {
            // File does not exist in this cache directory
        }
    }
    return undefined;
}

function serveLocalFile(
    request: Request,
    filePath: string,
    contentTypeOverride?: string,
): Response {
    const stat = fs.statSync(filePath);
    const contentType = contentTypeOverride ?? getMimeType(filePath);
    const rangeHeader = request.headers.get('range');

    if (rangeHeader) {
        const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
        if (match) {
            const start = match[1] ? Number(match[1]) : 0;
            const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
            if (start <= end && start < stat.size) {
                const headers = new Headers({
                    ...ARCADE_SECURITY_HEADERS,
                    'Content-Type': contentType,
                    'Content-Range': `bytes ${start}-${end}/${stat.size}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': String(end - start + 1),
                    'Cache-Control': 'private, max-age=3600',
                });
                if (request.method === 'HEAD') {
                    return new Response(undefined, { status: 206, headers });
                }
                const nodeStream = fs.createReadStream(filePath, { start, end });
                const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
                return new Response(webStream, { status: 206, headers });
            }
        }
    }

    const headers = new Headers({
        ...ARCADE_SECURITY_HEADERS,
        'Content-Type': contentType,
        'Content-Length': String(stat.size),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=3600',
    });

    if (request.method === 'HEAD') {
        return new Response(undefined, { status: 200, headers });
    }

    const nodeStream = fs.createReadStream(filePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    return new Response(webStream, { status: 200, headers });
}

function writeStreamToCacheAsync(stream: ReadableStream<Uint8Array>, cachePath: string): void {
    const tmpPath = `${cachePath}.${process.pid}.${Date.now()}.tmp`;
    void (async () => {
        let writer: fs.WriteStream | undefined;
        try {
            fs.mkdirSync(path.dirname(cachePath), { recursive: true });
            writer = fs.createWriteStream(tmpPath);
            const reader = stream.getReader();
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    break;
                }
                if (value) {
                    writer.write(value);
                }
            }
            await new Promise<void>((resolve, reject) => {
                writer?.end(() => resolve());
                writer?.on('error', reject);
            });
            fs.rename(tmpPath, cachePath, () => {});
        } catch {
            writer?.destroy();
            fs.rm(tmpPath, { force: true }, () => {});
        }
    })();
}

async function proxyAndStream(
    request: Request,
    upstreamBase: string,
    upstreamPath: string,
    search: string,
    cachePath: string | undefined,
): Promise<Response> {
    const upstreamUrl = `${upstreamBase}${upstreamPath}${search}`;
    const headers: Record<string, string> = {
        Referer: `${upstreamBase}/`,
        Origin: upstreamBase,
        'User-Agent': USER_AGENT,
    };

    const rangeHeader = request.headers.get('range');
    const acceptHeader = request.headers.get('accept');
    if (rangeHeader) {
        headers.Range = rangeHeader;
    }
    if (acceptHeader) {
        headers.Accept = acceptHeader;
    }

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            method: request.method === 'HEAD' ? 'HEAD' : 'GET',
            headers,
            redirect: 'follow',
            cache: 'no-store',
        });

        if (!upstreamRes.ok && upstreamRes.status !== 206) {
            return new Response(`Upstream returned ${upstreamRes.status}`, {
                status: upstreamRes.status,
                headers: {
                    ...ARCADE_SECURITY_HEADERS,
                    'Content-Type': 'text/plain; charset=utf-8',
                },
            });
        }

        const contentType = upstreamRes.headers.get('content-type') ?? getMimeType(upstreamPath);
        const outHeaders = new Headers({
            ...ARCADE_SECURITY_HEADERS,
            'Content-Type': contentType,
            'Accept-Ranges': 'bytes',
        });

        const contentRange = upstreamRes.headers.get('content-range');
        const contentLength = upstreamRes.headers.get('content-length');
        const contentEncoding = upstreamRes.headers.get('content-encoding');
        if (contentRange) {
            outHeaders.set('Content-Range', contentRange);
        }

        // Rewrite hardcoded *.wasmplay.com origins in /games/* JS/HTML to same-origin /_proxy/<host>
        const shouldRewriteText =
            upstreamPath.startsWith('/games/') &&
            /\b(javascript|ecmascript|html)\b/i.test(contentType) &&
            upstreamRes.status === 200 &&
            !rangeHeader;

        if (shouldRewriteText && request.method !== 'HEAD') {
            const text = await upstreamRes.text();
            const rewritten = text.replace(/https:\/\/([a-z0-9-]+\.wasmplay\.com)/gi, '/_proxy/$1');
            const buffer = Buffer.from(rewritten, 'utf8');
            outHeaders.set('Content-Length', String(buffer.length));
            return new Response(buffer, { status: 200, headers: outHeaders });
        }

        if (contentLength && !contentEncoding) {
            outHeaders.set('Content-Length', contentLength);
        }

        if (request.method === 'HEAD' || !upstreamRes.body) {
            return new Response(undefined, { status: upstreamRes.status, headers: outHeaders });
        }

        const shouldCache = Boolean(cachePath && upstreamRes.status === 200 && !rangeHeader);
        if (shouldCache && cachePath) {
            const [clientStream, cacheStream] = upstreamRes.body.tee();
            writeStreamToCacheAsync(cacheStream, cachePath);
            return new Response(clientStream, { status: upstreamRes.status, headers: outHeaders });
        }

        return new Response(upstreamRes.body, { status: upstreamRes.status, headers: outHeaders });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown proxy error';
        return new Response(`Arcade proxy error: ${message}`, {
            status: 502,
            headers: {
                ...ARCADE_SECURITY_HEADERS,
                'Content-Type': 'text/plain; charset=utf-8',
            },
        });
    }
}

export async function handleArcadeProxy(request: Request, pathname: string): Promise<Response> {
    const parsedUrl = new URL(request.url);
    const search = parsedUrl.search;

    // 1. Generic CORS-bypass proxy for *.wasmplay.com game CDNs (/_proxy/<host>/<path>)
    if (pathname.startsWith('/_proxy/')) {
        const rest = pathname.slice('/_proxy/'.length);
        const slashIndex = rest.indexOf('/');
        const targetHost = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
        const subPath = slashIndex === -1 ? '/' : rest.slice(slashIndex);

        if (!/^[a-z0-9-]+\.wasmplay\.com$/i.test(targetHost)) {
            return new Response('Disallowed proxy host', {
                status: 403,
                headers: {
                    ...ARCADE_SECURITY_HEADERS,
                    'Content-Type': 'text/plain; charset=utf-8',
                },
            });
        }

        return proxyAndStream(request, `https://${targetHost}`, subPath, search, undefined);
    }

    // 2. Local static file cache lookup (both .cache/arcade and optional legacy site dir)
    const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    const cachedFile = findExistingFile(cleanPath);
    if (cachedFile) {
        return serveLocalFile(request, cachedFile);
    }

    // 4. Streaming proxy from wasmarcade.com with optional local disk cache
    const isLargeDataEndpoint =
        /^\/(wasm|exe|files|pack|chunks|games|emulation|flash|eaglercraft|vc-data|revc)(\/|$)/.test(
            cleanPath,
        );
    const cachePath = isLargeDataEndpoint ? undefined : safeResolve(LOCAL_CACHE_DIR, cleanPath);
    return proxyAndStream(request, UPSTREAM_ORIGIN, pathname, search, cachePath);
}

export async function fetchArcadeRouteHtml(routePath: string): Promise<string | undefined> {
    const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
    const routeCacheRel = path.posix.join('_routes', cleanRoute, 'index.html');
    const cached = findExistingFile(routeCacheRel);
    if (cached) {
        try {
            return fs.readFileSync(cached, 'utf8');
        } catch {
            // Fallback to upstream fetch
        }
    }

    try {
        const upstreamRes = await fetch(`${UPSTREAM_ORIGIN}${cleanRoute}`, {
            headers: {
                Referer: `${UPSTREAM_ORIGIN}/`,
                Origin: UPSTREAM_ORIGIN,
                'User-Agent': USER_AGENT,
            },
            redirect: 'follow',
            cache: 'no-store',
        });
        if (!upstreamRes.ok) {
            return undefined;
        }
        const html = await upstreamRes.text();
        const cacheTarget = safeResolve(LOCAL_CACHE_DIR, routeCacheRel);
        if (cacheTarget) {
            try {
                fs.mkdirSync(path.dirname(cacheTarget), { recursive: true });
                fs.writeFileSync(cacheTarget, html, 'utf8');
            } catch {
                // Non-fatal cache write error
            }
        }
        return html;
    } catch {
        return undefined;
    }
}
