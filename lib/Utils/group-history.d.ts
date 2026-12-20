import { proto } from '../../WAProto/index.js';
import type { PollAddOptionMessage, WAMessage } from '../Types';
import type { BinaryNode } from '../WABinary';
import { type MediaDownloadOptions } from './messages-media';
 
export declare const GROUP_HISTORY_MIMETYPE = "application/protobuf";
 
export declare const GROUP_HISTORY_MESSAGE_COUNT_LIMIT = 100;
 
export declare const GROUP_HISTORY_TIME_LIMIT_SECONDS: number;
 
export declare const GROUP_HISTORY_RECEIVER_TIME_LIMIT_SECONDS: number;
 
export declare const GROUP_HISTORY_BUNDLE_TIME_LIMIT_SECONDS: number;




export declare const GROUP_HISTORY_MAX_DOWNLOAD_BYTES: number;




export declare const GROUP_HISTORY_MAX_RECORDS = 5000;
 
export declare const GROUP_HISTORY_MAX_INFLATED_BYTES: number;
 
 
export type GroupHistoryMessage = proto.IWebMessageInfo & {
    pollAddOption?: PollAddOptionMessage;
};
export type GroupHistoryAssociatedMessageList = {
    messages: GroupHistoryMessage[];
    parentMessage?: proto.IMessageKey;
    associationType?: proto.MessageAssociation.AssociationType;
};




export type GroupHistory = {
     
    messages: proto.IWebMessageInfo[];
    uncountedAssociatedMessageLists?: GroupHistoryAssociatedMessageList[];
    commentMessages?: proto.IWebMessageInfo[];
     
    outOfWindowPinnedMessages?: proto.IWebMessageInfo[];
    themeMessage?: proto.IWebMessageInfo;
};
export declare const encodePollAddOptionMessage: ({ pollCreationMessageKey, addOption, metadata }: PollAddOptionMessage) => any;
export declare const decodePollAddOptionMessage: (bytes: Uint8Array) => PollAddOptionMessage;
 
export declare const encodeGroupHistory: (history: GroupHistory) => Uint8Array;
 
export declare const decodeGroupHistory: (bytes: Uint8Array) => GroupHistory;
 
export declare const compressGroupHistory: (bytes: Uint8Array) => any;
export declare const decompressGroupHistory: (bytes: Uint8Array, maxOutputLength?: number) => any;





export declare const isExpiredDisappearingMessage: (msg: Pick<WAMessage, "message" | "messageTimestamp" | "ephemeralDuration" | "ephemeralStartTimestamp" | "keepInChat">, now: number) => boolean;
export declare const isGroupHistoryShareableMessage: (msg: Pick<WAMessage, "message" | "messageStubType"> & Partial<Pick<WAMessage, "isGroupStatus" | "statusKind">>) => boolean;
export type SelectGroupHistoryOptions = {
     
    now?: number;
     
    limit?: number;
     
    timeLimitSeconds?: number;
};





export declare const selectGroupHistoryMessages: (groupJid: string, messages: WAMessage[], { now, limit, timeLimitSeconds }?: SelectGroupHistoryOptions) => WAMessage[];
 
export declare const GROUP_HISTORY_PIN_LIMIT = 1;







export declare const selectOutOfWindowPinnedMessages: (groupJid: string, pinned: WAMessage[], inWindow: WAMessage[], { now, timeLimitSeconds, limit }?: Omit<SelectGroupHistoryOptions, "limit"> & {
    limit?: number;
}) => WAMessage[];





export declare const buildPollAddOptionLists: (shared: WAMessage[], pollAddOptions: WAMessage[], now?: number) => GroupHistoryAssociatedMessageList[];





export declare const toGroupHistoryWebMessageInfo: (msg: WAMessage) => proto.IWebMessageInfo;
 
export declare const validateMessageHistoryBundle: (bundle: proto.Message.IMessageHistoryBundle) => void;
 
export declare const validateMessageHistoryMetadata: (metadata: proto.Message.IMessageHistoryMetadata | null | undefined) => void;
 
export declare const isGroupHistoryReceiver: (metadata: proto.Message.IMessageHistoryMetadata | null | undefined, meIds: (string | undefined | null)[]) => boolean;
 
export declare const downloadGroupHistoryBundle: (bundle: proto.Message.IMessageHistoryBundle, opts?: MediaDownloadOptions) => Promise<GroupHistory>;
export type ProcessGroupHistoryOptions = {
     
    meId: string;
     
    meLid?: string;
     
    now?: number;
};










export declare const processGroupHistoryBundle: (bundleMessage: Pick<WAMessage, "key" | "participant">, history: GroupHistory, { meId, meLid, now }: ProcessGroupHistoryOptions) => WAMessage[];
 
export type GroupHistoryReportingToken = {
     
    stanzaId: string;
     
    reportingToken?: Uint8Array;
    version?: number;
};






export declare const generateGroupHistoryReportingTokens: (encodedHistory: Uint8Array, bundleMessageSecret: Uint8Array, senderJid: string, groupJid: string) => GroupHistoryReportingToken[];
 
export declare const buildGroupHistoryReportingNode: (tokens: GroupHistoryReportingToken[]) => BinaryNode | undefined;
