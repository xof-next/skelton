





import { randomUUID } from 'crypto'
import type { MessageGenerationOptionsFromContent } from '../../Types/index.js'
import { generateMessageIDV2 } from '../../Utils/generics'
import { generateWAMessageFromContent } from '../../Utils/messages'
import { BaseBuilder, type BuilderClient, withDefaultBizNode, builderContextInfo } from './base-builder'
import { Toolkit } from './toolkit'

type SendOptions = {
	messageId?: string
	additionalNodes?: any[]
	[key: string]: any
}

 
const BUILT_KEYS = ['contentText', 'footerText', 'contextInfo', 'buttons', 'headerType', 'locationMessage', 'viewOnce']

export class ButtonV2 extends BaseBuilder {
	#client: BuilderClient

	declare _image?: any
	declare _data?: any
	_buttons: any[] = []

	constructor(client: BuilderClient) {
		super()
		if (!client) {
			throw new Error('Socket is required')
		}

		this.#client = client
	}

	loadFrom(msg: any): this {
		if (!msg) {
			throw new Error('buttonsMessage needed')
		}

		if (!msg.buttonsMessage) {
			throw new Error('buttonsMessage not found')
		}

		const { buttonsMessage, ...extraPayload } = msg
		const bM = buttonsMessage
		const location = bM.locationMessage || {}

		this._title = location.name || ''
		this._subtitle = location.address || ''
		this._body = bM.contentText || ''
		this._footer = bM.footerText || ''
		this._contextInfo = bM.contextInfo || {}
		this._extraPayload = extraPayload

		this._buttons = Array.isArray(bM.buttons)
			? bM.buttons.map((button: any) => ({
					...button,
					...(button.nativeFlowInfo
						? {
								nativeFlowInfo: {
									...button.nativeFlowInfo,
									paramsJson:
										typeof button.nativeFlowInfo.paramsJson === 'string'
											? button.nativeFlowInfo.paramsJson
											: JSON.stringify(button.nativeFlowInfo.paramsJson || {})
								}
							}
						: {})
				}))
			: []

		this._image = location.jpegThumbnail || undefined

		if (!this._image && bM.locationMessage) {
			this._image = undefined
		}

		if (!bM.locationMessage && bM.headerType === 6) {
			this._image = undefined
		}

		this._data = Object.keys(bM).reduce((data: Record<string, any>, key) => {
			if (!BUILT_KEYS.includes(key)) {
				data[key] = bM[key]
			}

			return data
		}, {})

		if (!Object.keys(this._data).length) {
			this._data = undefined
		}

		return this
	}

	addButton(displayText: string = '', buttonId: string = randomUUID()): this {
		this._buttons.push({
			buttonId,
			buttonText: { displayText },
			type: 1
		})
		return this
	}

	addRawButton(obj: unknown): this {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Buttons must be a plain object')
		}

		this._buttons.push(obj)
		return this
	}

	setRawThumbnail(thumbnail: string): this {
		if (!thumbnail) {
			throw new Error('Thumbnail needed')
		}

		this._image = { base64: thumbnail, is_raw: true }
		return this
	}

	setThumbnail(path: any): this {
		if (!path) {
			throw new Error('Url or buffer needed')
		}

		this._image = path
		return this
	}

	setMedia(obj: unknown): this {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Media must be a plain object')
		}

		this._data = obj
		return this
	}

	async build(jid: string, { messageId, ...options }: SendOptions = {}): Promise<any> {
		const thumbnail = this._image?.is_raw
			? this._image.base64
			: this._image
				? await Toolkit.resize(
						Buffer.isBuffer(this._image) ? this._image : await Toolkit.fetchBuffer(this._image, {}, { silent: true }),
						300,
						300
					)
				: null

		return generateWAMessageFromContent(
			jid,
			{
				...this._extraPayload,
				buttonsMessage: {
					contentText: this._body,
					footerText: this._footer,
					...(this._data
						? this._data
						: {
								headerType: 6,
								locationMessage: {
									degreesLatitude: 0,
									degreesLongitude: 0,
									name: this._title,
									address: this._subtitle,
									jpegThumbnail: thumbnail
								}
							}),
					viewOnce: true,
					contextInfo: builderContextInfo(this._contextInfo),
					buttons: [...this._buttons]
				}
			} as any,
			{ messageId: messageId || generateMessageIDV2(), ...options } as MessageGenerationOptionsFromContent
		)
	}

	async send(jid: string, { messageId, additionalNodes = [], ...options }: SendOptions = {}): Promise<any> {
		if (this._buttons.length < 1) {
			throw new Error('ButtonV2 requires at least one button')
		}

		const msg = await this.build(jid, { messageId, ...options })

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
