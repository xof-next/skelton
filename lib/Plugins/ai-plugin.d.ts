import type { WASocket } from '../index.js';
export type AIMessage = {
    role: string;
    content: string;
};
export type AIOptions = {
    system?: string;
    temperature?: number;
};
export type AISendOptions = AIOptions & {
    smart?: boolean;
    errorText?: string;
    onError?: (error: unknown) => void;
};
export interface AIProvider {
    name: string;
    generate(messages: AIMessage[], options?: AIOptions): Promise<string>;
    generateStream?(messages: AIMessage[], options?: AIOptions): AsyncIterable<string>;
}
export declare class AIPlugin {
    private readonly provider;
    constructor(provider: AIProvider);
    chat(messages: AIMessage[], options?: AIOptions): Promise<string>;
    sendAIResponse(sock: WASocket, jid: string, messages: AIMessage[], options?: AISendOptions): Promise<void>;
}
