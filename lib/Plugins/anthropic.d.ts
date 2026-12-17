import type { AIProvider } from './ai-plugin.js';
export type AnthropicProviderConfig = {
    apiKey: string;
    model?: string;
};
export declare class AnthropicProvider implements AIProvider {
    name: string;
    private apiKey;
    private model;
    constructor(config: AnthropicProviderConfig);
    generate(messages: {
        role: string;
        content: string;
    }[], opts?: {
        system?: string;
        temperature?: number;
    }): Promise<string>;
    generateStream(messages: {
        role: string;
        content: string;
    }[], opts?: {
        system?: string;
    }): AsyncIterable<string>;
}
//# sourceMappingURL=anthropic.d.ts.map