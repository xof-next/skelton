import type { BinaryNode } from '../WABinary.js';
export type WACallUpdateType = 'offer' | 'ringing' | 'preaccept' | 'transport' | 'relaylatency' | 'timeout' | 'reject' | 'accept' | 'terminate';
export type WACallEvent = {
    chatId: string;
    from: string;
    callerPn?: string;
    isGroup?: boolean;
    groupJid?: string;
    id: string;
    date: Date;
    isVideo?: boolean;
    status: WACallUpdateType;
    offline: boolean;
    latencyMs?: number;
};






export type CallStanzaAck = 'baileys' | 'handled';
export type CallStanzaDecision = {
    ack: CallStanzaAck;
};















export type CallStanzaHandler = (node: BinaryNode) => CallStanzaDecision | undefined | void | Promise<CallStanzaDecision | undefined | void>;
