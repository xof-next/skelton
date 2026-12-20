import { Boom } from '@hapi/boom'
import type { AIMessage, AIOptions, AIProvider } from './ai-plugin.js'

export type AnthropicProviderConfig = { apiKey: string; model?: string }

export class AnthropicProvider implements AIProvider {
	readonly name = 'anthropic'
	private readonly apiKey: string
	private readonly model: string

	constructor(config: AnthropicProviderConfig) {
		this.apiKey = config.apiKey
		this.model = config.model ?? 'claude-sonnet-4-20250514'
	}

	private async request(messages: AIMessage[], options?: AIOptions, stream = false) {
		const system = options?.system ?? messages.filter(message => message.role === 'system').map(message => message.content).join('\n')
		const response = await fetch('https://api.anthropic.com/v1/messages', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-api-key': this.apiKey,
				'anthropic-version': '2023-06-01'
			},
			body: JSON.stringify({
				model: this.model,
				max_tokens: 4096,
				messages: messages.filter(message => message.role !== 'system').map(message => ({ role: message.role === 'assistant' ? 'assistant' : 'user', content: message.content })),
				...(system ? { system } : {}),
				...(options?.temperature !== undefined ? { temperature: options.temperature } : {}),
				...(stream ? { stream: true } : {})
			})
		})
		if (!response.ok) {
			const detail = await response.text().catch(() => 'unknown error')
			throw new Boom(`Anthropic API error: ${response.status} ${detail}`, { statusCode: response.status })
		}
		return response
	}

	async generate(messages: AIMessage[], options?: AIOptions): Promise<string> {
		const result = await (await this.request(messages, options)).json()
		return result.content?.map((part: { text?: string }) => part.text ?? '').join('') ?? ''
	}

	async *generateStream(messages: AIMessage[], options?: AIOptions): AsyncIterable<string> {
		const reader = (await this.request(messages, options, true)).body?.getReader()
		if (!reader) throw new Boom('No response body for streaming', { statusCode: 500 })
		const decoder = new TextDecoder()
		let buffer = ''
		try {
			while (true) {
				const { done, value } = await reader.read()
				if (done) break
				buffer += decoder.decode(value, { stream: true })
				const lines = buffer.split('\n')
				buffer = lines.pop() ?? ''
				for (const line of lines) {
					const trimmed = line.trim()
					if (!trimmed.startsWith('data: ')) continue
					try {
						const event = JSON.parse(trimmed.slice(6))
						if (event.type === 'content_block_delta' && event.delta?.text) yield event.delta.text
					} catch { /* Ignore non-JSON SSE frames. */ }
				}
			}
		} finally {
			await reader.cancel().catch(() => undefined)
		}
	}
}
