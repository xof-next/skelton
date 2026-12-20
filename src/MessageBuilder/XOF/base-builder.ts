import type { BinaryNode } from '../../WABinary/index.js'
import { normalizeExternalAdReply } from '../../Utils/external-ad-reply'











export type BuilderClient = Record<string, any>

export class BaseBuilder {
	_title: string = ''
	_subtitle: string = ''
	_body: string = ''
	_footer: string = ''
	_contextInfo: Record<string, any> = {}
	_extraPayload: Record<string, any> = {}

	setTitle(title: string): this {
		if (typeof title !== 'string') {
			throw new TypeError('Title must be a string')
		}

		this._title = title
		return this
	}

	setSubtitle(subtitle: string): this {
		if (typeof subtitle !== 'string') {
			throw new TypeError('Subtitle must be a string')
		}

		this._subtitle = subtitle
		return this
	}

	setBody(body: string): this {
		if (typeof body !== 'string') {
			throw new TypeError('Body must be a string')
		}

		this._body = body
		return this
	}

	setFooter(footer: string): this {
		if (typeof footer !== 'string') {
			throw new TypeError('Footer must be a string')
		}

		this._footer = footer
		return this
	}

	setContextInfo(obj: unknown): this {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('ContextInfo must be a plain object')
		}

		this._contextInfo = obj as Record<string, any>
		return this
	}

	addPayload(obj: unknown): this {
		if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
			throw new TypeError('Payload must be a plain object')
		}

		Object.assign(this._extraPayload, obj)
		return this
	}
}

 
export const findLastIndexOf = <T>(items: T[], predicate: (item: T) => boolean): number => {
	for (let index = items.length - 1; index >= 0; index -= 1) {
		if (predicate(items[index] as T)) {
			return index
		}
	}

	return -1
}





export const withDefaultBizNode = (defaultNode: BinaryNode, additionalNodes: any[] = []): any[] =>
	additionalNodes.some(node => node?.tag === 'biz') ? [...additionalNodes] : [defaultNode, ...additionalNodes]






export const builderContextInfo = (contextInfo: Record<string, any>): Record<string, any> =>
	contextInfo?.externalAdReply
		? { ...contextInfo, externalAdReply: normalizeExternalAdReply(contextInfo.externalAdReply) }
		: contextInfo
