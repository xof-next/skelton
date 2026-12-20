import { Boom } from '@hapi/boom'
import { proto } from '../../WAProto/index.js'
import type { WAMessage, WAMessageContent, WAMessageKey } from '../Types'
import { type BinaryNode, getBinaryNodeChild, isJidGroup } from '../WABinary'





export const MAX_STATUS_MENTIONS = 5






const UNWRAPPED_GROUP_STATUS_KEYS: ReadonlySet<keyof proto.IMessage> = new Set<keyof proto.IMessage>([
	'reactionMessage',
	'encReactionMessage',
	'protocolMessage',
	'pollUpdateMessage',
	'encCommentMessage',
	'commentMessage',
	'encEventResponseMessage',
	'secretEncryptedMessage',
	'keepInChatMessage',
	'pinInChatMessage',
	'senderKeyDistributionMessage',
	'groupStatusMessageV2',
	'groupStatusMessage'
])

 
const FUTURE_PROOF_KEYS: ReadonlySet<keyof proto.IMessage> = new Set<keyof proto.IMessage>([
	'ephemeralMessage',
	'viewOnceMessage',
	'viewOnceMessageV2',
	'viewOnceMessageV2Extension',
	'documentWithCaptionMessage'
])





export const isGroupStatusAddon = (message: WAMessageContent): boolean =>
	(Object.keys(message) as (keyof proto.IMessage)[]).some(key => {
		const content = message[key]
		if (!content) {
			return false
		}

		if (UNWRAPPED_GROUP_STATUS_KEYS.has(key)) {
			return true
		}

		const inner = FUTURE_PROOF_KEYS.has(key) ? (content as proto.Message.IFutureProofMessage).message : undefined
		return !!inner && isGroupStatusAddon(inner)
	})





const markGroupStatusContent = (message: WAMessageContent): WAMessageContent => {
	for (const key of Object.keys(message) as (keyof proto.IMessage)[]) {
		const content = message[key]
		if (key === 'conversation' || !content || typeof content !== 'object') {
			continue
		}

		if (FUTURE_PROOF_KEYS.has(key)) {
			const wrapper = content as proto.Message.IFutureProofMessage
			if (wrapper.message) {
				return { ...message, [key]: { ...wrapper, message: markGroupStatusContent(wrapper.message) } }
			}

			continue
		}

		const withContext = content as { contextInfo?: proto.IContextInfo | null }
		return {
			...message,
			[key]: { ...withContext, contextInfo: { ...(withContext.contextInfo || {}), isGroupStatus: true } }
		}
	}

	return message
}









export const wrapGroupStatusMessage = (message: WAMessageContent): WAMessageContent => {
	if (isGroupStatusAddon(message)) {
		return message
	}

	const { messageContextInfo, ...rest } = message
	let inner: WAMessageContent = rest
	if (typeof inner.conversation === 'string') {
		inner.extendedTextMessage = { text: inner.conversation }
		delete inner.conversation
	}

	inner = markGroupStatusContent(inner)

	return {
		groupStatusMessageV2: { message: inner },
		...(messageContextInfo ? { messageContextInfo } : {})
	}
}

 
export const hasGroupStatusWrapper = (message: WAMessageContent | null | undefined) =>
	!!message?.groupStatusMessageV2?.message || !!message?.groupStatusMessage?.message






export const isGroupStatusStanza = (node: BinaryNode) => {
	if (!isJidGroup(node.attrs.from)) {
		return false
	}

	return node.tag === 'status' || getBinaryNodeChild(node, 'meta')?.attrs.is_group_status === 'true'
}

 
export const isGroupStatusMessage = (msg: Pick<WAMessage, 'isGroupStatus' | 'message'>) =>
	msg.isGroupStatus === true || hasGroupStatusWrapper(msg.message)






export const generateStatusMentionMessage = (statusKey: WAMessageKey, target: string): WAMessageContent => {
	if (!statusKey.id) {
		throw new Boom('Status mention needs the status message ID', { statusCode: 400 })
	}

	const inner: proto.Message.IFutureProofMessage = {
		message: {
			protocolMessage: {
				key: { remoteJid: statusKey.remoteJid, fromMe: statusKey.fromMe, id: statusKey.id },
				type: proto.Message.ProtocolMessage.Type.STATUS_MENTION_MESSAGE
			}
		}
	}

	return isJidGroup(target) ? { groupStatusMentionMessage: inner } : { statusMentionMessage: inner }
}

 
export const getStatusMentionMetaAttrs = (target: string): Record<string, string> =>
	isJidGroup(target) ? { is_group_status_mention: 'true' } : { is_status_mention: 'true' }





export const getStatusMention = (message: WAMessageContent | null | undefined) => {
	const group = message?.groupStatusMentionMessage?.message?.protocolMessage
	const user = message?.statusMentionMessage?.message?.protocolMessage
	const protocol = group || user
	if (protocol?.type !== proto.Message.ProtocolMessage.Type.STATUS_MENTION_MESSAGE) {
		return undefined
	}

	return { statusId: protocol.key?.id ?? undefined, statusKey: protocol.key ?? undefined, isGroupMention: !!group }
}
