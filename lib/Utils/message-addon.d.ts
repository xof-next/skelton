import type Long from 'long';
import { proto } from '../../WAProto/index.js';
import type { LIDMappingStore } from '../Signal/lid-mapping';
import type { WAMessageKey } from '../Types';
import type { ILogger } from './logger';
import { type AddonJidPair } from './message-secret-crypto';





export type MessageAddonKind = 'pollVote' | 'encReaction' | 'encComment' | 'eventResponse' | 'eventEdit' | 'messageEdit' | 'pollEdit' | 'pollAddOption' | 'botMessage';
export type MessageAddonFailureReason = 
 
'not-addon'
 
 | 'invalid-envelope'
 
 | 'parent-missing' | 'secret-missing' | 'secret-bad-length'
 
 | 'decrypt-failed'
 
 | 'decode-failed'
 
 | 'invalid-payload'
 
 | 'sender-mismatch'
 
 | 'outside-edit-window';
 
export declare const SECRET_ENC_TYPE: {
    readonly EVENT_EDIT: 1;
    readonly MESSAGE_EDIT: 2;
    readonly MESSAGE_SCHEDULE: 3;
    readonly POLL_EDIT: 4;
    readonly POLL_ADD_OPTION: 5;
};
 
export declare const MESSAGE_EDIT_WINDOW_SECONDS: number;
export type MessageAddonEnvelope = {
    kind: Exclude<MessageAddonKind, 'botMessage'>;
    targetKey?: proto.IMessageKey | null;
    encPayload?: Uint8Array | null;
    encIv?: Uint8Array | null;
};
 
export declare const getMessageAddonEnvelope: (message: proto.IMessage | null | undefined) => MessageAddonEnvelope | undefined;
export declare const getMessageAddonKind: (message: proto.IMessage | null | undefined) => "pollAddOption" | "pollVote" | "encReaction" | "encComment" | "eventResponse" | "eventEdit" | "messageEdit" | "pollEdit" | undefined;
 
export type StoredMessageSecret = Uint8Array | string | {
    type: 'Buffer';
    data: number[];
} | null | undefined;
export declare const toMessageSecretBytes: (secret: StoredMessageSecret) => Uint8Array | undefined;
 
export declare const getMessageSecret: (message: proto.IMessage | null | undefined) => Uint8Array | undefined;
export interface MessageAddonParent {
    messageSecret?: StoredMessageSecret;
     
    timestampS?: number;
}
export interface MessageAddonDeps {
     
    me: {
        id: string;
        lid?: string | null;
    };
     
    getParent: (key: WAMessageKey) => Promise<MessageAddonParent | undefined>;
    



    getStoredParent?: (key: WAMessageKey) => Promise<MessageAddonParent | undefined>;
    lidMapping?: Pick<LIDMappingStore, 'getLIDForPN' | 'getPNForLID'>;
    logger?: ILogger;
}
 
export declare const makeAddonParentLookup: (getMessage: (key: WAMessageKey) => Promise<proto.IMessage | undefined>) => (key: WAMessageKey) => Promise<MessageAddonParent | undefined>;
 
export interface BotMessageInput {
     
    ciphertext: Uint8Array;
     
    author: string;
     
    targetId: string;
     
    targetSenderJid?: string;
     
    targetChatJid?: string;
     
    editTargetId?: string;
     
    editType?: string;
}
export interface DecryptMessageAddonInput {
     
    key: WAMessageKey;
     
    message?: proto.IMessage | null;
     
    messageTimestamp?: number | Long | null;
     
    bot?: BotMessageInput;
}
export type DecryptedMessageAddon = {
    kind: 'pollVote';
    message: proto.Message.IPollVoteMessage;
} | {
    kind: 'encReaction';
    message: proto.Message.IReactionMessage;
} | {
    kind: 'eventResponse';
    message: proto.Message.IEventResponseMessage;
} | {
    kind: 'encComment' | 'eventEdit' | 'messageEdit' | 'pollEdit' | 'pollAddOption' | 'botMessage';
    message: proto.IMessage;
};
export type MessageAddonResult = (DecryptedMessageAddon & {
    ok: true;
     
    targetKey: WAMessageKey;
     
    usedJids: {
        original: string;
        addon: string;
    };
    plaintext: Uint8Array;
}) | {
    ok: false;
    kind?: MessageAddonKind;
    targetKey?: WAMessageKey;
    reason: MessageAddonFailureReason;
    error?: unknown;
};
 
export type AddonJidForms = {
    stored: string;
    lid?: string;
    pn?: string;
};






export declare const buildAddonJidCandidates: (original: AddonJidForms, addon: AddonJidForms) => AddonJidPair[];







export declare function decryptMessageAddon(input: DecryptMessageAddonInput, deps: MessageAddonDeps): Promise<MessageAddonResult>;
