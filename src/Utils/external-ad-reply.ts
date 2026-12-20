





import { Boom } from '@hapi/boom'
import type { proto } from '../../WAProto/index.js'
import type { ExternalAdReplyShorthand } from '../Types'

type ExternalAdReplyInfo = proto.ContextInfo.IExternalAdReplyInfo

 
export const AD_REPLY_MEDIA_NONE = 0
export const AD_REPLY_MEDIA_IMAGE = 1
export const AD_REPLY_MEDIA_VIDEO = 2

 
export const AD_REPLY_DEFAULT_URL = 'https://github.com/xof-next/skelton'
 
export const AD_REPLY_DEFAULT_TITLE = '@xof/skelton'






export const normalizeExternalAdReply = (input: ExternalAdReplyShorthand): ExternalAdReplyInfo => {
	const { url, largeThumbnail, ...info } = input
	const thumbnail: unknown = info.thumbnail
	if (thumbnail !== undefined && thumbnail !== null && typeof thumbnail !== 'string' && !(thumbnail instanceof Uint8Array)) {
		throw new Boom('externalAdReply.thumbnail must be bytes (a Buffer or Uint8Array) or a base64 string', { statusCode: 400 })
	}

	const out: ExternalAdReplyInfo = { ...info }
	out.sourceUrl = out.sourceUrl || url || AD_REPLY_DEFAULT_URL
	if (out.renderLargerThumbnail == null && largeThumbnail !== undefined) {
		out.renderLargerThumbnail = largeThumbnail
	}
	out.mediaType = out.mediaType || AD_REPLY_MEDIA_IMAGE
	out.title = out.title || AD_REPLY_DEFAULT_TITLE
	return out
}





export const checkExternalAdReplyContext = (contextInfo: proto.IContextInfo): string[] => {
	const problems: string[] = []
	if (contextInfo.alwaysShowAdAttribution) {
		problems.push('contextInfo.alwaysShowAdAttribution is set: consumer WhatsApp accounts may drop the whole message')
	}
	const ad = contextInfo.externalAdReply
	if (!ad) {
		return problems
	}
	if (!ad.sourceUrl) {
		problems.push('externalAdReply.sourceUrl is missing: the card is unlikely to render')
	}
	if (!ad.mediaType) {
		problems.push('externalAdReply.mediaType must be IMAGE (1) or VIDEO (2): the card is unlikely to render')
	}
	if (!ad.thumbnail?.length && !ad.thumbnailUrl) {
		problems.push('externalAdReply has no thumbnail or thumbnailUrl: the card will have no picture')
	}
	return problems
}
