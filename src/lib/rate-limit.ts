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

const MAX_MEMORY_BUCKETS = 10_000;
const memoryBuckets = new Map<string, MemoryBucket>();

function pruneMemoryBuckets(now: number): void {
    for (const [bucketKey, bucket] of memoryBuckets) {
        if (bucket.expiresAt <= now) {
            memoryBuckets.delete(bucketKey);
        }
    }
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
        const overflow = memoryBuckets.size - MAX_MEMORY_BUCKETS + 1;
        let removed = 0;
        for (const bucketKey of memoryBuckets.keys()) {
            memoryBuckets.delete(bucketKey);
            removed += 1;
            if (removed >= overflow) {
                break;
            }
        }
    }
}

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
            let ttl = await client.ttl(key);
            if (ttl === -1) {
                await client.expire(key, windowSeconds);
                ttl = windowSeconds;
            }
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
        if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
            pruneMemoryBuckets(now);
        }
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
