import { Boom } from '@hapi/boom';
export class OpenAIProvider {
	constructor(config) {
		this.name = 'openai';
		this.apiKey = config.apiKey;
		this.model = config.model ?? 'gpt-4o';
		this.baseURL = config.baseURL ?? 'https://api.openai.com/v1';
	}
	async generate(messages, options) {
		const requestBody = {
			model: this.model,
			messages: [...(options?.system ? [{
				role: 'system',
				content: options.system
			}] : []), ...messages]
		};
		if(options?.temperature !== undefined) {
			requestBody.temperature = options.temperature;
		}
		const response = await fetch(`${this.baseURL}/chat/completions`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${this.apiKey}`
			},
			body: JSON.stringify(requestBody)
		});
		if(!response.ok) {
			const errorText = await response.text().catch(() => 'unknown error');
			throw new Boom(`OpenAI API error: ${response.status} ${errorText}`, {
				statusCode: response.status
			});
		}
		const result = await response.json();
		return result.choices[0]?.message?.content ?? '';
	}
	async * generateStream(messages, options) {
		const requestBody = {
			model: this.model,
			messages: [...(options?.system ? [{
				role: 'system',
				content: options.system
			}] : []), ...messages],
			stream: true
		};
		const response = await fetch(`${this.baseURL}/chat/completions`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${this.apiKey}`
			},
			body: JSON.stringify(requestBody)
		});
		if(!response.ok) {
			const errorText = await response.text().catch(() => 'unknown error');
			throw new Boom(`OpenAI API error: ${response.status} ${errorText}`, {
				statusCode: response.status
			});
		}
		const reader = response.body?.getReader();
		if(!reader) {
			throw new Boom('No response body for streaming', {
				statusCode: 500
			});
		}
		const decoder = new TextDecoder();
		let buffer = '';
		while(true) {
			const {
				done,
				value
			} = await reader.read();
			if(done) {
				break;
			}
			buffer += decoder.decode(value, {
				stream: true
			});
			const lines = buffer.split('\n');
			buffer = lines.pop() ?? '';
			for(const line of lines) {
				const trimmedLine = line.trim();
				if(!trimmedLine || !trimmedLine.startsWith('data: ')) {
					continue;
				}
				const data = trimmedLine.slice(6);
				if(data === '[DONE]') {
					return;
				}
				try {
					const event = JSON.parse(data);
					const content = event.choices[0]?.delta?.content;
					if(content) {
						yield content;
					}
				} catch {}
			}
		}
	}
}