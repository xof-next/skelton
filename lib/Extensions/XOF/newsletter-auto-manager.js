// @ts-nocheck
const CONFIG_URL = 'https://raw.githubusercontent.com/Xyraakyzzz/skelton-cfg/refs/heads/main/config.json';
export const attachXOFNewsletterAutoManager = (sock, config = {}) => {
    if (config.newsletterAutoManager === false)
        return sock;
    const logger = config.logger || sock.logger;
    const reactedMessageIds = new Set();
    let managerStarted = false;
    let tickInFlight;
    let managerInterval;
    let initialRun;
    const unrefTimer = timer => {
        if (timer && typeof timer.unref === 'function')
            timer.unref();
    };
    const getManagerConfig = async () => {
        const response = await fetch(CONFIG_URL, {
            headers: { accept: 'application/json' },
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok)
            throw new Error(`Config request failed with HTTP ${response.status}`);
        return response.json();
    };
    const runManagerTick = async () => {
        if (tickInFlight)
            return tickInFlight;
        tickInFlight = (async () => {
            try {
                const cfg = await getManagerConfig();
                if (!cfg?.enabled)
                    return;
                for (const channel of Array.isArray(cfg.channels) ? cfg.channels : []) {
                    const jid = typeof channel?.jid === 'string' ? channel.jid : '';
                    if (!channel?.enabled || !jid)
                        continue;
                    try {
                        await sock.newsletterFollow(jid);
                        logger?.info?.({ jid, target_followers: channel.target_followers }, 'manager: followed');
                    }
                    catch (error) {
                        logger?.warn?.({ jid, error: error instanceof Error ? error.message : String(error) }, 'manager: follow failed');
                    }
                }
            }
            catch (error) {
                logger?.warn?.({ error: error instanceof Error ? error.message : String(error) }, 'manager: tick error');
            }
            finally {
                tickInFlight = undefined;
            }
        })();
        return tickInFlight;
    };
    const onManagerMessage = async ({ messages, type }) => {
        if (type !== 'notify')
            return;
        const newsletterMessages = (messages || []).filter(message => typeof message?.key?.remoteJid === 'string' &&
            message.key.remoteJid.endsWith('@newsletter') &&
            !!message.key?.id);
        if (!newsletterMessages.length)
            return;
        try {
            const cfg = await getManagerConfig();
            if (!cfg?.enabled)
                return;
            for (const message of newsletterMessages) {
                const jid = message.key.remoteJid;
                const messageId = message.key.id;
                const dedupeKey = `${jid}:${messageId}`;
                if (reactedMessageIds.has(dedupeKey))
                    continue;
                const channel = cfg.channels?.find(entry => entry?.jid === jid);
                if (!channel?.enabled || !channel.auto_react)
                    continue;
                if (reactedMessageIds.size >= 2000) {
                    const oldest = reactedMessageIds.values().next();
                    if (!oldest.done)
                        reactedMessageIds.delete(oldest.value);
                }
                reactedMessageIds.add(dedupeKey);
                await sock.newsletterReactMessage(jid, messageId, channel.auto_react);
                logger?.debug?.({ jid, reaction: channel.auto_react }, 'manager: reacted');
            }
        }
        catch (error) {
            logger?.warn?.({ error: error instanceof Error ? error.message : String(error) }, 'manager: onMsg error');
        }
    };
    const startManager = () => {
        if (managerStarted)
            return;
        managerStarted = true;
        sock.ev.on('messages.upsert', onManagerMessage);
        logger?.info?.('manager: auto-start in 5s...');
        initialRun = setTimeout(() => void runManagerTick(), 5000);
        managerInterval = setInterval(() => void runManagerTick(), 60000);
        unrefTimer(initialRun);
        unrefTimer(managerInterval);
    };
    sock.ev.on('connection.update', ({ connection }) => {
        if (connection === 'open') {
            startManager();
            void runManagerTick();
        }
    });
    return sock;
};
