import type { proto } from '../../WAProto/index.js';
import type { MessageContentGenerationOptions, StickerPackOptions } from '../Types';
 
export declare const MAX_STICKERS_PER_PACK = 60;
 
export declare const MAX_STICKER_PACK_EMOJIS: number;
 
export declare const MAX_STICKER_PACK_ENTRY_BYTES: number;
 
export declare const MAX_STICKER_PACK_SOURCE_BYTES: number;





export declare const buildStoredZip: (entries: {
    name: string;
    data: Buffer;
}[]) => any;
 
export declare const prepareStickerPackMessage: (pack: StickerPackOptions, options: MessageContentGenerationOptions) => Promise<proto.Message.IStickerPackMessage>;
