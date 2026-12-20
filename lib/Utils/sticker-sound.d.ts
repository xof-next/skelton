import type { WAMediaUpload, WAMessageContent } from '../Types';
 
export declare const canCarryStickerSound: (jid: string | undefined) => boolean;
 
export declare const readStickerSound: (sound: WAMediaUpload, opts?: RequestInit) => Promise<{
    audio: any;
    mimetype: string;
    seconds: number;
}>;
 
export declare const wrapSoundSticker: (content: WAMessageContent) => WAMessageContent;
