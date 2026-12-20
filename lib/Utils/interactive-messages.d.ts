import { proto } from '../../WAProto/index.js';
import type { InteractiveMessageOptions, InteractiveResponse, ListOptions, ListSection, NativeFlowButton, NativeFlowResponseOptions, ReplyButton, ReplyButtonsOptions, TemplateButton, TemplateOptions, WAMediaUpload, WAMessage, WAMessageContent } from '../Types';
import type { BinaryNode } from '../WABinary';
import type { ILogger } from './logger';
 
export type InteractiveMediaPreparer = (media: {
    image: WAMediaUpload;
} | {
    video: WAMediaUpload;
} | {
    document: WAMediaUpload;
    mimetype: string;
    fileName?: string;
}) => Promise<WAMessageContent>;
 
export declare const buildNativeFlowButton: (button: NativeFlowButton) => proto.Message.InteractiveMessage.NativeFlowMessage.INativeFlowButton;
 
export declare const buildInteractiveMessage: (options: InteractiveMessageOptions, prepareMedia: InteractiveMediaPreparer, logger?: ILogger) => Promise<proto.Message.IInteractiveMessage>;





export declare const replyButtonsToInteractive: (options: ReplyButtonsOptions) => InteractiveMessageOptions;




export declare const buildButtonsMessage: (options: ReplyButtonsOptions, prepareMedia: InteractiveMediaPreparer) => Promise<proto.Message.IButtonsMessage>;



export declare const buildReplyButtons: (buttons: ReplyButton[]) => proto.Message.ButtonsMessage.IButton[];
 
export declare const buildTemplateMessage: (options: TemplateOptions, prepareMedia: InteractiveMediaPreparer) => Promise<proto.Message.ITemplateMessage>;
 
export declare const buildListMessage: (options: ListOptions) => proto.Message.IListMessage;
 
export declare const buildTemplateButtons: (buttons: TemplateButton[]) => proto.IHydratedTemplateButton[];
 
export declare const buildListSections: (sections: ListSection[]) => proto.Message.ListMessage.ISection[];
 
export declare const buildNativeFlowResponse: (options: NativeFlowResponseOptions) => proto.Message.IInteractiveResponseMessage;





export declare const getNativeFlowName: (content: WAMessageContent | null | undefined) => string | undefined;












export declare const getBizNodeForMessage: (message: WAMessageContent | null | undefined) => BinaryNode | undefined;





export declare const getInteractiveResponse: (message: WAMessage | proto.IWebMessageInfo | WAMessageContent | null | undefined) => InteractiveResponse | undefined;
