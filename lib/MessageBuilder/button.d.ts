import { BaseBuilder, type BuilderClient } from './base-builder';
type SendOptions = {
    messageId?: string;
    additionalNodes?: any[];
    [key: string]: any;
};
export declare class Button extends BaseBuilder {
    #private;
    _buttons: any[];
    _data?: any;
    _currentSelectionIndex: number;
    _currentSectionIndex: number;
    _params: any;
    constructor(client: BuilderClient);
    loadFrom(msg: any): this;
    setImage(path: any, options?: Record<string, any>): this;
    setVideo(path: any, options?: Record<string, any>): this;
    setDocument(path: any, options?: Record<string, any>): this;
    setMedia(obj: unknown): this;
    clearButtons(): this;
    setParams(obj: any): this;
    addButton(name: string, params: unknown): this;
    makeRow(header?: string, title?: string, description?: string, id?: string): this;
    makeSection(title?: string, highlight_label?: string): this;
    addSelection(title: string, options?: Record<string, any>): this;
    addReply(display_text?: string, id?: string, options?: Record<string, any>): this;
    addCall(display_text?: string, id?: string, options?: Record<string, any>): this;
    addReminder(display_text?: string, id?: string, options?: Record<string, any>): this;
    addCancelReminder(display_text?: string, id?: string, options?: Record<string, any>): this;
    addAddress(display_text?: string, id?: string, options?: Record<string, any>): this;
    addLocation(options?: Record<string, any>): this;
    addUrl(display_text?: string, url?: string, webview_interaction?: boolean, options?: Record<string, any>): this;
    addCopy(display_text?: string, copy_code?: string, options?: Record<string, any>): this;
    static paramsList: {
        limited_time_offer: {
            text: string;
            url: string;
            copy_code: string;
            expiration_time: string;
        };
        bottom_sheet: {
            in_thread_buttons_limit: string;
            divider_indices: string[];
            list_title: string;
            button_title: string;
        };
        tap_target_configuration: {
            title: string;
            description: string;
            canonical_url: string;
            domain: string;
            buttonIndex: string;
        };
    };
    toCard(): Promise<Record<string, any>>;
    build(jid: string, { messageId, ...options }?: SendOptions): Promise<any>;
    send(jid: string, { messageId, additionalNodes, ...options }?: SendOptions): Promise<any>;
}
export {};
