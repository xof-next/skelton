
import { Boom as _0x1a } from '@hapi/boom'
import { randomUUID as _0x2b } from 'crypto'
import { promises as _0x3c } from 'fs'
import type { proto as _0x4d } from '../../WAProto/index.js'
import type {
	MessageContentGenerationOptions as _0x5e,
	StickerPackOptions as _0x6f,
	WAMediaUpload as _0x7g
} from '../Types'
import { isJidNewsletter as _0x8h } from '../WABinary'
import { sha256 as _0x9i } from './crypto'
import { unixTimestampSeconds as _0x10j } from './generics'
import { getImageProcessingLibrary as _0x11k } from './media-image'
import {
	encryptedStream as _0x12l,
	getStream as _0x13m,
	isAnimatedWebp as _0x14n
} from './messages-media'

export const MAX_STICKERS_PER_PACK = 60
export const MAX_STICKER_PACK_EMOJIS = MAX_STICKERS_PER_PACK * 3
export const MAX_STICKER_PACK_ENTRY_BYTES = 1024 * 1024
export const MAX_STICKER_PACK_SOURCE_BYTES = 16 * 1024 * 1024

const _0x15o = 600
const _0x16p = 250
const _0x17q = 25
const _0x18r = 50
const _0x19s = 4

const _0x20t = 252
const _0x21u = 512

const _0x22v = /^[A-Za-z0-9._-]{1,128}$/
const _0x23w = { r: 0, g: 0, b: 0, alpha: 0 }

const _0x24x = (_0x25y: Buffer) =>
	_0x25y.length >= 12 &&
	_0x25y.toString('latin1', 0, 4) === 'RIFF' &&
	_0x25y.toString('latin1', 8, 12) === 'WEBP'

const _0x26z = (_0x27a: Buffer) =>
	_0x27a.length >= 8 &&
	_0x27a.subarray(0, 8).equals(
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
	)

type _0x28b = Awaited<ReturnType<typeof _0x11k>>

const _0x29c = async (): Promise<_0x28b | undefined> =>
	_0x11k().catch(() => undefined)

const _0x30d = (_0x31e: _0x28b | undefined) =>
	_0x31e && 'sharp' in _0x31e && typeof _0x31e.sharp?.default === 'function'
		? _0x31e.sharp.default
		: undefined

const _0x32f = async (
	_0x33g: string,
	_0x34h: _0x7g,
	_0x35i: _0x5e,
	_0x36j: number,
	_0x37k = _0x36j
) => {
	const { stream: _0x38l } = await _0x13m(_0x34h, _0x35i.options)
	const _0x39m: Buffer[] = []
	let _0x40n = 0
	let _0x41o = _0x36j
	let _0x42p = false

	try {
		for await (const _0x43q of _0x38l) {
			const _0x44r = Buffer.isBuffer(_0x43q)
				? _0x43q
				: Buffer.from(_0x43q)

			_0x39m.push(_0x44r)
			_0x40n += _0x44r.length

			if (!_0x42p && _0x40n >= 12) {
				_0x42p = true

				if (_0x24x(Buffer.concat(_0x39m).subarray(0, 12))) {
					_0x41o = Math.min(_0x41o, _0x37k)
				}
			}

			if (_0x40n > _0x41o) {
				throw new _0x1a(
					`${_0x33g} is over ${_0x41o} bytes; at most ${_0x41o / (1024 * 1024)} MB is read`,
					{ statusCode: 400 }
				)
			}
		}
	} finally {
		_0x38l.destroy()
	}

	return Buffer.concat(_0x39m, _0x40n)
}

let _0x45s: Uint32Array | undefined

const _0x46t = (_0x47u: Uint8Array) => {
	if (!_0x45s) {
		_0x45s = new Uint32Array(256)

		for (let _0x48v = 0; _0x48v < 256; _0x48v++) {
			let _0x49w = _0x48v

			for (let _0x50x = 0; _0x50x < 8; _0x50x++) {
				_0x49w = _0x49w & 1
					? 0xedb88320 ^ (_0x49w >>> 1)
					: _0x49w >>> 1
			}

			_0x45s[_0x48v] = _0x49w >>> 0
		}
	}

	let _0x51y = 0xffffffff

	for (const _0x52z of _0x47u) {
		_0x51y = _0x45s[(_0x51y ^ _0x52z) & 0xff]! ^ (_0x51y >>> 8)
	}

	return (_0x51y ^ 0xffffffff) >>> 0
}

const _0x53a = (1 << 5) | 1

export const buildStoredZip = (_0x54b: { name: string; data: Buffer }[]) => {
	const _0x55c: Buffer[] = []
	const _0x56d: Buffer[] = []
	const _0x57e = new Set<string>()
	let _0x58f = 0

	for (const { name: _0x59g, data: _0x60h } of _0x54b) {
		if (_0x57e.has(_0x59g)) {
			throw new _0x1a(`duplicate ZIP entry "${_0x59g}"`, { statusCode: 400 })
		}

		_0x57e.add(_0x59g)

		const _0x61i = Buffer.from(_0x59g, 'utf8')
		const _0x62j = _0x46t(_0x60h)

		const _0x63k = Buffer.alloc(30)
		_0x63k.writeUInt32LE(0x04034b50, 0)
		_0x63k.writeUInt16LE(20, 4)
		_0x63k.writeUInt16LE(0, 6)
		_0x63k.writeUInt16LE(0, 8)
		_0x63k.writeUInt16LE(0, 10)
		_0x63k.writeUInt16LE(_0x53a, 12)
		_0x63k.writeUInt32LE(_0x62j, 14)
		_0x63k.writeUInt32LE(_0x60h.length, 18)
		_0x63k.writeUInt32LE(_0x60h.length, 22)
		_0x63k.writeUInt16LE(_0x61i.length, 26)
		_0x63k.writeUInt16LE(0, 28)

		const _0x64l = Buffer.alloc(46)
		_0x64l.writeUInt32LE(0x02014b50, 0)
		_0x64l.writeUInt16LE(20, 4)
		_0x64l.writeUInt16LE(20, 6)
		_0x64l.writeUInt16LE(0, 8)
		_0x64l.writeUInt16LE(0, 10)
		_0x64l.writeUInt16LE(0, 12)
		_0x64l.writeUInt16LE(_0x53a, 14)
		_0x64l.writeUInt32LE(_0x62j, 16)
		_0x64l.writeUInt32LE(_0x60h.length, 20)
		_0x64l.writeUInt32LE(_0x60h.length, 24)
		_0x64l.writeUInt16LE(_0x61i.length, 28)
		_0x64l.writeUInt32LE(_0x58f, 42)

		_0x55c.push(_0x63k, _0x61i, _0x60h)
		_0x56d.push(_0x64l, _0x61i)
		_0x58f += _0x63k.length + _0x61i.length + _0x60h.length
	}

	const _0x65m = Buffer.concat(_0x56d)
	const _0x66n = Buffer.alloc(22)

	_0x66n.writeUInt32LE(0x06054b50, 0)
	_0x66n.writeUInt16LE(_0x54b.length, 8)
	_0x66n.writeUInt16LE(_0x54b.length, 10)
	_0x66n.writeUInt32LE(_0x65m.length, 12)
	_0x66n.writeUInt32LE(_0x58f, 16)

	return Buffer.concat([..._0x55c, _0x65m, _0x66n])
}

const _0x67o = async (
	_0x68p: Buffer,
	_0x69q: number,
	_0x70r: _0x28b | undefined
) => {
	if (_0x24x(_0x68p)) return _0x68p

	const _0x71s = _0x30d(_0x70r)

	if (!_0x71s) {
		throw new _0x1a(
			`sticker ${_0x69q} is not a WebP image; install sharp to convert other formats`,
			{ statusCode: 400 }
		)
	}

	try {
		return await _0x71s(_0x68p, { animated: true })
			.resize(_0x21u, _0x21u, {
				fit: 'contain',
				background: _0x23w
			})
			.webp()
			.toBuffer()
	} catch (_0x72t) {
		throw new _0x1a(`sticker ${_0x69q} could not be read as an image`, {
			statusCode: 400,
			data: _0x72t
		})
	}
}

const _0x73u = async (
	_0x74v: Buffer,
	_0x75w: _0x28b | undefined
) => {
	const _0x76x = _0x30d(_0x75w)

	if (_0x76x) {
		return _0x76x(_0x74v)
			.resize(_0x20t, _0x20t, {
				fit: 'contain',
				background: _0x23w
			})
			.png()
			.toBuffer()
	}

	if (_0x75w && 'jimp' in _0x75w && typeof _0x75w.jimp?.Jimp === 'function') {
		try {
			const _0x77y = await _0x75w.jimp.Jimp.read(_0x74v)
			return await _0x77y.contain({
				w: _0x20t,
				h: _0x20t
			}).getBuffer('image/png')
		} catch (_0x78z) {
			if (!_0x26z(_0x74v)) {
				throw new _0x1a('the sticker pack cover could not be read as an image', {
					statusCode: 400,
					data: _0x78z
				})
			}
		}
	}

	if (_0x26z(_0x74v)) return _0x74v

	throw new _0x1a(
		'the sticker pack cover must be a PNG unless sharp or jimp is installed',
		{ statusCode: 400 }
	)
}

const _0x79a = async (
	_0x80b: Buffer[],
	_0x81c: _0x28b | undefined
) => {
	const _0x82d = _0x30d(_0x81c)
	const [_0x83e] = _0x80b

	if (!_0x82d || !_0x83e) return undefined

	if (_0x80b.length < _0x19s) {
		return _0x82d(_0x83e)
			.resize(_0x15o, _0x15o, {
				fit: 'contain',
				background: _0x23w
			})
			.png()
			.toBuffer()
	}

	const _0x84f = await Promise.all(
		_0x80b.slice(0, _0x19s).map(async (_0x85g, _0x86h) => ({
			input: await _0x82d(_0x85g)
				.resize(_0x16p, _0x16p, {
					fit: 'contain',
					background: _0x23w
				})
				.png()
				.toBuffer(),
			left: _0x17q + (_0x86h % 2) * (_0x16p + _0x18r),
			top: _0x17q + Math.floor(_0x86h / 2) * (_0x16p + _0x18r)
		}))
	)

	return _0x82d({
		create: {
			width: _0x15o,
			height: _0x15o,
			channels: 4,
			background: _0x23w
		}
	})
		.composite(_0x84f)
		.png()
		.toBuffer()
}

const _0x87i = (_0x88j: _0x6f, _0x89k: string | undefined) => {
	if (_0x89k && _0x8h(_0x89k)) {
		throw new _0x1a('sticker packs cannot be sent to channels', {
			statusCode: 400
		})
	}

	if (typeof _0x88j.name !== 'string' || !_0x88j.name.trim()) {
		throw new _0x1a('a sticker pack needs a name', { statusCode: 400 })
	}

	if (typeof _0x88j.publisher !== 'string' || !_0x88j.publisher.trim()) {
		throw new _0x1a('a sticker pack needs a publisher', { statusCode: 400 })
	}

	if (!_0x88j.cover) {
		throw new _0x1a('a sticker pack needs a cover', { statusCode: 400 })
	}

	if (!Array.isArray(_0x88j.stickers) || !_0x88j.stickers.length) {
		throw new _0x1a('a sticker pack needs at least one sticker', {
			statusCode: 400
		})
	}

	if (_0x88j.stickers.length > MAX_STICKERS_PER_PACK) {
		throw new _0x1a(
			`a sticker pack holds at most ${MAX_STICKERS_PER_PACK} stickers, got ${_0x88j.stickers.length}`,
			{ statusCode: 400 }
		)
	}

	const _0x90l = _0x88j.stickers.reduce(
		(_0x91m, _0x92n) => _0x91m + (_0x92n.emojis?.length ?? 0),
		0
	)

	if (_0x90l > MAX_STICKER_PACK_EMOJIS) {
		throw new _0x1a(
			`a sticker pack holds at most ${MAX_STICKER_PACK_EMOJIS} emojis in total, got ${_0x90l}`,
			{ statusCode: 400 }
		)
	}

	if (_0x88j.packId !== undefined && !_0x22v.test(_0x88j.packId)) {
		throw new _0x1a(
			'packId may only use letters, digits, ".", "_" and "-", up to 128 characters',
			{ statusCode: 400 }
		)
	}
}

export const prepareStickerPackMessage = async (
	_0x93o: _0x6f,
	_0x94p: _0x5e
): Promise<_0x4d.Message.IStickerPackMessage> => {
	_0x87i(_0x93o, _0x94p.jid)

	const { logger: _0x95q } = _0x94p
	const _0x96r = await _0x29c()

	const _0x97s = await _0x32f(
		'the sticker pack cover',
		_0x93o.cover,
		_0x94p,
		MAX_STICKER_PACK_SOURCE_BYTES
	)

	const _0x98t: Buffer[] = []

	for (const [_0x99u, _0x100v] of _0x93o.stickers.entries()) {
		const _0x101w = await _0x32f(
			`sticker ${_0x99u}`,
			_0x100v.data,
			_0x94p,
			MAX_STICKER_PACK_SOURCE_BYTES,
			MAX_STICKER_PACK_ENTRY_BYTES
		)

		_0x98t.push(await _0x67o(_0x101w, _0x99u, _0x96r))
	}

	const _0x102x = new Map<string, number>()

	const _0x103y = _0x98t.map(
		(_0x104z, _0x105a): _0x4d.Message.StickerPackMessage.ISticker => {
			if (_0x104z.length > MAX_STICKER_PACK_ENTRY_BYTES) {
				throw new _0x1a(
					`sticker ${_0x105a} is ${_0x104z.length} bytes; WhatsApp takes at most 1 MB per sticker`,
					{ statusCode: 400 }
				)
			}

			const _0x106b = `${_0x9i(_0x104z)
				.toString('base64')
				.replace(/\//g, '_')
				.replace(/\+/g, '-')
				.replace(/=+$/, '')}.webp`

			const _0x107c = _0x102x.get(_0x106b)

			if (_0x107c !== undefined) {
				throw new _0x1a(
					`sticker ${_0x105a} is the same image as sticker ${_0x107c}`,
					{ statusCode: 400 }
				)
			}

			_0x102x.set(_0x106b, _0x105a)

			const {
				emojis: _0x108d,
				accessibilityLabel: _0x109e
			} = _0x93o.stickers[_0x105a]!

			return {
				fileName: _0x106b,
				isAnimated: _0x14n(_0x104z),
				emojis: _0x108d ?? [],
				...(_0x109e ? { accessibilityLabel: _0x109e } : {}),
				mimetype: 'image/webp'
			}
		}
	)

	const _0x110f = _0x93o.packId ?? _0x2b()
	const _0x111g = `${_0x110f}.png`
	const _0x112h = await _0x73u(_0x97s, _0x96r)

	if (_0x112h.length > MAX_STICKER_PACK_ENTRY_BYTES) {
		throw new _0x1a('the sticker pack cover is larger than 1 MB', {
			statusCode: 400
		})
	}

	const _0x113i = buildStoredZip([
		..._0x103y.map((_0x114j, _0x115k) => ({
			name: _0x114j.fileName!,
			data: _0x98t[_0x115k]!
		})),
		{ name: _0x111g, data: _0x112h }
	])

	const _0x116l = await _0x79a(_0x98t, _0x96r).catch(_0x117m => {
		_0x95q?.warn({ err: _0x117m }, 'failed to render sticker pack preview')
		return undefined
	})

	const _0x118n = await _0x12l(_0x113i, 'sticker-pack', {
		logger: _0x95q,
		opts: _0x94p.options
	})

	const _0x119o = _0x116l
		? await _0x12l(_0x116l, 'thumbnail-sticker-pack', {
				logger: _0x95q,
				opts: _0x94p.options,
				mediaKey: _0x118n.mediaKey
			}).catch(async _0x120p => {
				await _0x3c.unlink(_0x118n.encFilePath).catch(() => {})
				throw _0x120p
			})
		: undefined

	try {
		const [_0x121q, _0x122r] = await Promise.all([
			_0x94p.upload(_0x118n.encFilePath, {
				fileEncSha256B64: _0x118n.fileEncSha256.toString('base64'),
				mediaType: 'sticker-pack',
				timeoutMs: _0x94p.mediaUploadTimeoutMs
			}),
			_0x119o &&
				_0x94p.upload(_0x119o.encFilePath, {
					fileEncSha256B64: _0x119o.fileEncSha256.toString('base64'),
					mediaType: 'thumbnail-sticker-pack',
					timeoutMs: _0x94p.mediaUploadTimeoutMs
				})
		])

		_0x95q?.debug(
			{ stickerPackId: _0x110f, stickers: _0x103y.length },
			'uploaded sticker pack'
		)

		if (!_0x121q.directPath) {
			throw new _0x1a('the sticker pack upload returned no directPath', {
				statusCode: 500
			})
		}

		const _0x123s = _0x122r?.directPath

		if (_0x122r && !_0x123s) {
			_0x95q?.warn(
				{ stickerPackId: _0x110f },
				'sticker pack preview upload returned no directPath, sending without it'
			)
		}

		return {
			stickerPackId: _0x110f,
			name: _0x93o.name,
			publisher: _0x93o.publisher,
			stickers: _0x103y,
			fileLength: _0x118n.fileLength,
			fileSha256: _0x118n.fileSha256,
			fileEncSha256: _0x118n.fileEncSha256,
			mediaKey: _0x118n.mediaKey,
			directPath: _0x121q.directPath,
			mediaKeyTimestamp: _0x10j(),
			...(_0x93o.description
				? { packDescription: _0x93o.description }
				: {}),
			trayIconFileName: _0x111g,
			...(_0x119o && _0x123s
				? {
						thumbnailDirectPath: _0x123s,
						thumbnailSha256: _0x119o.fileSha256,
						thumbnailEncSha256: _0x119o.fileEncSha256
					}
				: {}),
			stickerPackSize: _0x113i.length
		}
	} finally {
		await Promise.all(
			[_0x118n.encFilePath, _0x119o?.encFilePath].map(
				_0x124t =>
					_0x124t &&
					_0x3c.unlink(_0x124t).catch(_0x125u =>
						_0x95q?.warn({ err: _0x125u }, 'failed to remove tmp file')
					)
			)
		)
	}
}
