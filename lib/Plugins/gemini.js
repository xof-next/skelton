import { Boom } from '@hapi/boom';
export class GeminiProvider {
	constructor(config) {
		this.name = 'gemini';
		this.apiKey = config.apiKey;
		this.model = config.model ?? 'gemini-2.0-flash';
	}
	async generate(messages, options) {
		const contents = messages.map(message => ({
			role: message.role === 'assistant' ? 'model' : 'user',
			parts: [{
				text: message.content
			}]
		}));
		const requestBody = {
			contents,
			generationConfig: {}
		};
		if(options?.system) {
			requestBody.systemInstruction = {
				parts: [{
					text: options.system
				}]
			};
		}
		if(options?.temperature !== undefined) {
			requestBody.generationConfig.temperature = options.temperature;
		}
		const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + this.model + ':generateContent?key=' + this.apiKey;
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(requestBody)
		});
		if(!response.ok) {
			const errorText = await response.text().catch(() => 'unknown error');
			throw new Boom('Gemini API error: ' + response.status + ' ' + errorText, {
				statusCode: response.status
			});
		}
		const result = await response.json();
		return (result.candidates?.[0]?.content?.parts?.[0]?.text ?? '');
	}
	async * generateStream(messages, options) {
		const contents = messages.map(message => ({
			role: message.role === 'assistant' ? 'model' : 'user',
			parts: [{
				text: message.content
			}]
		}));
		const requestBody = {
			contents,
			generationConfig: {}
		};
		if(options?.system) {
			requestBody.systemInstruction = {
				parts: [{
					text: options.system
				}]
			};
		}
		const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + this.model + ':streamGenerateContent?alt=sse&key=' + this.apiKey;
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(requestBody)
		});
		if(!response.ok) {
			const errorText = await response.text().catch(() => 'unknown error');
			throw new Boom('Gemini API error: ' + response.status + ' ' + errorText, {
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
				try {
					const event = JSON.parse(trimmedLine.slice(6));
					const text = event.candidates?.[0]?.content?.parts?.[0]?.text;
					if(text) {
						yield text;
					}
				} catch {}
			}
		}
	}
}