import { Boom } from '@hapi/boom';
import { createHash, randomBytes } from 'crypto';
import { proto } from '../../WAProto/index.js';
import { DisconnectReason } from '../Types/index.js';
import { getAllBinaryNodeChildren, jidDecode } from '../WABinary/index.js';
import { sha256 } from './crypto.js';
const skeltonVersion = [2, 3000, 1035194821];
export const BufferJSON = {
	replacer: (key, value) => {
		if(Buffer.isBuffer(value) || value instanceof Uint8Array || value?.type === 'Buffer') {
			return {
				type: 'Buffer',
				data: Buffer.from(value?.data || value).toString('base64')
			};
		}
		return value;
	},
	reviver: (key, value) => {
		if(typeof value === 'object' && value !== null && value.type === 'Buffer' && typeof value.data === 'string') {
			return Buffer.from(value.data, 'base64');
		}
		if(typeof value === 'object' && value !== null && !Array.isArray(value)) {
			const keys = Object.keys(value);
			if(keys.length > 0 && keys.every(key => !isNaN(parseInt(key, 10)))) {
				const values = Object.values(value);
				if(values.every(item => typeof item === 'number')) {
					return Buffer.from(values);
				}
			}
		}
		return value;
	}
};
export const getKeyAuthor = (message, me = 'me') => {
	return (
		(message?.fromMe ? me : message?.participantAlt || message?.remoteJidAlt || message?.participant || message?.remoteJid) || '');
};
export const isStringNullOrEmpty = value => {
	return value == null || value === '';
};
export const writeRandomPadMax16 = data => {
	const randomBuffer = randomBytes(1);
	const paddingLength = (randomBuffer[0] & 15) + 1;
	return Buffer.concat([
		data,
		Buffer.alloc(paddingLength, paddingLength)
	]);
};
export const unpadRandomMax16 = data => {
	const buffer = new Uint8Array(data);
	if(buffer.length === 0) {
		throw new Error('unpadPkcs7 given empty bytes');
	}
	const paddingLength = buffer[buffer.length - 1];
	if(paddingLength > buffer.length) {
		throw new Error(`unpad given ${buffer.length} bytes, but pad is ${paddingLength}`);
	}
	return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.length - paddingLength);
};
export const generateParticipantHashV2 = participants => {
	participants.sort();
	const hash = sha256(Buffer.from(participants.join(''))).toString('base64');
	return '2:' + hash.slice(0, 6);
};
export const encodeWAMessage = message => {
	return writeRandomPadMax16(proto.Message.encode(message).finish());
};
export const generateRegistrationId = () => {
	return Uint16Array.from(randomBytes(2))[0] & 16383;
};
export const encodeBigEndian = (value, length = 4) => {
	let remaining = value;
	const buffer = new Uint8Array(length);
	for(let index = length - 1; index >= 0; index--) {
		buffer[index] = remaining & 255;
		remaining >>>= 8;
	}
	return buffer;
};
export const toNumber = value => {
	if(typeof value === 'object' && value) {
		return 'toNumber' in value ? value.toNumber() : value.low;
	}
	return value || 0;
};
export const unixTimestampSeconds = (date = new Date()) => {
	return Math.floor(date.getTime() / 1000);
};
export const debouncedTimeout = (interval = 1000, task) => {
	let timeout;
	return {
		start: (delay, callback) => {
			task = callback || task;
			interval = delay || interval;
			if(timeout) {
				clearTimeout(timeout);
			}
			timeout = setTimeout(
				() => task?.(), interval);
		},
		cancel: () => {
			if(timeout) {
				clearTimeout(timeout);
			}
			timeout = undefined;
		},
		setTask: callback => {
			task = callback;
		},
		setInterval: delay => {
			interval = delay;
		}
	};
};
export const delay = timeout => {
	return delayCancellable(timeout).delay;
};
export const delayCancellable = timeout => {
	const stack = new Error().stack;
	let timer;
	let rejectPromise;
	const delayPromise = new Promise(resolve => {
		timer = setTimeout(resolve, timeout);
	});
	rejectPromise = null;
	const promise = delayPromise.then(value => value);
	const cancel = () => {
		clearTimeout(timer);
		if(rejectPromise) {
			rejectPromise(new Boom('Cancelled', {
				statusCode: 500,
				data: {
					stack
				}
			}));
		}
	};
	const cancellableDelay = new Promise((resolve, reject) => {
		rejectPromise = reject;
		delayPromise.then(resolve);
	});
	return {
		delay: cancellableDelay,
		cancel
	};
};
export async function promiseTimeout(timeout, task) {
	if(!timeout) {
		return new Promise(task);
	}
	const stack = new Error().stack;
	const {
		delay: timeoutPromise,
		cancel
	} = delayCancellable(timeout);
	const promise = new Promise((resolve, reject) => {
		timeoutPromise.then(() => {
			reject(new Boom('Timed Out', {
				statusCode: DisconnectReason.timedOut,
				data: {
					stack
				}
			}));
		}).catch(error => reject(error));
		task(resolve, reject);
	}).finally(cancel);
	return promise;
}
export const generateMessageIDV2 = jid => {
	const buffer = Buffer.alloc(44);
	buffer.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000)));
	if(jid) {
		const decodedJid = jidDecode(jid);
		if(decodedJid?.user) {
			buffer.write(decodedJid.user, 8);
			buffer.write('@c.us', 8 + decodedJid.user.length);
		}
	}
	const randomBuffer = randomBytes(16);
	randomBuffer.copy(buffer, 28);
	const hash = createHash('sha256').update(buffer).digest();
	return ('3EB0' + hash.toString('hex').toUpperCase().substring(0, 18));
};
export const generateMessageID = () => {
	return '3EB0' + randomBytes(18).toString('hex').toUpperCase();
};
export function bindWaitForEvent(eventEmitter, eventName) {
	return async (predicate, timeout) => {
		let eventListener;
		let connectionListener;
		await promiseTimeout(timeout, (resolve, reject) => {
			connectionListener = ({
				connection,
				lastDisconnect
			}) => {
				if(connection === 'close') {
					reject(lastDisconnect?.error || new Boom('Connection Closed', {
						statusCode: DisconnectReason.connectionClosed
					}));
				}
			};
			eventEmitter.on('connection.update', connectionListener);
			eventListener = async eventData => {
				if(await predicate(eventData)) {
					resolve();
				}
			};
			eventEmitter.on(eventName, eventListener);
		}).finally(() => {
			eventEmitter.off(eventName, eventListener);
			eventEmitter.off('connection.update', connectionListener);
		});
	};
}
export const bindWaitForConnectionUpdate = eventEmitter => {
	return bindWaitForEvent(eventEmitter, 'connection.update');
};
export const fetchLatestVersion = async (options = {}) => {
	const url = 'https://raw.githubusercontent.com/WhiskeySockets/Baileys/master/src/Defaults/index.ts';
	try {
		const response = await fetch(url, {
			dispatcher: options.dispatcher,
			method: 'GET',
			headers: options.headers
		});
		if(!response.ok) {
			throw new Boom('Failed to fetch latest WA version', {
				statusCode: response.status
			});
		}
		const source = await response.text();
		const lines = source.split('\n');
		const versionLine = lines[6];
		const match = versionLine.match(/const version = \[(\d+),\s*(\d+),\s*(\d+)\]/);
		if(match) {
			const version = [
				parseInt(match[1]),
				parseInt(match[2]),
				parseInt(match[3])
			];
			return {
				version,
				isLatest: true
			};
		}
		throw new Error('Could not parse version from Defaults/index.ts');
	} catch (error) {
		return {
			version: skeltonVersion,
			isLatest: false,
			error
		};
	}
};
export const fetchLatestWaWebVersion = async (options = {}) => {
	try {
		const defaultHeaders = {
			'sec-fetch-site': 'none',
			'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
		};
		const headers = {
			...defaultHeaders,
			...options.headers
		};
		const response = await fetch('https://web.whatsapp.com/sw.js', {
			...options,
			method: 'GET',
			headers
		});
		if(!response.ok) {
			throw new Boom('Failed to fetch sw.js: ' + response.statusText, {
				statusCode: response.status
			});
		}
		const source = await response.text();
		const revisionRegex = /\\?"client_revision\\?":\s*(\d+)/;
		const match = source.match(revisionRegex);
		if(!match?.[1]) {
			return {
				version: skeltonVersion,
				isLatest: false,
				error: {
					message: 'Could not find client revision in the fetched content'
				}
			};
		}
		const revision = match[1];
		return {
			version: [2, 3000, +revision],
			isLatest: true
		};
	} catch (error) {
		return {
			version: skeltonVersion,
			isLatest: false,
			error
		};
	}
};
export const generateMdTagPrefix = () => {
	const randomBuffer = randomBytes(4);
	return (randomBuffer.readUInt16BE() + '.' + randomBuffer.readUInt16BE(2) + '-');
};
const STATUS_MAP = {
	sender: proto.WebMessageInfo.Status.SERVER_ACK,
	played: proto.WebMessageInfo.Status.PLAYED,
	read: proto.WebMessageInfo.Status.READ,
	'read-self': proto.WebMessageInfo.Status.READ
};
export const getStatusFromReceiptType = receiptType => {
	const status = STATUS_MAP[receiptType];
	if(typeof receiptType === 'undefined') {
		return proto.WebMessageInfo.Status.DELIVERY_ACK;
	}
	return status;
};
const CODE_MAP = {
	conflict: DisconnectReason.connectionReplaced
};
export const getErrorCodeFromStreamError = node => {
	const [child] = getAllBinaryNodeChildren(node);
	let reason = child?.tag || 'unknown';
	const statusCode = +(node.attrs.code || CODE_MAP[reason] || DisconnectReason.badSession);
	if(statusCode === DisconnectReason.restartRequired) {
		reason = 'restart required';
	}
	return {
		reason,
		statusCode
	};
};
export const getCallStatusFromNode = ({tag,attrs}) => {
	let status;
	switch(tag) {
		case 'offer':
		case 'offer_notice':
			status = 'offer';
			break;
		case 'terminate':
			status = attrs.reason === 'timeout' ? 'timeout' : 'terminate';
			break;
		case 'preaccept':
			status = 'preaccept';
			break;
		case 'transport':
			status = 'transport';
			break;
		case 'relaylatency':
			status = 'relaylatency';
			break;
		case 'reject':
			status = 'reject';
			break;
		case 'accept':
			status = 'accept';
			break;
		default:
			status = 'ringing';
			break;
	}
	return status;
};
const UNEXPECTED_SERVER_CODE_TEXT = 'Unexpected server response: ';
export const getCodeFromWSError = error => {
	let statusCode = 500;
	if(error?.message?.includes(UNEXPECTED_SERVER_CODE_TEXT)) {
		const responseCode = +error.message.slice(UNEXPECTED_SERVER_CODE_TEXT.length);
		if(!Number.isNaN(responseCode) && responseCode >= 400) {
			statusCode = responseCode;
		}
	} else if(error?.code?.startsWith('E') || error?.message?.includes('timed out')) {
		statusCode = 408;
	}
	return statusCode;
};
export const isWABusinessPlatform = platform => {
	return platform === 'smbi' || platform === 'smba';
};
export function trimUndefined(object) {
	for(const key in object) {
		if(typeof object[key] === 'undefined') {
			delete object[key];
		}
	}
	return object;
}
const CROCKFORD_CHARACTERS ='123456789ABCDEFGHJKLMNPQRSTVWXYZ';
export function bytesToCrockford(bytes) {
	let accumulator = 0;
	let bitCount = 0;
	const result = [];
	for(const byte of bytes) {
		accumulator = (accumulator << 8) | (byte & 255);
		bitCount += 8;
		while(bitCount >= 5) {
			result.push(CROCKFORD_CHARACTERS.charAt((accumulator >>> (bitCount - 5)) & 31));
			bitCount -= 5;
		}
	}
	if(bitCount > 0) {
		result.push(CROCKFORD_CHARACTERS.charAt((accumulator << (5 - bitCount)) & 31));
	}
	return result.join('');
}

export function encodeNewsletterMessage(message) {
	return proto.Message.encode(message).finish();
}