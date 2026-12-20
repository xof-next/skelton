import { AsyncLocalStorage } from 'async_hooks';
import { LRUCache } from 'lru-cache';
import { isHostedLidUser, isHostedPnUser, isJidGroup, isJidNewsletter, isJidStatusBroadcast, isLidUser, isPnUser, jidDecode, jidEncode, jidNormalizedUser } from '../WABinary/index.js';
import { toNumber, unixTimestampSeconds } from './generics.js';
import { getMessageSecret, toMessageSecretBytes } from './message-addon.js';
import { getContentType, normalizeMessageContent } from './messages.js';
 
const WRITE_CHUNK_SIZE = 500;
 
const RECENT_SECRETS_SIZE = 1024;
 
const RETRY_MIN_MS = 1_000;
const RETRY_MAX_MS = 60_000;
 
const STATUS_LIFETIME_S = 24 * 60 * 60;
 
const toPlainJid = (jid) => {
    const decoded = jidDecode(jid);
    if (!decoded)
        return '';
    if (isHostedLidUser(jid))
        return jidEncode(decoded.user, 'lid');
    if (isHostedPnUser(jid))
        return jidEncode(decoded.user, 's.whatsapp.net');
    return jidNormalizedUser(jid);
};





const escapeIdPart = (part) => part.replace(/[%_:/\\<>"|?*\u0000-\u001f]/g, c => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
 
export const getEphemeralExpiration = (message) => {
    const content = normalizeMessageContent(message);
    const type = content ? getContentType(content) : undefined;
    const inner = type ? content[type] : undefined;
    return typeof inner === 'object' ? inner?.contextInfo?.expiration || undefined : undefined;
};





const getExpiry = (key, timestampS, ephemeralS) => {
    if (!timestampS)
        return undefined;
    if (key.remoteJid && isJidStatusBroadcast(key.remoteJid))
        return timestampS + STATUS_LIFETIME_S;
    return ephemeralS ? timestampS + ephemeralS : undefined;
};








export const getMessageSecretKeyId = (key, meId) => {
    if (!key.id || !key.remoteJid)
        return undefined;
    const chat = toPlainJid(key.remoteJid);
    const senderJid = key.fromMe ? meId : key.participant || key.remoteJid;
    const sender = senderJid ? toPlainJid(senderJid) : '';
    if (!chat || !sender)
        return undefined;
    return [chat, sender, key.id].map(escapeIdPart).join('_');
};


















export class MessageSecretStore {
    keys;
    getMeId;
    logger;
    lidMapping;
    recent = new LRUCache({ max: RECENT_SECRETS_SIZE });
    pending = new Map();
     
    inFlight = new Map();
     
    failedDeletes = new Set();
     
    deletes = 0;
    flushScheduled = false;
    retryTimer;
    retryDelayMs = RETRY_MIN_MS;
    closed = false;
     
    runDetached = AsyncLocalStorage.snapshot();
     
    writes = Promise.resolve();
     
    chatDeletes = new Map();
    chatDeleteRun;
    constructor(keys, getMeId, logger, 
     
    lidMapping) {
        this.keys = keys;
        this.getMeId = getMeId;
        this.logger = logger;
        this.lidMapping = lidMapping;
    }
     
    remember(key, message, timestampS, ephemeralS = getEphemeralExpiration(message)) {
        try {
            if (!key.remoteJid || isJidNewsletter(key.remoteJid))
                return;
            const secret = getMessageSecret(message);
            if (secret?.length !== 32)
                return;
            const id = getMessageSecretKeyId(key, this.getMeId());
            if (!id)
                return;
            const existing = this.recent.get(id) ?? this.pending.get(id) ?? this.inFlight.get(id);
            const sameSecret = !!existing && Buffer.from(existing.secret).equals(secret);
            const record = { secret: Buffer.from(secret) };
            
            const ts = timestampS || (sameSecret ? existing.timestampS : undefined);
            if (ts)
                record.timestampS = ts;
            const expiresAtS = getExpiry(key, ts, ephemeralS) || (sameSecret ? existing.expiresAtS : undefined);
            if (expiresAtS)
                record.expiresAtS = expiresAtS;
            
            if (sameSecret && existing.timestampS === record.timestampS && existing.expiresAtS === record.expiresAtS)
                return;
            
            this.failedDeletes.delete(id);
            this.recent.set(id, record);
            this.pending.set(id, record);
            this.scheduleFlush();
        }
        catch (err) {
            this.logger?.warn({ err, key }, 'failed to queue message secret');
        }
    }
     
    rememberMessages(messages) {
        for (const msg of messages) {
            const ts = msg.messageTimestamp ? toNumber(msg.messageTimestamp) : undefined;
            this.remember(msg.key, msg.message, ts || undefined, msg.ephemeralDuration || getEphemeralExpiration(msg.message));
        }
    }
     
    async get(key) {
        try {
            const id = getMessageSecretKeyId(key, this.getMeId());
            if (!id)
                return undefined;
            if (this.failedDeletes.has(id))
                return undefined;
            let record = this.recent.get(id) ?? this.pending.get(id) ?? this.inFlight.get(id);
            if (!record) {
                const deletes = this.deletes;
                const { [id]: stored } = await this.keys.get('message-secret', [id]);
                
                record = this.recent.get(id) ?? this.pending.get(id);
                if (!record && deletes === this.deletes && stored) {
                    record = stored;
                    this.recent.set(id, stored);
                }
                if (!record)
                    return undefined;
            }
            if (record.expiresAtS && record.expiresAtS <= unixTimestampSeconds()) {
                this.drop([id]);
                return undefined;
            }
            const secret = toMessageSecretBytes(record.secret);
            return secret?.length === 32 ? { messageSecret: secret, timestampS: record.timestampS } : undefined;
        }
        catch (err) {
            this.logger?.warn({ err, key }, 'failed to read stored message secret');
            return undefined;
        }
    }
    




    flush() {
        return this.serial(async () => {
            if (this.failedDeletes.size) {
                try {
                    await this.deleteNow([...this.failedDeletes]);
                }
                catch (err) {
                    this.logger?.warn({ err }, 'failed to retry message secret deletes');
                }
            }
            const failed = new Map();
             
            const attempted = new Map();
            try {
                while (this.pending.size) {
                    const entries = [...this.pending];
                    this.pending = new Map();
                    for (const [id, record] of entries) {
                        this.inFlight.set(id, record);
                        attempted.set(id, record);
                    }
                    for (let i = 0; i < entries.length; i += WRITE_CHUNK_SIZE) {
                        const slice = entries.slice(i, i + WRITE_CHUNK_SIZE);
                        if (!(await this.write(slice)))
                            slice.forEach(([id, record]) => failed.set(id, record));
                    }
                }
                
                for (const [id, record] of failed) {
                    if (attempted.get(id) === record && !this.pending.has(id))
                        this.pending.set(id, record);
                }
            }
            finally {
                this.inFlight.clear();
            }
            if (this.pending.size || this.failedDeletes.size) {
                this.scheduleRetry();
            }
            else {
                clearTimeout(this.retryTimer);
                this.retryTimer = undefined;
                this.retryDelayMs = RETRY_MIN_MS;
            }
        });
    }
     
    async write(records) {
        try {
            await this.keys.set({ 'message-secret': Object.fromEntries(records) });
            return true;
        }
        catch (err) {
            this.logger?.warn({ err, count: records.length }, 'failed to store message secrets');
            return false;
        }
    }
     
    close() {
        this.closed = true;
        clearTimeout(this.retryTimer);
        this.retryTimer = undefined;
    }
    






    forget(keys) {
        return this.runDetached(() => this.serial(async () => {
            try {
                const ids = new Set();
                for (const key of keys) {
                    for (const id of await this.idsOf(key))
                        ids.add(id);
                }
                await this.deleteNow([...ids]);
            }
            catch (err) {
                this.logger?.warn({ err }, 'failed to delete message secrets');
            }
        }));
    }
    






    forgetChat(jid, untilS) {
        return this.runDetached(async () => {
            try {
                for (const chat of await this.forms(jid)) {
                    const prefix = `${escapeIdPart(chat)}_`;
                    // a delete of the whole chat wins over a range, a later range end over an earlier one
                    const queued = this.chatDeletes.get(prefix);
                    const whole = !untilS || (this.chatDeletes.has(prefix) && queued === undefined);
                    this.chatDeletes.set(prefix, whole ? undefined : Math.max(queued ?? 0, untilS));
                }
            }
            catch (err) {
                this.logger?.warn({ err, jid }, 'failed to queue message secret delete of chat');
            }
            // one key store scan for every chat queued meanwhile, e.g. during an initial app state sync
            this.chatDeleteRun ??= this.serial(() => this.deleteQueuedChats());
            return this.chatDeleteRun;
        });
    }
    /**
     * Apply an app state mutation that deletes messages on WhatsApp: delete for
     * me, clear chat and delete chat. Other mutations are ignored. Never throws
     */
    applySyncAction({ syncAction, index }) {
        const action = syncAction?.value;
        const [type, jid, msgId, fromMe, participant] = index;
        if (!jid)
            return Promise.resolve();
        if (action?.deleteMessageForMeAction || type === 'deleteMessageForMe') {
            if (!msgId)
                return Promise.resolve();
            return this.forget([
                {
                    remoteJid: jid,
                    id: msgId,
                    fromMe: fromMe === '1',
                    participant: participant && participant !== '0' ? participant : undefined
                }
            ]);
        }
        const range = action?.clearChatAction?.messageRange ?? action?.deleteChatAction?.messageRange;
        if (action?.clearChatAction || type === 'clearChat' || action?.deleteChatAction || type === 'deleteChat') {
            // same bound as the chat range check in chat-utils
            const bound = range?.lastMessageTimestamp || range?.lastSystemMessageTimestamp;
            const until = bound ? toNumber(bound) : undefined;
            return this.forgetChat(jid, until || undefined);
        }
        return Promise.resolve();
    }
    async deleteQueuedChats() {
        const queued = this.chatDeletes;
        this.chatDeletes = new Map();
        this.chatDeleteRun = undefined;
        try {
            // escaped id parts never contain `_`, so the chat part ends at the first one
            const chatOf = (id) => id.slice(0, id.indexOf('_') + 1);
            const ids = await this.findIds(id => queued.has(chatOf(id)));
            const bounded = ids.filter(id => queued.get(chatOf(id)) !== undefined);
            const records = bounded.length ? await this.read(bounded) : {};
            await this.deleteNow(ids.filter(id => {
                const untilS = queued.get(chatOf(id));
                const ts = records[id]?.timestampS;
                return untilS === undefined || !ts || ts <= untilS;
            }));
        }
        catch (err) {
            this.logger?.warn({ err, chats: queued.size }, 'failed to delete message secrets of chats');
        }
    }
    /** Record ids a message key may be stored under */
    async idsOf(key) {
        if (!key.id || !key.remoteJid)
            return [];
        const chats = await this.forms(key.remoteJid);
        const isGroup = isJidGroup(key.remoteJid);
        if (isGroup && !key.fromMe && !key.participant) {
            // the sender is unknown: every record with this message id in the chat
            const suffix = `_${escapeIdPart(key.id)}`;
            const prefixes = chats.map(chat => `${escapeIdPart(chat)}_`);
            return this.findIds(id => id.endsWith(suffix) && prefixes.some(p => id.startsWith(p)));
        }
        const meId = this.getMeId();
        const senders = key.fromMe ? [meId] : await this.forms(key.participant || key.remoteJid);
        const ids = [];
        for (const chat of chats) {
            for (const sender of senders) {
                // in a 1:1 chat the other side is both chat and sender, so their forms move together
                if (!isGroup && !key.fromMe && chat !== sender)
                    continue;
                const id = getMessageSecretKeyId({ remoteJid: chat, participant: sender, fromMe: key.fromMe, id: key.id }, meId);
                if (id)
                    ids.push(id);
            }
        }
        return ids;
    }
    /** Every form of a user or chat JID: itself and its LID/PN alternate, without device */
    async forms(jid) {
        const plain = toPlainJid(jid);
        if (!plain)
            return [];
        let alt;
        try {
            if (isLidUser(plain))
                alt = await this.lidMapping?.getPNForLID(plain);
            else if (isPnUser(plain))
                alt = await this.lidMapping?.getLIDForPN(plain);
        }
        catch (err) {
            this.logger?.debug({ err, jid }, 'LID/PN lookup for message secret delete failed');
        }
        const altPlain = alt ? toPlainJid(alt) : '';
        return altPlain && altPlain !== plain ? [plain, altPlain] : [plain];
    }
    /** Ids in memory, queued or in the key store that match */
    async findIds(match) {
        const ids = new Set();
        for (const id of this.recent.keys())
            if (match(id))
                ids.add(id);
        for (const id of this.pending.keys())
            if (match(id))
                ids.add(id);
        if (this.keys.listIds) {
            for await (const id of this.keys.listIds('message-secret'))
                if (match(id))
                    ids.add(id);
        }
        else {
            this.logger?.debug('key store has no listIds, only message secrets in memory are deleted');
        }
        return [...ids];
    }
    async read(ids) {
        const out = {};
        for (let i = 0; i < ids.length; i += WRITE_CHUNK_SIZE) {
            const chunk = ids.slice(i, i + WRITE_CHUNK_SIZE);
            const stored = await this.keys.get('message-secret', chunk);
            for (const id of chunk)
                out[id] = this.pending.get(id) ?? stored[id] ?? this.recent.get(id);
        }
        return out;
    }
    /** Delete records now. Ids whose delete failed or was not attempted are kept for a retry */
    async deleteNow(ids) {
        if (!ids.length)
            return;
        this.deletes++;
        for (const id of ids) {
            this.recent.delete(id);
            this.pending.delete(id);
            this.inFlight.delete(id);
            this.failedDeletes.delete(id);
        }
        for (let i = 0; i < ids.length; i += WRITE_CHUNK_SIZE) {
            const chunk = Object.fromEntries(ids.slice(i, i + WRITE_CHUNK_SIZE).map(id => [id, null]));
            try {
                await this.keys.set({ 'message-secret': chunk });
            }
            catch (err) {
                // skip ids a newer record replaced meanwhile, the write of that record wins
                for (const id of ids.slice(i)) {
                    if (!this.recent.has(id) && !this.pending.has(id))
                        this.failedDeletes.add(id);
                }
                this.scheduleRetry();
                throw err;
            }
        }
        this.logger?.debug({ count: ids.length }, 'deleted message secrets');
    }
    /** Delete records in the background. Never throws */
    drop(ids) {
        this.deletes++;
        for (const id of ids) {
            this.recent.delete(id);
            this.pending.delete(id);
            this.inFlight.delete(id);
        }
        void this.runDetached(() => this.serial(() => 
        // an id stored again since the drop holds a newer record, which is kept
        this.deleteNow(ids.filter(id => !this.recent.has(id) && !this.pending.has(id))).catch(err => this.logger?.warn({ err }, 'failed to delete expired message secrets'))));
    }
    serial(task) {
        const run = this.writes.then(task, task);
        this.writes = run.then(() => undefined, () => undefined);
        return run;
    }
    scheduleRetry() {
        if (this.closed || this.retryTimer)
            return;
        const delay = this.retryDelayMs;
        this.retryDelayMs = Math.min(delay * 2, RETRY_MAX_MS);
        this.retryTimer = setTimeout(() => this.runDetached(() => {
            this.retryTimer = undefined;
            void this.flush();
        }), delay);
        this.retryTimer.unref?.();
    }
    scheduleFlush() {
        if (this.flushScheduled)
            return;
        this.flushScheduled = true;
        setImmediate(() => this.runDetached(() => {
            this.flushScheduled = false;
            void this.flush();
        }));
    }
}
