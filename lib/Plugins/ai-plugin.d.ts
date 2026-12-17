import type { WASocket } from '../index.js';
export interface AIProvider {
    name: string;
    generate(messages: {
        role: string;
        content: string;
    }[], opts?: {
        system?: string;
        temperature?: number;
    }): Promise<string>;
    generateStream?(messages: {
        role: string;
        content: string;
    }[], opts?: {
        system?: string;
    }): AsyncIterable<string>;
}
export declare class AIPlugin {
    private provider;
    constructor(provider: AIProvider);
    chat(messages: {
        role: string;
        content: string;
    }[], opts?: {
        temperature?: number;
    }): Promise<string>;
    sendAIResponse(sock: WASocket, jid: string, messages: {
        role: string;
        content: string;
    }[], opts?: {
        smart?: boolean;
    }): Promise<void>;
}
//# sourceMappingURL=ai-plugin.d.ts.map