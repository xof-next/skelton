import { proto } from '../../WAProto/index.js';
import type { WAMessageKey } from '../Types';
import { type BinaryNode } from '../WABinary';
 
export declare const SCHEDULED_MESSAGE_RETENTION_SECONDS: number;
 
export type ScheduledMessageMeta = {
     
    scheduledTimestamp: number;
    revealKeyId: string;
     
    revealKey?: Uint8Array;
};




export declare const parseScheduledMessageMeta: (stanza: BinaryNode) => ScheduledMessageMeta | undefined;
 
export declare const decodeScheduledMessageRevealKey: (rk: string) => Uint8Array | undefined;











export declare const decryptConditionalRevealMessage: (message: proto.Message.IConditionalRevealMessage, revealKey: Uint8Array, outerMessageSecret?: Uint8Array | null) => proto.IMessage;
 
export type PendingScheduledMessage = {
    key: WAMessageKey;
    pushName?: string | null;
    verifiedBizName?: string | null;
     
    encIv: string;
     
    encPayload: string;
     
    outerMessageSecret?: string;
     
    revealKey?: string;
    scheduledTimestamp: number;
};
export declare const pendingScheduledMessageCacheKey: (revealKeyId: string) => string;
export declare const orphanRevealKeyCacheKey: (revealKeyId: string) => string;
 
export declare const sentScheduledMessageCacheKey: (chatJid: string, messageId: string) => string;
 
export declare const cancelledScheduledMessageCacheKey: (revealKeyId: string) => string;
 
export declare const SCHEDULED_MESSAGE_LIMIT_NACK_CODE = 419;





export declare const getUnschedulableReason: (message: proto.IMessage | null | undefined) => string | undefined;






export declare const encryptScheduledMessage: (message: proto.IMessage) => {
    revealKey: Uint8Array<any>;
    revealKeyId: any;
    encIv: Uint8Array<any>;
    encPayload: Uint8Array<any>;
    messageSecret: Uint8Array<any>;
    wrapped: proto.IMessage;
};





export declare const buildScheduledMessageMetaNode: (revealKeyId: string, schedule?: {
    scheduledTimestamp: number;
    revealKey: Uint8Array;
}) => BinaryNode;
