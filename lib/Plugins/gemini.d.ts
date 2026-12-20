import type { AIMessage, AIOptions, AIProvider } from './ai-plugin.js';
export type GeminiProviderConfig = {
    apiKey: string;
    model?: string;
};
export declare class GeminiProvider implements AIProvider {
    readonly name = "gemini";
    private readonly apiKey;
    private readonly model;
    constructor(config: GeminiProviderConfig);
    private body;
    private request;
    generate(messages: AIMessage[], options?: AIOptions): Promise<string>;
    generateStream(messages: AIMessage[], options?: AIOptions): AsyncIterable<string>;
}
