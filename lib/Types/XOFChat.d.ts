import type { proto } from '../../WAProto/index.js';
import type { AccountSettings } from './XOFAuth.js';
import type { QuickReplyAction } from './XOFBussines.js';
import type { BufferedEventData } from './XOFEvents.js';
import type { LabelActionBody } from './XOFLabel.js';
import type { ChatLabelAssociationActionBody } from './XOFLabelAssociation.js';
import type { MessageLabelAssociationActionBody } from './XOFLabelAssociation.js';
import type { MinimalMessage, WAMessageKey } from './XOFMessage.js';
 
export type WAPrivacyValue = 'all' | 'contacts' | 'contact_blacklist' | 'none';
export type WAPrivacyOnlineValue = 'all' | 'match_last_seen';
export type WAPrivacyGroupAddValue = 'all' | 'contacts' | 'contact_blacklist';
export type WAReadReceiptsValue = 'all' | 'none';
export type WAPrivacyCallValue = 'all' | 'known';
export type WAPrivacyMessagesValue = 'all' | 'contacts';
 
export type WAPresence = 'unavailable' | 'available' | 'composing' | 'recording' | 'paused';
export declare const ALL_WA_PATCH_NAMES: readonly ["critical_block", "critical_unblock_low", "regular_high", "regular_low", "regular"];
export type WAPatchName = (typeof ALL_WA_PATCH_NAMES)[number];
export interface PresenceData {
    lastKnownPresence: WAPresence;
    lastSeen?: number;
    groupOnlineCount?: number;
}
export type BotListInfo = {
    jid: string;
    personaId: string;
};
export type ChatMutation = {
    operation?: proto.SyncdMutation.SyncdOperation;
    syncAction: proto.ISyncActionData;
    index: string[];
};
export type WAPatchCreate = {
    syncAction: proto.ISyncActionValue;
    index: string[];
    type: WAPatchName;
    apiVersion: number;
    operation: proto.SyncdMutation.SyncdOperation;
};
export type Chat = proto.IConversation & {
     
    lastMessageRecvTimestamp?: number;
    



    groupHistoryToggle?: boolean;
};
export type ChatUpdate = Partial<Chat & {
    








    conditional: (bufferedData: BufferedEventData) => boolean | undefined;
     
    timestamp?: number;
}>;




export type LastMessageList = MinimalMessage[] | proto.SyncActionValue.ISyncActionMessageRange;
export type ChatModification = {
    archive: boolean;
    lastMessages: LastMessageList;
} | {
    pushNameSetting: string;
} | {
    pin: boolean;
} | {
     
    mute: number | null;
} | {
    clear: boolean;
    lastMessages: LastMessageList;
} | {
    deleteForMe: {
        deleteMedia: boolean;
        key: WAMessageKey;
        timestamp: number;
    };
} | {
    star: {
        messages: {
            id: string;
            fromMe?: boolean;
        }[];
        star: boolean;
    };
} | {
    markRead: boolean;
    lastMessages: LastMessageList;
} | {
    delete: true;
    lastMessages: LastMessageList;
} | {
    contact: proto.SyncActionValue.IContactAction | null;
} | {
    disableLinkPreviews: proto.SyncActionValue.IPrivacySettingDisableLinkPreviewsAction;
} | {
    chatAssignment: {
        agentId: string;
    };
} | {
    addLabel: LabelActionBody;
} | {
    addChatLabel: ChatLabelAssociationActionBody;
} | {
    removeChatLabel: ChatLabelAssociationActionBody;
} | {
    addMessageLabel: MessageLabelAssociationActionBody;
} | {
    removeMessageLabel: MessageLabelAssociationActionBody;
} | {
    quickReply: QuickReplyAction;
}
 
 | {
    groupHistoryToggle: boolean;
};
export type InitialReceivedChatsState = {
    [jid: string]: {
         
        lastMsgRecvTimestamp?: number;
         
        lastMsgTimestamp: number;
    };
};
export type InitialAppStateSyncOptions = {
    accountSettings: AccountSettings;
};
