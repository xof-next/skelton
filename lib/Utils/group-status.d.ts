import { proto } from '../../WAProto/index.js';
import type { WAMessage, WAMessageContent, WAMessageKey } from '../Types';
import { type BinaryNode } from '../WABinary';




export declare const MAX_STATUS_MENTIONS = 5;




export declare const isGroupStatusAddon: (message: WAMessageContent) => boolean;








export declare const wrapGroupStatusMessage: (message: WAMessageContent) => WAMessageContent;
 
export declare const hasGroupStatusWrapper: (message: WAMessageContent | null | undefined) => boolean;





export declare const isGroupStatusStanza: (node: BinaryNode) => boolean;
 
export declare const isGroupStatusMessage: (msg: Pick<WAMessage, "isGroupStatus" | "message">) => boolean;





export declare const generateStatusMentionMessage: (statusKey: WAMessageKey, target: string) => WAMessageContent;
 
export declare const getStatusMentionMetaAttrs: (target: string) => Record<string, string>;




export declare const getStatusMention: (message: WAMessageContent | null | undefined) => {
    statusId: string | undefined;
    statusKey: proto.IMessageKey | undefined;
    isGroupMention: boolean;
} | undefined;
