 
export declare class TTLCache<T = any> {
    constructor(options?: {
         
        stdTTL?: number;
         
        maxKeys?: number;
         
        max?: number;
         
        ttl?: number;
    });
    get(key: string | number): T | undefined;
    set(key: string | number, value: T, ttl?: number): boolean;
    has(key: string | number): boolean;
    del(keys: string | number | Array<string | number>): number;
    take(key: string | number): T | undefined;
    mget(keys: Array<string | number>): Record<string, T>;
    mset(list: Array<{ key: string | number; value?: T; val?: T; ttl?: number }>): boolean;
    keys(): string[];
    flushAll(): void;
    getStats(): { hits: number; misses: number; keys: number; ksize: number; vsize: number };
    close(): void;
    on(): this;
    off(): this;
    removeAllListeners(): this;
    readonly size: number;
}
export default TTLCache;
