import Redis from 'ioredis';

interface MemoryEntry {
    value: string;
    expiresAt: number | undefined;
}

const globalForRedis = globalThis as unknown as {
    redis: Redis | undefined;
    redisErrorLogged: boolean | undefined;
    memoryStore: Map<string, MemoryEntry> | undefined;
};

function getMemoryStore(): Map<string, MemoryEntry> {
    if (!globalForRedis.memoryStore) {
        globalForRedis.memoryStore = new Map<string, MemoryEntry>();
    }
    return globalForRedis.memoryStore;
}

function memoryGet(key: string): string | undefined {
    const store = getMemoryStore();
    const entry = store.get(key);
    if (!entry) {
        return undefined;
    }
    if (entry.expiresAt !== undefined && Date.now() >= entry.expiresAt) {
        store.delete(key);
        return undefined;
    }
    return entry.value;
}

function memorySet(key: string, value: string, ttlSeconds?: number): void {
    const store = getMemoryStore();
    const expiresAt = ttlSeconds && ttlSeconds > 0
        ? Date.now() + Math.ceil(ttlSeconds) * 1000
        : undefined;
    store.set(key, { value, expiresAt });
}

function memoryDel(key: string): void {
    getMemoryStore().delete(key);
}

function createRedisClient(): Redis | undefined {
    const url = process.env.REDIS_URL;
    if (!url) {
        return undefined;
    }

    const client = new Redis(url, {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2500,
        retryStrategy: (times: number) => {
            if (times > 3) {
                return null;
            }
            return Math.min(times * 200, 1000);
        },
    });

    client.on('error', (error: Error) => {
        if (!globalForRedis.redisErrorLogged) {
            globalForRedis.redisErrorLogged = true;
            console.warn('[redis] Connection unavailable, falling back gracefully:', error.message);
        }
    });

    client.on('ready', () => {
        globalForRedis.redisErrorLogged = false;
    });

    return client;
}

export function getRedisClient(): Redis | undefined {
    if (!globalForRedis.redis && process.env.REDIS_URL) {
        globalForRedis.redis = createRedisClient();
    }
    return globalForRedis.redis;
}

export async function redisGet(key: string): Promise<string | undefined> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        return memoryGet(key);
    }
    try {
        const value = await client.get(key);
        return value ?? undefined;
    } catch {
        return memoryGet(key);
    }
}

export async function redisSet(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        memorySet(key, value, ttlSeconds);
        return;
    }
    try {
        if (ttlSeconds && ttlSeconds > 0) {
            await client.set(key, value, 'EX', Math.ceil(ttlSeconds));
        } else {
            await client.set(key, value);
        }
    } catch {
        memorySet(key, value, ttlSeconds);
    }
}

export async function redisDel(key: string): Promise<void> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        memoryDel(key);
        return;
    }
    try {
        await client.del(key);
    } catch {
        memoryDel(key);
    }
}

export async function redisGetAndDelete(key: string): Promise<string | undefined> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        const value = memoryGet(key);
        memoryDel(key);
        return value;
    }
    try {
        const value = await client.getdel(key);
        return value ?? undefined;
    } catch {
        const value = memoryGet(key);
        memoryDel(key);
        return value;
    }
}

export async function redisIncrement(key: string, ttlSeconds: number): Promise<number> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        const current = Number(memoryGet(key) ?? '0');
        const next = Number.isFinite(current) ? current + 1 : 1;
        memorySet(key, String(next), ttlSeconds);
        return next;
    }
    try {
        const count = await client.incr(key);
        if (count === 1 && ttlSeconds > 0) {
            await client.expire(key, Math.ceil(ttlSeconds));
        }
        return count;
    } catch {
        const current = Number(memoryGet(key) ?? '0');
        const next = Number.isFinite(current) ? current + 1 : 1;
        memorySet(key, String(next), ttlSeconds);
        return next;
    }
}

export async function redisAcquireLock(key: string, ttlSeconds: number): Promise<boolean> {
    const client = getRedisClient();
    if (!client || client.status !== 'ready') {
        if (memoryGet(key) !== undefined) {
            return false;
        }
        memorySet(key, '1', ttlSeconds);
        return true;
    }
    try {
        const result = await client.set(key, '1', 'EX', Math.ceil(ttlSeconds), 'NX');
        return result === 'OK';
    } catch {
        if (memoryGet(key) !== undefined) {
            return false;
        }
        memorySet(key, '1', ttlSeconds);
        return true;
    }
}
