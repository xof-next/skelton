import { BaseBuilder, type BuilderClient } from './base-builder';
type SendOptions = {
    messageId?: string;
    additionalNodes?: any[];
    [key: string]: any;
};
export declare class ButtonV2 extends BaseBuilder {
    #private;
    _image?: any;
    _data?: any;
    _buttons: any[];
    constructor(client: BuilderClient);
    loadFrom(msg: any): this;
    addButton(displayText?: string, buttonId?: string): this;
    addRawButton(obj: unknown): this;
    setRawThumbnail(thumbnail: string): this;
    setThumbnail(path: any): this;
    setMedia(obj: unknown): this;
    build(jid: string, { messageId, ...options }?: SendOptions): Promise<any>;
    send(jid: string, { messageId, additionalNodes, ...options }?: SendOptions): Promise<any>;
}
export {};
