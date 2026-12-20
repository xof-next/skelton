import type { AIMessage, AIOptions, AIProvider } from './ai-plugin.js';
export type OpenAIProviderConfig = {
    apiKey: string;
    model?: string;
    baseURL?: string;
};
export declare class OpenAIProvider implements AIProvider {
    readonly name = "openai";
    private readonly apiKey;
    private readonly model;
    private readonly baseURL;
    constructor(config: OpenAIProviderConfig);
    private body;
    private request;
    generate(messages: AIMessage[], options?: AIOptions): Promise<string>;
    generateStream(messages: AIMessage[], options?: AIOptions): AsyncIterable<string>;
}
