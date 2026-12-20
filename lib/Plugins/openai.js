import { Boom } from '@hapi/boom';
export class OpenAIProvider {
    name = 'openai';
    apiKey;
    model;
    baseURL;
    constructor(config) {
        this.apiKey = config.apiKey;
        this.model = config.model ?? 'gpt-4o';
        this.baseURL = (config.baseURL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    }
    body(messages, options, stream = false) {
        return {
            model: this.model,
            messages: [
                ...(options?.system ? [{ role: 'system', content: options.system }] : []),
                ...messages
            ],
            ...(options?.temperature !== undefined ? { temperature: options.temperature } : {}),
            ...(stream ? { stream: true } : {})
        };
    }
    async request(messages, options, stream = false) {
        const response = await fetch(`${this.baseURL}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
            body: JSON.stringify(this.body(messages, options, stream))
        });
        if (!response.ok) {
            const detail = await response.text().catch(() => 'unknown error');
            throw new Boom(`OpenAI API error: ${response.status} ${detail}`, { statusCode: response.status });
        }
        return response;
    }
    async generate(messages, options) {
        const result = await (await this.request(messages, options)).json();
        return result.choices?.[0]?.message?.content ?? '';
    }
    async *generateStream(messages, options) {
        const response = await this.request(messages, options, true);
        const reader = response.body?.getReader();
        if (!reader)
            throw new Boom('No response body for streaming', { statusCode: 500 });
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
                    const data = trimmed.slice(6);
                    if (data === '[DONE]')
                        return;
                    try {
                        const chunk = JSON.parse(data).choices?.[0]?.delta?.content;
                        if (typeof chunk === 'string' && chunk)
                            yield chunk;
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
