






import type { MessageGenerationOptionsFromContent } from '../../Types/index.js'
import { generateMessageIDV2 } from '../../Utils/generics'
import { generateWAMessageFromContent, prepareWAMessageMedia } from '../../Utils/messages'
import { BaseBuilder, type BuilderClient, findLastIndexOf, withDefaultBizNode, builderContextInfo } from './base-builder'

type SendOptions = {
	messageId?: string
	additionalNodes?: any[]
	[key: string]: any
}

export class Button extends BaseBuilder {
	#client: BuilderClient

	_buttons: any[] = []
	declare _data?: any
	_currentSelectionIndex = -1
	_currentSectionIndex = -1
	_params: any = {}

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
		const header = iM.header || {}
		const nativeFlow = iM.nativeFlowMessage || {}

		this._title = header.title || ''
		this._subtitle = header.subtitle || ''
		this._body = iM.body?.text || ''
		this._footer = iM.footer?.text || ''
		this._contextInfo = iM.contextInfo || {}
		this._extraPayload = extraPayload

		this._buttons = Array.isArray(nativeFlow.buttons)
			? nativeFlow.buttons.map((button: any) => ({
					...button,
					buttonParamsJson:
						typeof button.buttonParamsJson === 'string' ? button.buttonParamsJson : JSON.stringify(button.buttonParamsJson || {})
				}))
			: []

		this._data = header.imageMessage
			? { imageMessage: header.imageMessage }
			: header.videoMessage
				? { videoMessage: header.videoMessage }
				: header.documentMessage
					? { documentMessage: header.documentMessage }
					: header.productMessage
						? { productMessage: header.productMessage }
						: undefined

		this._params = {}

		if (typeof nativeFlow.messageParamsJson === 'string') {
			try {
				this._params = JSON.parse(nativeFlow.messageParamsJson || '{}')
			} catch {
				this._params = {}
			}
		} else if (nativeFlow.messageParamsJson && typeof nativeFlow.messageParamsJson === 'object') {
			this._params = { ...nativeFlow.messageParamsJson }
		}

		this._currentSelectionIndex = findLastIndexOf(this._buttons, button => button.name === 'single_select')

		this._currentSectionIndex = -1

		if (this._currentSelectionIndex !== -1) {
			try {
				const button = this._buttons[this._currentSelectionIndex]
				const params = JSON.parse(button.buttonParamsJson || '{}')

				if (Array.isArray(params.sections) && params.sections.length) {
					this._currentSectionIndex = params.sections.length - 1
				}
			} catch {
				this._currentSelectionIndex = -1
				this._currentSectionIndex = -1
			}
		}

		return this
	}

	setImage(path: any, options: Record<string, any> = {}): this {
		if (!path) {
			throw new Error('Url or buffer needed')
		}

		this._data = Buffer.isBuffer(path) ? { image: path, ...options } : { image: { url: path }, ...options }
		return this
	}

	setVideo(path: any, options: Record<string, any> = {}): this {
		if (!path) {
			throw new Error('Url or buffer needed')
		}

		this._data = Buffer.isBuffer(path) ? { video: path, ...options } : { video: { url: path }, ...options }
		return this
	}

	setDocument(path: any, options: Record<string, any> = {}): this {
		if (!path) {
			throw new Error('Url or buffer needed')
		}

		this._data = Buffer.isBuffer(path) ? { document: path, ...options } : { document: { url: path }, ...options }
		return this
	}

	setMedia(obj: unknown): this {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Media must be a plain object')
		}

		this._data = obj
		return this
	}

	clearButtons(): this {
		this._buttons = []
		return this
	}

	setParams(obj: any): this {
		this._params = obj
		return this
	}

	addButton(name: string, params: unknown): this {
		this._buttons.push({
			name,
			buttonParamsJson: typeof params === 'string' ? params : JSON.stringify(params)
		})

		return this
	}

	makeRow(header: string = '', title: string = '', description: string = '', id: string = ''): this {
		if (this._currentSelectionIndex === -1 || this._currentSectionIndex === -1) {
			throw new Error('You need to create a selection and a section first')
		}

		const buttonParams = JSON.parse(this._buttons[this._currentSelectionIndex].buttonParamsJson)
		buttonParams.sections[this._currentSectionIndex].rows.push({ header, title, description, id })
		this._buttons[this._currentSelectionIndex].buttonParamsJson = JSON.stringify(buttonParams)
		return this
	}

	makeSection(title: string = '', highlight_label: string = ''): this {
		if (this._currentSelectionIndex === -1) {
			throw new Error('You need to create a selection first')
		}

		const buttonParams = JSON.parse(this._buttons[this._currentSelectionIndex].buttonParamsJson)
		buttonParams.sections.push({ title, highlight_label, rows: [] })
		this._currentSectionIndex = buttonParams.sections.length - 1
		this._buttons[this._currentSelectionIndex].buttonParamsJson = JSON.stringify(buttonParams)
		return this
	}

	addSelection(title: string, options: Record<string, any> = {}): this {
		this._buttons.push({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [], ...options }) })
		this._currentSelectionIndex = this._buttons.length - 1
		this._currentSectionIndex = -1
		return this
	}

	addReply(display_text: string = '', id: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'quick_reply',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options
			})
		})
		return this
	}

	addCall(display_text: string = '', id: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'cta_call',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options
			})
		})
		return this
	}

	addReminder(display_text: string = '', id: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'cta_reminder',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options
			})
		})
		return this
	}

	addCancelReminder(display_text: string = '', id: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'cta_cancel_reminder',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options
			})
		})
		return this
	}

	addAddress(display_text: string = '', id: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'address_message',
			buttonParamsJson: JSON.stringify({
				display_text,
				id,
				...options
			})
		})
		return this
	}

	addLocation(options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'send_location',
			buttonParamsJson: JSON.stringify(options)
		})
		return this
	}

	addUrl(display_text: string = '', url: string = '', webview_interaction: boolean = false, options: Record<string, any> = {}): this {
		this._buttons.push({
			...options,
			name: 'cta_url',
			buttonParamsJson: JSON.stringify({
				display_text,
				url,
				webview_interaction,
				...options
			})
		})
		return this
	}

	addCopy(display_text: string = '', copy_code: string = '', options: Record<string, any> = {}): this {
		this._buttons.push({
			name: 'cta_copy',
			buttonParamsJson: JSON.stringify({
				display_text,
				copy_code,
				...options
			})
		})
		return this
	}

	static paramsList = {
		limited_time_offer: {
			text: 'string',
			url: 'string',
			copy_code: 'string',
			expiration_time: 'number'
		},
		bottom_sheet: {
			in_thread_buttons_limit: 'number',
			divider_indices: ['number'],
			list_title: 'string',
			button_title: 'string'
		},
		tap_target_configuration: {
			title: 'string',
			description: 'string',
			canonical_url: 'string',
			domain: 'string',
			buttonIndex: 'number'
		}
	}

	async toCard(): Promise<Record<string, any>> {
		return {
			body: {
				text: this._body
			},
			footer: {
				text: this._footer
			},
			header: {
				...(this._title ? { title: this._title } : {}),
				...(this._subtitle ? { subtitle: this._subtitle } : {}),
				hasMediaAttachment: !!this._data,
				...(this._data
					? await prepareWAMessageMedia(this._data, { upload: this.#client.waUploadToServer } as any).catch((e: unknown) => {
							if (String(e).includes('Invalid media type')) {
								return this._data
							}

							throw e
						})
					: {})
			},
			nativeFlowMessage: {
				messageParamsJson: JSON.stringify(this._params),
				buttons: this._buttons
			}
		}
	}

	async build(jid: string, { messageId, ...options }: SendOptions = {}): Promise<any> {
		const message = await this.toCard()

		return generateWAMessageFromContent(
			jid,
			{
				...this._extraPayload,
				interactiveMessage: {
					...message,
					contextInfo: builderContextInfo(this._contextInfo)
				}
			} as any,
			{ messageId: messageId || generateMessageIDV2(), ...options } as MessageGenerationOptionsFromContent
		)
	}

	async send(jid: string, { messageId, additionalNodes = [], ...options }: SendOptions = {}): Promise<any> {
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
