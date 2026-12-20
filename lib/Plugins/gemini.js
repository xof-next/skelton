import { Boom } from '@hapi/boom';
export class GeminiProvider {
    name = 'gemini';
    apiKey;
    model;
    constructor(config) {
        this.apiKey = config.apiKey;
        this.model = config.model ?? 'gemini-2.0-flash';
    }
    body(messages, options) {
        const system = options?.system ?? messages.filter(message => message.role === 'system').map(message => message.content).join('\n');
        return {
            contents: messages.filter(message => message.role !== 'system').map(message => ({
                role: message.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: message.content }]
            })),
            ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
            generationConfig: options?.temperature !== undefined ? { temperature: options.temperature } : {}
        };
    }
    async request(messages, options, stream = false) {
        const action = stream ? 'streamGenerateContent' : 'generateContent';
        const query = stream ? '?alt=sse' : '';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:${action}${query}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
            body: JSON.stringify(this.body(messages, options))
        });
        if (!response.ok) {
            const detail = await response.text().catch(() => 'unknown error');
            throw new Boom(`Gemini API error: ${response.status} ${detail}`, { statusCode: response.status });
        }
        return response;
    }
    async generate(messages, options) {
        const result = await (await this.request(messages, options)).json();
        return result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
    }
    async *generateStream(messages, options) {
        const reader = (await this.request(messages, options, true)).body?.getReader();
        if (!reader) throw new Boom('No response body for streaming', { statusCode: 500 });
        const decoder = new TextDecoder();
        let buffer = '';
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed.startsWith('data: '))
                        continue;
                    try {
                        const parsed = JSON.parse(trimmed.slice(6));
                        const text = parsed.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
                        if (text)
                            yield text;
                    }
                    catch {}
                }
            }
        }
        finally {
            await reader.cancel().catch(() => undefined);
        }
    }
}
