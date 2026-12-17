import { Boom } from '@hapi/boom';

export class AnthropicProvider {
    constructor(config) {
        this.name = 'anthropic';
        this.apiKey = config.apiKey;
        this.model = config.model ?? 'claude-sonnet-4-20250514';
    }

    async generate(messages, options) {
        const requestBody = {
            model: this.model,
            max_tokens: 4096,
            messages: messages.map(message => ({
                role: message.role,
                content: message.content
            }))
        };

        if (options?.system) {
            requestBody.system = options.system;
        }

        if (options?.temperature !== undefined) {
            requestBody.temperature = options.temperature;
        }

        const response = await fetch('https://api.anthropic.com/v1/messages',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify(requestBody)
            }
        );

        if (!response.ok) {
            const errorText = await response.text().catch(() => 'unknown error');
            throw new Boom(`Anthropic API error: ${response.status} ${errorText}`,
                {
                    statusCode: response.status
                }
            );
        }

        const result = await response.json();
        return result.content?.map(block => block.text).join('') ?? '';
    }

    async *generateStream(messages, options) {
        const requestBody = {
            model: this.model,
            max_tokens: 4096,
            stream: true,
            messages: messages.map(message => ({
                role: message.role,
                content: message.content
            }))
        };

        if (options?.system) {
            requestBody.system = options.system;
        }

        const response = await fetch('https://api.anthropic.com/v1/messages',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify(requestBody)
            }
        );

        if (!response.ok) {
            const errorText = await response.text().catch(() => 'unknown error');
            throw new Boom(`Anthropic API error: ${response.status} ${errorText}`,
                {
                    statusCode: response.status
                }
            );
        }
        const reader = response.body?.getReader();
        if (!reader) {
            throw new Boom('No response body for streaming', {
                statusCode: 500
            });
        }
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            buffer += decoder.decode(value, {
                stream: true
            });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
                const trimmedLine = line.trim();
                if (!trimmedLine || !trimmedLine.startsWith('data: ')) {
                    continue;
                }
                const data = trimmedLine.slice(6);
                try {
                    const event = JSON.parse(data);
                    if (event.type === 'content_block_delta' && event.delta?.text) {
                        yield event.delta.text;
                    }
                } catch {}
            }
        }
      }
    }
