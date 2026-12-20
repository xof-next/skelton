import type { AIMessage, AIOptions, AIProvider } from './ai-plugin.js';
export type AnthropicProviderConfig = {
    apiKey: string;
    model?: string;
};
export declare class AnthropicProvider implements AIProvider {
    readonly name = "anthropic";
    private readonly apiKey;
    private readonly model;
    constructor(config: AnthropicProviderConfig);
    private request;
    generate(messages: AIMessage[], options?: AIOptions): Promise<string>;
    generateStream(messages: AIMessage[], options?: AIOptions): AsyncIterable<string>;
}