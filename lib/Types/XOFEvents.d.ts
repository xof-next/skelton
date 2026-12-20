import type { Boom } from '@hapi/boom';
import { proto } from '../../WAProto/index.js';
import type { AuthenticationCreds, LIDMapping } from './XOFAuth.js';
import type { BusinessAgentUpdate, ChatAssignmentUpdate } from './BusinessAgent.js';
import type { WACallEvent } from './XOFCall.js';
import type { Chat, ChatUpdate, PresenceData } from './XOFChat.js';
import type { Contact } from './XOFContact.js';
import type { GroupMetadata, GroupParticipant, ParticipantAction, RequestJoinAction, RequestJoinMethod } from './XOFGroupMetadata.js';
import type { Label } from './XOFLabel.js';
import type { LabelAssociation } from './XOFLabelAssociation.js';
import type { MessageUpsertType, MessageUserReceiptUpdate, WAMessage, WAMessageKey, WAMessageUpdate } from './XOFMessage.js';
import type { ConnectionState, NewChatMessageCapInfo } from './XOFState.js';
export type BusinessEventMap = {
    'agent.update': BusinessAgentUpdate;
    'chat-assignment.update': ChatAssignmentUpdate;
};
export type BaileysEventMap = BusinessEventMap & {
     
    'connection.update': Partial<ConnectionState>;
     
    'creds.update': Partial<AuthenticationCreds>;
     
    'messaging-history.set': {
        chats: Chat[];
        contacts: Contact[];
        messages: WAMessage[];
        lidPnMappings?: LIDMapping[];
        isLatest?: boolean;
        progress?: number | null;
        syncType?: proto.HistorySync.HistorySyncType | null;
        pastParticipants?: proto.IPastParticipants[] | null;
        chunkOrder?: number | null;
        peerDataRequestSessionId?: string | null;
    };
     
    'messaging-history.status': {
         
        syncType: proto.HistorySync.HistorySyncType;
         
        status: 'complete' | 'paused';
        



        explicit: boolean;
    };
     
    'chats.upsert': Chat[];
     
    'chats.update': ChatUpdate[];
    'lid-mapping.update': LIDMapping;
     
    'chats.delete': string[];
     
    'presence.update': {
        id: string;
        presences: {
            [participant: string]: PresenceData;
        };
    };
    'contacts.upsert': Contact[];
    'contacts.update': Partial<Contact>[];
    'messages.delete': {
        keys: WAMessageKey[];
    } | {
        jid: string;
        all: true;
    };
    'messages.update': WAMessageUpdate[];
    'messages.media-update': {
        key: WAMessageKey;
        media?: {
            ciphertext: Uint8Array;
            iv: Uint8Array;
        };
        error?: Boom;
    }[];
    




    'messages.upsert': {
        messages: WAMessage[];
        type: MessageUpsertType;
        requestId?: string;
    };
     
    'messages.reaction': {
        key: WAMessageKey;
        reaction: proto.IReaction;
    }[];
    'message-receipt.update': MessageUserReceiptUpdate[];
    'groups.upsert': GroupMetadata[];
    'groups.update': Partial<GroupMetadata>[];
     
    'group-participants.update': {
        id: string;
        author: string;
        authorPn?: string;
        authorUsername?: string;
        participants: GroupParticipant[];
        action: ParticipantAction;
    };
    'group.join-request': {
        id: string;
        author: string;
        authorPn?: string;
        authorUsername?: string;
        participant: string;
        participantPn?: string;
        action: RequestJoinAction;
        method: RequestJoinMethod;
    };
    'group.member-tag.update': {
        groupId: string;
        participant: string;
        participantAlt?: string;
         
        label: string;
        messageTimestamp?: number;
    };
    'blocklist.set': {
        blocklist: string[];
    };
    'blocklist.update': {
        blocklist: string[];
        type: 'add' | 'remove';
    };
     
    call: WACallEvent[];
    'labels.edit': Label;
    'labels.association': {
        association: LabelAssociation;
        type: 'add' | 'remove';
    };
     
    'newsletter.reaction': {
        id: string;
        server_id: string;
        reaction: {
            code?: string;
            count?: number;
            removed?: boolean;
        };
    };
    'newsletter.view': {
        id: string;
        server_id: string;
        count: number;
    };
    'newsletter-participants.update': {
        id: string;
        author: string;
        user: string;
        new_role: string;
        action: string;
    };
    'newsletter-settings.update': {
        id: string;
        update: any;
    };
    'message-capping.update': NewChatMessageCapInfo;
     
    'chats.lock': {
        id: string;
        locked: boolean;
    };
    'settings.update': {
        setting: 'unarchiveChats';
        value: boolean;
    } | {
        setting: 'locale';
        value: string;
    } | {
        setting: 'disableLinkPreviews';
        value: proto.SyncActionValue.IPrivacySettingDisableLinkPreviewsAction;
    } | {
        setting: 'timeFormat';
        value: proto.SyncActionValue.ITimeFormatAction;
    } | {
        setting: 'privacySettingRelayAllCalls';
        value: proto.SyncActionValue.IPrivacySettingRelayAllCalls;
    } | {
        setting: 'statusPrivacy';
        value: proto.SyncActionValue.IStatusPrivacyAction;
    } | {
        setting: 'notificationActivitySetting';
        value: proto.SyncActionValue.NotificationActivitySettingAction.NotificationActivitySetting;
    } | {
        setting: 'channelsPersonalisedRecommendation';
        value: proto.SyncActionValue.IPrivacySettingChannelsPersonalisedRecommendationAction;
    };
};
export type BufferedEventData = {
    historySets: {
        chats: {
            [jid: string]: Chat;
        };
        contacts: {
            [jid: string]: Contact;
        };
        messages: {
            [uqId: string]: WAMessage;
        };
        empty: boolean;
        isLatest: boolean;
        progress?: number | null;
        syncType?: proto.HistorySync.HistorySyncType;
        pastParticipants?: proto.IPastParticipants[];
        chunkOrder?: number | null;
        peerDataRequestSessionId?: string;
    };
    chatUpserts: {
        [jid: string]: Chat;
    };
    chatUpdates: {
        [jid: string]: ChatUpdate;
    };
    chatDeletes: Set<string>;
    contactUpserts: {
        [jid: string]: Contact;
    };
    contactUpdates: {
        [jid: string]: Partial<Contact>;
    };
    messageUpserts: {
        [key: string]: {
            type: MessageUpsertType;
            message: WAMessage;
        };
    };
    messageUpdates: {
        [key: string]: WAMessageUpdate;
    };
    messageDeletes: {
        [key: string]: WAMessageKey;
    };
    messageReactions: {
        [key: string]: {
            key: WAMessageKey;
            reactions: proto.IReaction[];
        };
    };
    messageReceipts: {
        [key: string]: {
            key: WAMessageKey;
            userReceipt: proto.IUserReceipt[];
        };
    };
    groupUpdates: {
        [jid: string]: Partial<GroupMetadata>;
    };
};
export type BaileysEvent = keyof BaileysEventMap;
export interface BaileysEventEmitter<EventMap = BaileysEventMap> {
    on<T extends keyof EventMap>(event: T, listener: (arg: EventMap[T]) => void): void;
    off<T extends keyof EventMap>(event: T, listener: (arg: EventMap[T]) => void): void;
    removeAllListeners<T extends keyof EventMap>(event: T): void;
    emit<T extends keyof EventMap>(event: T, arg: EventMap[T]): boolean;
}




export type CoreEventMap = Omit<BaileysEventMap, keyof BusinessEventMap>;
 
export type CoreEventSink = Pick<BaileysEventEmitter<CoreEventMap>, 'emit'>;
 
export type SkeltonEventMap = BaileysEventMap;
export type SkeltonEvent = BaileysEvent;
export interface SkeltonEventEmitter extends BaileysEventEmitter<SkeltonEventMap> {
}
