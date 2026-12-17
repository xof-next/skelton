import type { AIProvider } from './ai-plugin.js';
export type GeminiProviderConfig = {
    apiKey: string;
    model?: string;
};
export declare class GeminiProvider implements AIProvider {
    name: string;
    private apiKey;
    private model;
    constructor(config: GeminiProviderConfig);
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
//# sourceMappingURL=gemini.d.ts.map