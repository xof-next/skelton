import type { AIProvider } from './ai-plugin.js';
export type OpenAIProviderConfig = {
    apiKey: string;
    model?: string;
    baseURL?: string;
};
export declare class OpenAIProvider implements AIProvider {
    name: string;
    private apiKey;
    private model;
    private baseURL;
    constructor(config: OpenAIProviderConfig);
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
//# sourceMappingURL=openai.d.ts.map