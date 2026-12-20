import { BaseBuilder, type BuilderClient } from './base-builder';
type SendOptions = {
    messageId?: string;
    additionalNodes?: any[];
    [key: string]: any;
};
export declare class Carousel extends BaseBuilder {
    #private;
    _cards: any[];
    constructor(client: BuilderClient);
    loadFrom(msg: any): this;
    addCard(card: any): this;
    build(jid: string, { messageId, ...options }?: SendOptions): any;
    send(jid: string, { messageId, additionalNodes, ...options }?: SendOptions): Promise<any>;
}
export {};
