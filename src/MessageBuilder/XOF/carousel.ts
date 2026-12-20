





import type { MessageGenerationOptionsFromContent } from '../../Types/index.js'
import { generateMessageIDV2 } from '../../Utils/generics'
import { generateWAMessageFromContent } from '../../Utils/messages'
import { BaseBuilder, type BuilderClient, withDefaultBizNode, builderContextInfo } from './base-builder'

type SendOptions = {
	messageId?: string
	additionalNodes?: any[]
	[key: string]: any
}

export class Carousel extends BaseBuilder {
	#client: BuilderClient

	_cards: any[] = []

	constructor(client: BuilderClient) {
		super()
		if (!client) {
			throw new Error('Socket is required')
		}

		this.#client = client
	}

	loadFrom(msg: any): this {
		if (!msg) {
			throw new Error('interactiveMessage needed')
		}

		if (!msg.interactiveMessage) {
			throw new Error('interactiveMessage not found')
		}

		const { interactiveMessage, ...extraPayload } = msg
		const iM = interactiveMessage
		const carousel = iM.carouselMessage || {}

		this._body = iM.body?.text || ''
		this._footer = iM.footer?.text || ''
		this._contextInfo = iM.contextInfo || {}
		this._extraPayload = extraPayload

		this._cards = Array.isArray(carousel.cards)
			? carousel.cards.map((card: any) => ({
					...card,
					header: {
						...(card.header || {}),
						hasMediaAttachment: !!card.header?.hasMediaAttachment,
						...(card.header?.imageMessage ? { imageMessage: card.header.imageMessage } : {}),
						...(card.header?.videoMessage ? { videoMessage: card.header.videoMessage } : {})
					},
					body: {
						text: card.body?.text || ''
					},
					footer: {
						text: card.footer?.text || ''
					},
					nativeFlowMessage: {
						...(card.nativeFlowMessage || {}),
						buttons: Array.isArray(card.nativeFlowMessage?.buttons)
							? card.nativeFlowMessage.buttons.map((button: any) => ({
									...button,
									buttonParamsJson:
										typeof button.buttonParamsJson === 'string' ? button.buttonParamsJson : JSON.stringify(button.buttonParamsJson || {})
								}))
							: [],
						messageParamsJson:
							typeof card.nativeFlowMessage?.messageParamsJson === 'string'
								? card.nativeFlowMessage.messageParamsJson
								: JSON.stringify(card.nativeFlowMessage?.messageParamsJson || {})
					}
				}))
			: []

		return this
	}

	addCard(card: any): this {
		const cards = Array.isArray(card) ? card : [card]
		const baseIndex = this._cards.length

		for (const [index, c] of cards.entries()) {
			if (!c?.header?.hasMediaAttachment) {
				throw new Error(`Card [${baseIndex + index}] must include an image or video in header`)
			}
		}

		this._cards.push(...cards)
		return this
	}

	build(jid: string, { messageId, ...options }: SendOptions = {}): any {
		return generateWAMessageFromContent(
			jid,
			{
				...this._extraPayload,
				interactiveMessage: {
					header: {
						hasMediaAttachment: false
					},
					body: { text: this._body },
					footer: { text: this._footer },
					contextInfo: builderContextInfo(this._contextInfo),
					carouselMessage: {
						cards: this._cards
					}
				}
			} as any,
			{ messageId: messageId || generateMessageIDV2(), ...options } as MessageGenerationOptionsFromContent
		)
	}

	async send(jid: string, { messageId, additionalNodes = [], ...options }: SendOptions = {}): Promise<any> {
		const msg = this.build(jid, { messageId, ...options })

		await this.#client.relayMessage(msg.key.remoteJid, msg.message, {
			messageId: msg.key.id,
			additionalNodes: withDefaultBizNode(
				{
					tag: 'biz',
					attrs: {},
					content: [
						{
							tag: 'interactive',
							attrs: { type: 'native_flow', v: '1' },
							content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
						}
					]
				},
				additionalNodes
			),
			...options
		})

		return msg
	}
}
