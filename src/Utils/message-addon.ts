import type Long from 'long'
import { proto } from '../../WAProto/index.js'
import type { LIDMappingStore } from '../Signal/lid-mapping'
import type { WAMessageKey } from '../Types'
import {
	areJidsSameUser,
	isHostedLidUser,
	isHostedPnUser,
	isJidGroup,
	isJidMetaAI,
	isLidUser,
	isPnUser,
	jidDecode,
	jidEncode,
	jidNormalizedUser
} from '../WABinary'
import { toNumber } from './generics'
import type { ILogger } from './logger'
import {
	type AddonJidPair,
	type AddonUseCase,
	type BotMessageCandidate,
	messageSecretCrypto
} from './message-secret-crypto'
import { normalizeMessageContent } from './messages'






export type MessageAddonKind =
	| 'pollVote'
	| 'encReaction'
	| 'encComment'
	| 'eventResponse'
	| 'eventEdit'
	| 'messageEdit'
	| 'pollEdit'
	| 'pollAddOption'
	| 'botMessage'

export type MessageAddonFailureReason =
	 
	| 'not-addon'
	 
	| 'invalid-envelope'
	 
	| 'parent-missing'
	| 'secret-missing'
	| 'secret-bad-length'
	 
	| 'decrypt-failed'
	 
	| 'decode-failed'
	 
	| 'invalid-payload'
	 
	| 'sender-mismatch'
	 
	| 'outside-edit-window'

 
export const SECRET_ENC_TYPE = {
	EVENT_EDIT: 1,
	MESSAGE_EDIT: 2,
	MESSAGE_SCHEDULE: 3,
	POLL_EDIT: 4,
	POLL_ADD_OPTION: 5
} as const

const USE_CASE: Record<Exclude<MessageAddonKind, 'botMessage'>, AddonUseCase> = {
	pollVote: 'Poll Vote',
	encReaction: 'Enc Reaction',
	encComment: 'Enc Comment',
	eventResponse: 'Event Response',
	eventEdit: 'Event Edit',
	messageEdit: 'Message Edit',
	pollEdit: 'Poll Edit',
	pollAddOption: 'Poll Add Option'
}

const EDIT_KINDS = new Set<MessageAddonKind>(['eventEdit', 'messageEdit', 'pollEdit'])

 
export const MESSAGE_EDIT_WINDOW_SECONDS = 20 * 60

const BOT_EDIT_TYPES_TARGET_FIRST = new Set(['inner', 'last'])

export type MessageAddonEnvelope = {
	kind: Exclude<MessageAddonKind, 'botMessage'>
	targetKey?: proto.IMessageKey | null
	encPayload?: Uint8Array | null
	encIv?: Uint8Array | null
}

 
export const getMessageAddonEnvelope = (
	message: proto.IMessage | null | undefined
): MessageAddonEnvelope | undefined => {
	const content = normalizeMessageContent(message)
	if (!content) {
		return undefined
	}

	if (content.pollUpdateMessage) {
		const { pollCreationMessageKey, vote } = content.pollUpdateMessage
		return { kind: 'pollVote', targetKey: pollCreationMessageKey, encPayload: vote?.encPayload, encIv: vote?.encIv }
	}

	if (content.encReactionMessage) {
		const { targetMessageKey, encPayload, encIv } = content.encReactionMessage
		return { kind: 'encReaction', targetKey: targetMessageKey, encPayload, encIv }
	}

	if (content.encCommentMessage) {
		const { targetMessageKey, encPayload, encIv } = content.encCommentMessage
		return { kind: 'encComment', targetKey: targetMessageKey, encPayload, encIv }
	}

	if (content.encEventResponseMessage) {
		const { eventCreationMessageKey, encPayload, encIv } = content.encEventResponseMessage
		return { kind: 'eventResponse', targetKey: eventCreationMessageKey, encPayload, encIv }
	}

	if (content.secretEncryptedMessage) {
		const { targetMessageKey, encPayload, encIv, secretEncType } = content.secretEncryptedMessage
		const kind = (
			{
				[SECRET_ENC_TYPE.EVENT_EDIT]: 'eventEdit',
				[SECRET_ENC_TYPE.MESSAGE_EDIT]: 'messageEdit',
				[SECRET_ENC_TYPE.POLL_EDIT]: 'pollEdit',
				[SECRET_ENC_TYPE.POLL_ADD_OPTION]: 'pollAddOption'
			} as Record<number, MessageAddonEnvelope['kind']>
		)[Number(secretEncType)]
		return kind ? { kind, targetKey: targetMessageKey, encPayload, encIv } : undefined
	}

	return undefined
}

export const getMessageAddonKind = (message: proto.IMessage | null | undefined) =>
	getMessageAddonEnvelope(message)?.kind

 
export type StoredMessageSecret = Uint8Array | string | { type: 'Buffer'; data: number[] } | null | undefined

export const toMessageSecretBytes = (secret: StoredMessageSecret): Uint8Array | undefined => {
	if (!secret) return undefined
	if (secret instanceof Uint8Array) return secret
	if (typeof secret === 'string') return Buffer.from(secret, 'base64')
	if (secret.type === 'Buffer' && Array.isArray(secret.data)) return Uint8Array.from(secret.data)
	return undefined
}

 
export const getMessageSecret = (message: proto.IMessage | null | undefined): Uint8Array | undefined =>
	toMessageSecretBytes(
		message?.messageContextInfo?.messageSecret ?? normalizeMessageContent(message)?.messageContextInfo?.messageSecret
	)

export interface MessageAddonParent {
	messageSecret?: StoredMessageSecret
	 
	timestampS?: number
}

export interface MessageAddonDeps {
	 
	me: { id: string; lid?: string | null }
	 
	getParent: (key: WAMessageKey) => Promise<MessageAddonParent | undefined>
	



	getStoredParent?: (key: WAMessageKey) => Promise<MessageAddonParent | undefined>
	lidMapping?: Pick<LIDMappingStore, 'getLIDForPN' | 'getPNForLID'>
	logger?: ILogger
}

 
export const makeAddonParentLookup =
	(getMessage: (key: WAMessageKey) => Promise<proto.IMessage | undefined>) =>
	async (key: WAMessageKey): Promise<MessageAddonParent | undefined> => {
		const message = await getMessage(key)
		return message ? { messageSecret: getMessageSecret(message) } : undefined
	}

 
export interface BotMessageInput {
	 
	ciphertext: Uint8Array
	 
	author: string
	 
	targetId: string
	 
	targetSenderJid?: string
	 
	targetChatJid?: string
	 
	editTargetId?: string
	 
	editType?: string
}

export interface DecryptMessageAddonInput {
	 
	key: WAMessageKey
	 
	message?: proto.IMessage | null
	 
	messageTimestamp?: number | Long | null
	 
	bot?: BotMessageInput
}

export type DecryptedMessageAddon =
	| { kind: 'pollVote'; message: proto.Message.IPollVoteMessage }
	| { kind: 'encReaction'; message: proto.Message.IReactionMessage }
	| { kind: 'eventResponse'; message: proto.Message.IEventResponseMessage }
	| {
			kind: 'encComment' | 'eventEdit' | 'messageEdit' | 'pollEdit' | 'pollAddOption' | 'botMessage'
			message: proto.IMessage
	  }

export type MessageAddonResult =
	| (DecryptedMessageAddon & {
			ok: true
			 
			targetKey: WAMessageKey
			 
			usedJids: { original: string; addon: string }
			plaintext: Uint8Array
	  })
	| {
			ok: false
			kind?: MessageAddonKind
			targetKey?: WAMessageKey
			reason: MessageAddonFailureReason
			error?: unknown
	  }

 
export type AddonJidForms = { stored: string; lid?: string; pn?: string }







export const buildAddonJidCandidates = (original: AddonJidForms, addon: AddonJidForms): AddonJidPair[] => {
	const ordered: [string | undefined, string | undefined][] = [
		[original.lid, addon.lid],
		[original.pn, addon.pn],
		[original.stored, addon.stored],
		[original.lid, addon.pn],
		[original.pn, addon.lid]
	]
	for (const o of [original.lid, original.pn, original.stored]) {
		for (const a of [addon.lid, addon.pn, addon.stored]) {
			ordered.push([o, a])
		}
	}

	const seen = new Set<string>()
	const pairs: AddonJidPair[] = []
	for (const [originalSender, addonSender] of ordered) {
		if (!originalSender || !addonSender) continue
		const id = `${originalSender}\u0000${addonSender}`
		if (seen.has(id)) continue
		seen.add(id)
		pairs.push({ originalSender, addonSender })
	}

	return pairs
}

/** `widToUserJid`: drop device and agent; hosted domains map onto their plain LID/PN server */
const toPlainUserJid = (jid: string) => {
	const decoded = jidDecode(jid)
	if (!decoded) return ''
	if (isHostedLidUser(jid)) return jidEncode(decoded.user, 'lid')
	if (isHostedPnUser(jid)) return jidEncode(decoded.user, 's.whatsapp.net')
	return jidNormalizedUser(jid)
}

/** Resolves users into all their forms, caching lookups and seeding from known pairs */
class JidFormResolver {
	private readonly alternates = new Map<string, string>()

	constructor(
		private readonly deps: MessageAddonDeps,
		knownPairs: [string | null | undefined, string | null | undefined][]
	) {
		for (const [a, b] of knownPairs) {
			if (!a || !b) continue
			const plainA = toPlainUserJid(a)
			const plainB = toPlainUserJid(b)
			if (plainA && plainB && plainA !== plainB) {
				this.alternates.set(plainA, plainB)
				this.alternates.set(plainB, plainA)
			}
		}
	}

	me(): AddonJidForms {
		const pn = toPlainUserJid(this.deps.me.id)
		const lid = this.deps.me.lid ? toPlainUserJid(this.deps.me.lid) : undefined
		return { stored: pn, pn, lid }
	}

	isMe(jid: string) {
		return areJidsSameUser(jid, this.deps.me.id) || (!!this.deps.me.lid && areJidsSameUser(jid, this.deps.me.lid))
	}

	async alternate(plain: string): Promise<string | undefined> {
		const known = this.alternates.get(plain)
		if (known) return known
		let found: string | null | undefined
		try {
			if (isLidUser(plain)) {
				found = await this.deps.lidMapping?.getPNForLID(plain)
			} else if (isPnUser(plain)) {
				found = await this.deps.lidMapping?.getLIDForPN(plain)
			}
		} catch (err) {
			this.deps.logger?.debug({ err, jid: plain }, 'addon: LID/PN lookup failed')
		}

		const alt = found ? toPlainUserJid(found) : undefined
		if (alt) {
			this.alternates.set(plain, alt)
			this.alternates.set(alt, plain)
		}

		return alt
	}

	async forms(jid: string): Promise<AddonJidForms> {
		if (this.isMe(jid)) {
			return this.me()
		}

		const stored = jidNormalizedUser(jid)
		const plain = toPlainUserJid(jid)
		if (isLidUser(plain)) {
			return { stored, lid: plain, pn: await this.alternate(plain) }
		}

		if (isPnUser(plain)) {
			return { stored, pn: plain, lid: await this.alternate(plain) }
		}

		return { stored }
	}
}

/** Proves two forms belong to one user; unresolvable mixed forms do not count as the same */
const isSameUser = (a: AddonJidForms, b: AddonJidForms) =>
	(!!a.lid && a.lid === b.lid) || (!!a.pn && a.pn === b.pn) || a.stored === b.stored

const fail = (
	reason: MessageAddonFailureReason,
	kind?: MessageAddonKind,
	targetKey?: WAMessageKey,
	error?: unknown
): MessageAddonResult => ({ ok: false, reason, kind, targetKey, error })

async function lookupParent(
	targetKey: WAMessageKey,
	deps: MessageAddonDeps,
	resolver: JidFormResolver
): Promise<MessageAddonParent | undefined> {
	const get = async (lookup: MessageAddonDeps['getParent'], key: WAMessageKey) => {
		try {
			return await lookup(key)
		} catch (err) {
			deps.logger?.warn({ err, key }, 'addon: parent lookup failed')
			return undefined
		}
	}

	// WA looks the parent up by key and by its LID/PN alternate key (WAWebDBProcessOrphansForNewMsg)
	let altKey: WAMessageKey | null | undefined
	const getAltKey = async () => {
		if (altKey === undefined) {
			const field = isJidGroup(targetKey.remoteJid!) ? 'participant' : 'remoteJid'
			const jid = targetKey[field]
			const plain = jid ? toPlainUserJid(jid) : ''
			const alt = plain ? await resolver.alternate(plain) : undefined
			altKey = alt ? { ...targetKey, [field]: alt } : null
		}

		return altKey
	}

	if (deps.getStoredParent) {
		const stored = await get(deps.getStoredParent, targetKey)
		if (stored?.messageSecret) {
			return stored
		}

		const alt = await getAltKey()
		const storedAlt = alt ? await get(deps.getStoredParent, alt) : undefined
		if (storedAlt?.messageSecret) {
			return storedAlt
		}
	}

	const primary = await get(deps.getParent, targetKey)
	if (primary?.messageSecret) {
		return primary
	}

	const alt = await getAltKey()
	const secondary = alt ? await get(deps.getParent, alt) : undefined
	return secondary?.messageSecret ? secondary : (primary ?? secondary)
}

function decodeAddonPlaintext(kind: Exclude<MessageAddonKind, 'botMessage'>, plaintext: Uint8Array) {
	switch (kind) {
		case 'pollVote':
			return { kind, message: proto.Message.PollVoteMessage.decode(plaintext) } as const
		case 'encReaction':
			return { kind, message: proto.Message.ReactionMessage.decode(plaintext) } as const
		case 'eventResponse':
			return { kind, message: proto.Message.EventResponseMessage.decode(plaintext) } as const
		default:
			return { kind, message: proto.Message.decode(plaintext) } as const
	}
}

/**
 * Decrypt an addon that uses a message secret.
 *
 * Supports poll votes, encrypted reactions and comments, event responses,
 * secret-encrypted event, message and poll edits, poll option additions,
 * and Meta AI `msmsg` replies. Returned failures include a reason.
 */
export async function decryptMessageAddon(
	input: DecryptMessageAddonInput,
	deps: MessageAddonDeps
): Promise<MessageAddonResult> {
	if (input.bot) {
		return decryptBotMessageAddon(input, input.bot, deps)
	}

	const envelope = getMessageAddonEnvelope(input.message)
	if (!envelope) {
		return fail('not-addon')
	}

	const { kind, encPayload, encIv } = envelope
	const targetKey: WAMessageKey | null | undefined = envelope.targetKey
	if (!targetKey?.id || !targetKey.remoteJid) {
		return fail('invalid-envelope', kind)
	}

	if (encIv?.length !== 12 || !encPayload || encPayload.length < 16) {
		return fail('invalid-envelope', kind, targetKey)
	}

	const { key } = input
	const resolver = new JidFormResolver(deps, [
		[key.participant, key.participantAlt],
		[key.remoteJid, key.remoteJidAlt],
		[deps.me.id, deps.me.lid]
	])

	const addonAuthor = key.fromMe ? deps.me.id : key.participant || key.remoteJid
	const originalAuthor = targetKey.fromMe ? deps.me.id : targetKey.participant || targetKey.remoteJid
	if (!addonAuthor || !originalAuthor) {
		return fail('invalid-envelope', kind, targetKey)
	}

	const [addonForms, originalForms] = await Promise.all([resolver.forms(addonAuthor), resolver.forms(originalAuthor)])

	// WAWebProcessEncryptedMessageEditMsgs rejects an editor who is not the parent's author
	if (EDIT_KINDS.has(kind) && !isSameUser(originalForms, addonForms)) {
		return fail('sender-mismatch', kind, targetKey)
	}

	const parent = await lookupParent(targetKey, deps, resolver)
	if (!parent) {
		return fail('parent-missing', kind, targetKey)
	}

	const secret = toMessageSecretBytes(parent.messageSecret)
	if (!secret?.length) {
		return fail('secret-missing', kind, targetKey)
	}

	if (secret.length !== 32) {
		return fail('secret-bad-length', kind, targetKey)
	}

	const candidates = buildAddonJidCandidates(originalForms, addonForms)
	let decrypted: { plaintext: Uint8Array; index: number }
	try {
		decrypted = messageSecretCrypto.decryptAddon(encPayload, encIv, secret, targetKey.id, candidates, USE_CASE[kind])
	} catch (error) {
		return fail('decrypt-failed', kind, targetKey, error)
	}

	const used = candidates[decrypted.index]!
	let decoded: DecryptedMessageAddon
	try {
		decoded = decodeAddonPlaintext(kind, decrypted.plaintext)
	} catch (error) {
		return fail('decode-failed', kind, targetKey, error)
	}

	const invalid = validateDecodedAddon(decoded, targetKey)
	if (invalid) {
		return fail(invalid, kind, targetKey)
	}

	if (kind === 'messageEdit' && parent.timestampS && input.messageTimestamp) {
		if (toNumber(input.messageTimestamp) >= parent.timestampS + MESSAGE_EDIT_WINDOW_SECONDS) {
			return fail('outside-edit-window', kind, targetKey)
		}
	}

	if (decoded.kind === 'encComment' && !decoded.message.messageContextInfo?.messageSecret) {
		// WAWebProcessCommentMsg: a comment without its own secret inherits the envelope's
		const outerSecret =
			input.message?.messageContextInfo?.messageSecret ??
			normalizeMessageContent(input.message)?.messageContextInfo?.messageSecret
		if (outerSecret) {
			decoded.message.messageContextInfo = { ...decoded.message.messageContextInfo, messageSecret: outerSecret }
		}
	}

	return {
		ok: true,
		...decoded,
		targetKey,
		usedJids: { original: used.originalSender, addon: used.addonSender },
		plaintext: decrypted.plaintext
	}
}

function validateDecodedAddon(
	decoded: DecryptedMessageAddon,
	targetKey: WAMessageKey
): MessageAddonFailureReason | undefined {
	switch (decoded.kind) {
		case 'pollVote':
			return decoded.message.selectedOptions?.every(hash => hash.length === 32) === false
				? 'invalid-payload'
				: undefined
		case 'encReaction':
			// WAWebReactionsEncryption rejects reactions without senderTimestampMs
			return decoded.message.senderTimestampMs === null || decoded.message.senderTimestampMs === undefined
				? 'invalid-payload'
				: undefined
		case 'eventEdit':
		case 'messageEdit':
		case 'pollEdit': {
			const editedId = decoded.message.protocolMessage?.key?.id
			return editedId && editedId !== targetKey.id ? 'invalid-payload' : undefined
		}

		default:
			return undefined
	}
}

async function decryptBotMessageAddon(
	input: DecryptMessageAddonInput,
	bot: BotMessageInput,
	deps: MessageAddonDeps
): Promise<MessageAddonResult> {
	const kind = 'botMessage'
	const { key } = input
	let envelope: proto.IMessageSecretMessage
	try {
		envelope = proto.MessageSecretMessage.decode(bot.ciphertext)
	} catch (error) {
		return fail('invalid-envelope', kind, undefined, error)
	}

	const { encIv, encPayload } = envelope
	const chat = bot.targetChatJid || key.remoteJid
	if (!bot.targetId || !chat || !encIv || !encPayload || encIv.length !== 12 || encPayload.length < 16) {
		return fail('invalid-envelope', kind)
	}

	const resolver = new JidFormResolver(deps, [[deps.me.id, deps.me.lid]])
	const targetSender = bot.targetSenderJid
	// WAWebBotMessageSecret: the target defaults to us; group targets carry the sender as participant
	const targetKey: WAMessageKey = {
		remoteJid: jidNormalizedUser(chat),
		id: bot.targetId,
		fromMe: targetSender ? resolver.isMe(targetSender) : true,
		...(isJidGroup(chat) && targetSender ? { participant: jidNormalizedUser(targetSender) } : {})
	}

	const parent = await lookupParent(targetKey, deps, resolver)
	if (!parent) {
		return fail('parent-missing', kind, targetKey)
	}

	const secret = toMessageSecretBytes(parent.messageSecret)
	if (!secret?.length) {
		return fail('secret-missing', kind, targetKey)
	}

	if (secret.length !== 32) {
		return fail('secret-bad-length', kind, targetKey)
	}

	// Without <meta target_sender_jid>, fbid (@bot) bots key on our LID and the rest on our PN
	// (WAWebBotMessageSecret, getMeLidUserOrThrow vs getMeUserOrThrow); try the other form second.
	const senderForms = targetSender ? await resolver.forms(targetSender) : resolver.me()
	const preferLid = targetSender ? isLidUser(toPlainUserJid(targetSender)) : isJidMetaAI(bot.author)
	const targetSenders = [
		...new Set(
			(preferLid ? [senderForms.lid, senderForms.pn] : [senderForms.pn, senderForms.lid]).concat(
				targetSender ? [senderForms.stored] : []
			)
		)
	].filter((jid): jid is string => !!jid)

	const editFirst = !!bot.editTargetId && BOT_EDIT_TYPES_TARGET_FIRST.has(bot.editType ?? '')
	const msgIds = [
		...new Set((editFirst ? [bot.editTargetId, key.id] : [key.id, bot.editTargetId]).filter(id => !!id))
	] as string[]
	const botJid = jidNormalizedUser(bot.author)
	if (!targetSenders.length || !msgIds.length || !botJid) {
		return fail('invalid-envelope', kind, targetKey)
	}

	const candidates: BotMessageCandidate[] = []
	for (const sender of targetSenders) {
		for (const msgId of msgIds) {
			candidates.push({ msgId, targetSender: sender, botJid })
		}
	}

	let decrypted: { plaintext: Uint8Array; index: number }
	try {
		decrypted = messageSecretCrypto.decryptBotMessage(encPayload, encIv, secret, candidates)
	} catch (error) {
		return fail('decrypt-failed', kind, targetKey, error)
	}

	let message: proto.IMessage
	try {
		// msmsg plaintext carries no PKCS7 padding (WAWebHandleMsgProcess)
		message = proto.Message.decode(decrypted.plaintext)
	} catch (error) {
		return fail('decode-failed', kind, targetKey, error)
	}

	const used = candidates[decrypted.index]!
	return {
		ok: true,
		kind,
		message,
		targetKey,
		usedJids: { original: used.targetSender, addon: used.botJid },
		plaintext: decrypted.plaintext
	}
}
