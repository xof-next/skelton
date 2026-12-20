import { Boom } from '@hapi/boom'
import type { WAMediaUpload, WAMessageContent } from '../Types'
import { isJidBot, isJidMetaAI, isJidNewsletter, isJidStatusBroadcast } from '../WABinary'
import { getAudioDuration, getStream } from './messages-media'

 
const MAX_STICKER_SOUND_BYTES = 1_000_000

 
const MAX_STICKER_SOUND_SECONDS = 30

 
export const canCarryStickerSound = (jid: string | undefined) =>
	!jid || !(isJidNewsletter(jid) || isJidStatusBroadcast(jid) || isJidBot(jid) || isJidMetaAI(jid))

 
const detectSoundMimetype = (sound: Buffer) => {
	if (sound.toString('latin1', 0, 4) === 'OggS' && sound.subarray(0, 512).includes('OpusHead')) {
		return 'audio/ogg; codecs=opus'
	}

	if (sound.toString('latin1', 4, 8) === 'ftyp') {
		return 'audio/mp4'
	}
}

 
export const readStickerSound = async (sound: WAMediaUpload, opts?: RequestInit) => {
	const { stream } = await getStream(sound, opts)
	const chunks: Buffer[] = []
	let length = 0
	for await (const chunk of stream) {
		length += chunk.length
		if (length > MAX_STICKER_SOUND_BYTES) {
			
			throw new Boom('Sticker sound must not be larger than 1 MB', { statusCode: 400 })
		}

		chunks.push(Buffer.from(chunk))
	}

	const audio = Buffer.concat(chunks)
	const mimetype = detectSoundMimetype(audio)
	if (!mimetype) {
		throw new Boom('Sticker sound must be Ogg Opus or MP4/M4A audio', { statusCode: 400 })
	}

	const duration = await getAudioDuration(audio)
	if (!duration || duration > MAX_STICKER_SOUND_SECONDS) {
		throw new Boom(`Sticker sound must be readable and at most ${MAX_STICKER_SOUND_SECONDS} seconds long`, {
			statusCode: 400,
			data: { duration }
		})
	}

	return { audio, mimetype, seconds: Math.ceil(duration) }
}

/** Wraps a sticker that has a sound in `audioStickerMessage`, as WAWebE2EProtoGenerator does */
export const wrapSoundSticker = (content: WAMessageContent): WAMessageContent => {
	const { stickerMessage, ...rest } = content
	return stickerMessage?.audioMessage ? { ...rest, audioStickerMessage: { message: { stickerMessage } } } : content
}
