import { getRedisClient } from './redis';

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
}

interface MemoryBucket {
    count: number;
    expiresAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

export async function checkRateLimit(
    route: string,
    identifier: string,
    limit: number,
    windowSeconds: number,
): Promise<RateLimitResult> {
    const key = `rl:${route}:${identifier}`;
    const client = getRedisClient();

    if (client && client.status === 'ready') {
        try {
            const count = await client.incr(key);
            if (count === 1) {
                await client.expire(key, windowSeconds);
            }
            const ttl = await client.ttl(key);
            return {
                allowed: count <= limit,
                remaining: Math.max(0, limit - count),
                retryAfterSeconds: ttl > 0 ? ttl : windowSeconds,
            };
        } catch {
            // Fall through to in-memory limiter if Redis hiccups
        }
    }

    const now = Date.now();
    const existing = memoryBuckets.get(key);
    if (!existing || existing.expiresAt <= now) {
        memoryBuckets.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
        return {
            allowed: true,
            remaining: Math.max(0, limit - 1),
            retryAfterSeconds: windowSeconds,
        };
    }

    existing.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    return {
        allowed: existing.count <= limit,
        remaining: Math.max(0, limit - existing.count),
        retryAfterSeconds,
    };
}
