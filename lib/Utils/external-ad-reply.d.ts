import type { proto } from '../../WAProto/index.js';
import type { ExternalAdReplyShorthand } from '../Types';
type ExternalAdReplyInfo = proto.ContextInfo.IExternalAdReplyInfo;
 
export declare const AD_REPLY_MEDIA_NONE = 0;
export declare const AD_REPLY_MEDIA_IMAGE = 1;
export declare const AD_REPLY_MEDIA_VIDEO = 2;
 
export declare const AD_REPLY_DEFAULT_URL = "https://github.com/xof-next/skelton";
 
export declare const AD_REPLY_DEFAULT_TITLE = "@xof/skelton";





export declare const normalizeExternalAdReply: (input: ExternalAdReplyShorthand) => ExternalAdReplyInfo;




export declare const checkExternalAdReplyContext: (contextInfo: proto.IContextInfo) => string[];
export {};
