import type { proto } from '../WAProto/index.js';
import type { WALocationMessage, WAMediaUpload } from './Message';




export type InteractiveHeader = {
    title?: string;
    subtitle?: string;
     
    jpegThumbnail?: Uint8Array;
    image?: WAMediaUpload;
    video?: WAMediaUpload;
    document?: WAMediaUpload;
     
    mimetype?: string;
     
    fileName?: string;
     
    location?: WALocationMessage;
};
 
export type NativeFlowListRow = {
    id: string;
    title: string;
    description?: string;
    header?: string;
};
export type NativeFlowListSection = {
    title?: string;
    highlightLabel?: string;
    rows: NativeFlowListRow[];
};









export type NativeFlowButton = {
    type: 'quick_reply';
    id: string;
    text: string;
} | {
    type: 'cta_url';
    text: string;
    url: string;
    merchantUrl?: string;
} | {
    type: 'cta_call';
    text: string;
    phoneNumber: string;
} | {
    type: 'cta_copy';
    text: string;
    code: string;
}
 
 | {
    type: 'single_select';
    title: string;
    sections: NativeFlowListSection[];
}
 
 | {
    type: 'send_location';
    text?: string;
} | {
    name: string;
    buttonParamsJson?: string;
    params?: Record<string, unknown>;
};
export type NativeFlowOptions = {
    buttons: NativeFlowButton[];
    messageParamsJson?: string;
     
    messageVersion?: number;
};
 
export type InteractiveCarouselCard = {
    header: InteractiveHeader;
    body?: string;
    footer?: string;
    buttons: NativeFlowButton[];
};
export type InteractiveCarouselOptions = {
    cards: InteractiveCarouselCard[];
    cardType?: proto.Message.InteractiveMessage.CarouselMessage.CarouselCardType;
     
    messageVersion?: number;
};



















export type InteractiveMessageOptions = {
    body?: string;
    footer?: string;
    header?: InteractiveHeader;
    nativeFlow?: NativeFlowOptions;
    carousel?: InteractiveCarouselOptions;
};




export type ButtonsHeader = Omit<InteractiveHeader, 'subtitle' | 'jpegThumbnail'>;
export type ReplyButtonsOptions = {
     
    body: string;
    footer?: string;
    header?: ButtonsHeader;
    buttons: ReplyButton[];
};
export type TemplateOptions = {
     
    body: string;
    footer?: string;
    header?: ButtonsHeader;
    buttons: TemplateButton[];
    templateId?: string;
};
export type ListOptions = {
     
    body: string;
     
    buttonText: string;
    sections: ListSection[];
    title?: string;
    footer?: string;
};
 
export type ReplyButton = {
    id: string;
    text: string;
} | proto.Message.ButtonsMessage.IButton;
 
export type TemplateButton = {
    type: 'quick_reply';
    id: string;
    text: string;
} | {
    type: 'url';
    text: string;
    url: string;
} | {
    type: 'call';
    text: string;
    phoneNumber: string;
} | proto.IHydratedTemplateButton;
 
export type ListRow = {
    id: string;
    title: string;
    description?: string;
} | proto.Message.ListMessage.IRow;
export type ListSection = {
    title?: string;
    rows: ListRow[];
};
 
export type NativeFlowResponseOptions = {
     
    name: string;
     
    params?: Record<string, unknown>;
    paramsJson?: string;
     
    version?: number;
     
    body?: string;
};
type InteractiveResponseBase = {
     
    quotedId?: string;
     
    quotedParticipant?: string;
};
 
export type InteractiveResponse = InteractiveResponseBase & ({
     
    type: 'buttons';
    id: string;
    text: string;
} | {
     
    type: 'template';
    id: string;
    text: string;
    index: number;
    carouselCardIndex?: number;
} | {
     
    type: 'list';
    id: string;
    title: string;
    description?: string;
} | {
     
    type: 'native_flow';
    name: string;
    version?: number;
    paramsJson?: string;
     
    params?: unknown;
     
    id?: string;
    text: string;
});
export {};
