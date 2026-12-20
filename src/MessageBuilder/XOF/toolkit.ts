







import { readFile } from 'fs/promises'
import { PassThrough, Readable } from 'stream'
import { prepareWAMessageMedia } from '../../Utils/messages'
import { loadFfmpeg, loadSharp } from '../../Utils/optional-media'

type ResolveMediaOptions = {
	resolveUrl?: boolean
	resolveWAUrl?: boolean
	result?: string
	resize?: boolean
	width?: number
	height?: number
}

type Mp4PreviewOptions = {
	time?: number
	result?: string
	resize?: boolean
	width?: number
	height?: number
	silent?: boolean
}

const isPromise = (value: any): boolean => !!value && typeof value.then === 'function'

const isObject = (value: any): boolean => !!value && typeof value === 'object'

 
async function waitAllPromises(input: any): Promise<any> {
	const deep = async (value: any): Promise<any> => {
		if (isPromise(value)) {
			return deep(await value)
		}

		if (Array.isArray(value)) {
			return Promise.all(value.map(item => deep(item)))
		}

		if (isObject(value)) {
			const entries = await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await deep(item)] as const))
			return Object.fromEntries(entries)
		}

		return value
	}

	return deep(await input)
}

export class Toolkit {
	static async resize(buffer: Buffer, x: number, y: number, fit: string = 'cover'): Promise<Buffer> {
		if (!Buffer.isBuffer(buffer) || !buffer.length) {
			throw new Error(
				'resize needs image bytes, got ' +
					(Buffer.isBuffer(buffer) ? 'an empty buffer' : typeof buffer) +
					': the source could not be read, check the url or file path'
			)
		}

		const sharp = await loadSharp()
		return await sharp(buffer)
			.resize(x, y, {
				fit,
				position: 'center',
				background: { r: 0, g: 0, b: 0, alpha: 0 }
			})
			.png()
			.toBuffer()
	}

	static async waitAllPromises(input: any): Promise<any> {
		return await waitAllPromises(input)
	}

	static async fetchBuffer(
		url: any,
		options: RequestInit = {},
		{ silent = true }: { silent?: boolean } = {}
	): Promise<Buffer> {
		try {
			if (Buffer.isBuffer(url)) {
				return url
			}

			if (typeof url === 'string' && !/^(https?|data):/.test(url)) {
				return await readFile(url)
			}

			const response = await fetch(url, options)
			if (!response.ok) {
				throw Error(`HTTP ${response.status}`)
			}

			return Buffer.from(await response.arrayBuffer())
		} catch (error) {
			if (silent) {
				return Buffer.alloc(0)
			}

			throw error
		}
	}

	static async toUrl(client: any, path: any, mediaType: string = 'document'): Promise<string | undefined> {
		if (!path) {
			throw new Error('Url or buffer needed')
		}

		const media: any = await prepareWAMessageMedia(
			{
				[mediaType]: Buffer.isBuffer(path) ? path : { url: path }
			} as any,
			{
				upload: client.waUploadToServer,
				jid: '@newsletter'
			} as any
		)

		return (Object.values(media)[0] as any)?.url
	}

	static async resolveMedia(
		client: any,
		media: any,
		mediaType: string = 'image',
		{
			resolveUrl = false,
			resolveWAUrl = false,
			result = 'url',
			resize = false,
			width = 300,
			height = 300
		}: ResolveMediaOptions = {}
	): Promise<any> {
		const isUrl = (str: string) => /^https?:\/\/.+/i.test(str)

		const isWAUrl = (str: string) => /^https?:\/\/[^/]*\.whatsapp\.net\//i.test(str)

		if (Array.isArray(media)) {
			return Promise.all(
				media.map(item =>
					Toolkit.resolveMedia(client, item, mediaType, {
						resolveUrl,
						resolveWAUrl,
						result,
						resize,
						width,
						height
					})
				)
			)
		}

		if (typeof media === 'string' && isUrl(media)) {
			if (isWAUrl(media)) {
				if (resolveWAUrl) {
					media = await Toolkit.fetchBuffer(media, {}, { silent: true })
				} else if (!resolveUrl) {
					if (result === 'url') {
						return media
					}

					media = await Toolkit.fetchBuffer(media, {}, { silent: true })
				}
			} else {
				if (!resolveUrl) {
					if (result === 'url') {
						return media
					}
				}

				media = await Toolkit.fetchBuffer(media, {}, { silent: true })
			}
		}

		if (typeof media === 'string' && !isUrl(media)) {
			media = Buffer.from(media, 'base64')
		}

		if (!Buffer.isBuffer(media) || !media.length) {
			return
		}

		if (resize && Buffer.isBuffer(media)) {
			media = await Toolkit.resize(media, width, height)
		}

		if (result === 'buffer') {
			return media
		}

		if (result === 'base64') {
			return media.toString('base64')
		}

		return Toolkit.toUrl(client, media, mediaType)
	}

	static getMp4Duration(buffer: Buffer, { silent = true }: { silent?: boolean } = {}): number {
		try {
			if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
				if (silent) {
					return 0
				}

				throw new Error('Invalid buffer')
			}

			let offset = 0

			while (offset < buffer.length - 8) {
				const size = buffer.readUInt32BE(offset)

				if (size < 8 || offset + size > buffer.length) {
					if (silent) {
						return 0
					}

					throw new Error('Invalid atom size')
				}

				const type = buffer.toString('ascii', offset + 4, offset + 8)

				if (type === 'moov') {
					let moovOffset = offset + 8
					const moovEnd = offset + size

					while (moovOffset < moovEnd - 8) {
						const childSize = buffer.readUInt32BE(moovOffset)

						if (childSize < 8 || moovOffset + childSize > moovEnd) {
							if (silent) {
								return 0
							}

							throw new Error('Invalid child atom size')
						}

						const childType = buffer.toString('ascii', moovOffset + 4, moovOffset + 8)

						if (childType === 'mvhd') {
							const version = buffer.readUInt8(moovOffset + 8)

							if (version === 0) {
								const timescale = buffer.readUInt32BE(moovOffset + 20)
								const duration = buffer.readUInt32BE(moovOffset + 24)

								if (!timescale) {
									if (silent) {
										return 0
									}

									throw new Error('Invalid timescale')
								}

								return duration / timescale
							}

							if (version === 1) {
								const timescale = buffer.readUInt32BE(moovOffset + 32)
								const duration = Number(buffer.readBigUInt64BE(moovOffset + 36))

								if (!timescale) {
									if (silent) {
										return 0
									}

									throw new Error('Invalid timescale')
								}

								return duration / timescale
							}
						}

						moovOffset += childSize
					}
				}

				offset += size
			}

			if (silent) {
				return 0
			}

			throw new Error('No mvhd found!')
		} catch (err) {
			if (silent) {
				return 0
			}

			throw err
		}
	}

	static getMp4Preview(
		videoBuffer: Buffer,
		{
			time,
			result = 'buffer',
			resize = true,
			width = 300,
			height = 300,
			silent = true
		}: Mp4PreviewOptions = {}
	): Promise<Buffer | string> {
		return new Promise((resolve, reject) => {
			const fail = (err: unknown) => {
				if (silent) {
					return resolve(result === 'base64' ? '' : Buffer.alloc(0))
				}

				return reject(err)
			}

			try {
				if (!Buffer.isBuffer(videoBuffer) || !videoBuffer.length) {
					return fail(new Error('videoBuffer tidak valid atau kosong'))
				}

				const inputStream = new Readable({ read() {} })
				inputStream.push(videoBuffer)
				inputStream.push(null)

				const outputStream = new PassThrough()
				const chunks: Buffer[] = []

				outputStream.on('data', (chunk: Buffer) => chunks.push(chunk))

				outputStream.on('end', async () => {
					try {
						let output = Buffer.concat(chunks)

						if (!output.length) {
							return fail(new Error('Output kosong — cek format atau timestamp video'))
						}

						if (resize) {
							output = await Toolkit.resize(output, width, height)
						}

						return resolve(result === 'base64' ? output.toString('base64') : output)
					} catch (err) {
						return fail(err)
					}
				})

				outputStream.on('error', fail)

				const seekTime = time ?? Math.min(Toolkit.getMp4Duration(videoBuffer) * 0.2, 10)

				loadFfmpeg()
					.then(ffmpeg => {
						ffmpeg(inputStream)
							.outputOptions([`-ss ${seekTime}`, '-vframes 1', '-vcodec png', '-f image2pipe'])
							.on('error', (err: Error) => fail(new Error(`ffmpeg error: ${err.message}`)))
							.pipe(outputStream, { end: true })
					})
					.catch(fail)
			} catch (err) {
				return fail(err)
			}
		})
	}

	static stringifyEscaped(obj: unknown): string {
		return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
	}
}
