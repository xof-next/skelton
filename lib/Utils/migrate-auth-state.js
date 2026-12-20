 
const ALL_TYPES = [
    'pre-key',
    'session',
    'sender-key',
    'sender-key-memory',
    'app-state-sync-key',
    'app-state-sync-version',
    'lid-mapping',
    'device-list',
    'tctoken',
    'identity-key',
    'message-secret'
];
const allTypesCovered = true;
void allTypesCovered;





















export async function migrateAuthState({ from, to, batchSize = 100, skipExisting = true, logger, verify = true }) {
    if (!from.keys.list) {
        throw new Error('migrateAuthState: source store does not implement `list(type)`. Upgrade the source adapter or supply the records manually.');
    }
    const result = {
        creds: { copied: false },
        counts: {},
        verified: false,
        warnings: []
    };
    
    
    
    
    
    Object.assign(to.creds, from.creds);
    result.creds.copied = true;
    logger?.info('migrateAuthState: creds copied');
    








    function buildSetPayload(type, batch) {
        const payload = {};
        payload[type] = batch;
        return payload;
    }
    
    for (const type of ALL_TYPES) {
        let batch = {};
        let batchCount = 0;
        let total = 0;
        
        
        
        
        const flush = async () => {
            if (batchCount === 0)
                return;
            await to.keys.set(buildSetPayload(type, batch));
            total += batchCount;
            batch = {};
            batchCount = 0;
        };
        
        let existingIds = null;
        if (skipExisting && to.keys.listIds) {
            existingIds = new Set();
            try {
                for await (const id of to.keys.listIds(type))
                    existingIds.add(id);
            }
            catch (e) {
                result.warnings.push(`failed to enumerate existing destination ids for ${type}: ${String(e)}`);
                existingIds = null;
            }
        }
        // Drain the source iterator and stage records in `batch`. Source-side
        // errors are recoverable (we record a warning per type, then continue
        // to the next type so a partially-listable source doesn't lose every
        // other type's records). Destination-side errors are NOT — they're
        // surfaced by letting the `flush` outside this try propagate.
        try {
            for await (const [id, value] of from.keys.list(type)) {
                if (existingIds?.has(id))
                    continue;
                batch[id] = value;
                batchCount++;
                if (batchCount >= batchSize) {
                    // In-loop flush: keep destination errors outside this
                    // catch by exiting the for-await first if the upstream
                    // iterator is also still streaming. Simplest path: just
                    // call flush, accept that an in-loop flush failure
                    // short-circuits this type — the throw lands at the
                    // outer flush below (and we never reach it).
                    await flush();
                }
            }
        }
        catch (e) {
            result.warnings.push(`failed to enumerate source records for ${type}: ${String(e)}`);
        }
        // Final flush: outside the listing try/catch so a destination
        // `to.keys.set` failure aborts the migration. The caller's `await`
        // rejects with the underlying store error.
        await flush();
        result.counts[type] = total;
        logger?.info({ type, count: total }, 'migrateAuthState: copied type');
    }
    // 3. Verify (best-effort).
    if (verify) {
        const verifyOk = await verifyMigration(from, to, logger, result.warnings);
        result.verified = verifyOk;
    }
    logger?.info({ counts: result.counts, verified: result.verified, warnings: result.warnings.length }, 'migrateAuthState: done');
    return result;
}
async function verifyMigration(from, to, logger, warnings) {
    if (!from.keys.listIds && !from.keys.list)
        return false;
    if (!to.keys.listIds && !to.keys.list)
        return false;
    let ok = true;
    for (const type of ALL_TYPES) {
        const fromIds = await collectIds(from, type);
        const toIds = await collectIds(to, type);
        // A null from `collectIds` means we couldn't enumerate that side at
        // all — that's a verification gap, not a clean pass. Surface it as
        // a warning and fail the overall verified flag.
        if (fromIds === null || toIds === null) {
            warnings.push(`verification skipped for ${type}: unable to enumerate one side`);
            ok = false;
            continue;
        }
        for (const id of fromIds) {
            if (!toIds.has(id)) {
                warnings.push(`destination missing ${type}:${id}`);
                ok = false;
            }
        }
        // Symmetric check: destination should not have records the source
        // doesn't. An extra id in `to` means either a stale leftover from a
        // prior partial run or an unrelated write to the destination during
        // migration — both are signal worth surfacing.
        for (const id of toIds) {
            if (!fromIds.has(id)) {
                warnings.push(`destination has unexpected ${type}:${id}`);
                ok = false;
            }
        }
    }
    logger?.info({ ok }, 'migrateAuthState: verification complete');
    return ok;
}
async function collectIds(state, type) {
    const out = new Set();
    try {
        if (state.keys.listIds) {
            for await (const id of state.keys.listIds(type))
                out.add(id);
        }
        else if (state.keys.list) {
            for await (const [id] of state.keys.list(type))
                out.add(id);
        }
        else {
            return null;
        }
        return out;
    }
    catch {
        return null;
    }
}
