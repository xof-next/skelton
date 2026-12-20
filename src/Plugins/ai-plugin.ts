import type { WASocket } from '../index.js'
import { buildRichMessageContent } from '../Utils/rich.js'
import { generateMessageIDV2 } from '../Utils/generics.js'

export type AIMessage = { role: string; content: string }
export type AIOptions = { system?: string; temperature?: number }
export type AISendOptions = AIOptions & {
	smart?: boolean
	 
	errorText?: string
	 
	onError?: (error: unknown) => void
}

export interface AIProvider {
	name: string
	generate(messages: AIMessage[], options?: AIOptions): Promise<string>
	generateStream?(messages: AIMessage[], options?: AIOptions): AsyncIterable<string>
}

export class AIPlugin {
	constructor(private readonly provider: AIProvider) {}

	chat(messages: AIMessage[], options?: AIOptions): Promise<string> {
		return this.provider.generate(messages, options)
	}

	async sendAIResponse(sock: WASocket, jid: string, messages: AIMessage[], options?: AISendOptions) {
		try {
			const response = await this.provider.generate(messages, {
				system: options?.system,
				temperature: options?.temperature
			})
			if (options?.smart) {
				try {
					await sock.relayMessage(jid, buildRichMessageContent(response, sock.user?.id), {
						messageId: generateMessageIDV2(sock.user?.id)
					})
					return
				} catch {
					
				}
			}
			await sock.sendMessage(jid, { text: response })
		} catch (error) {
			
			options?.onError?.(error)
			await sock.sendMessage(jid, { text: options?.errorText ?? 'The AI is unavailable right now. Please try again later.' })
		}
	}
}
