// @ts-nocheck

import { Boom as _0x1a } from '@hapi/boom';
import { spawn as _0x2b } from 'child_process';
import * as _0x3c from 'crypto';
import { once as _0x4d } from 'events';
import { createReadStream as _0x5e, createWriteStream as _0x6f, promises as _0x7a } from 'fs';
import { tmpdir as _0x8b } from 'os';
import { join as _0x9c } from 'path';
import { Readable as _0x0d, Transform as _0x1e } from 'stream';
import { URL as _0x2f } from 'url';
import { proto as _0x3a } from '../../WAProto/index.js';
import {
    DEFAULT_ORIGIN as _0x4b,
    MEDIA_HKDF_KEY_MAPPING as _0x5c,
    MEDIA_PATH_MAP as _0x6d,
    NEWSLETTER_MEDIA_PATH_MAP as _0x7e
} from '../Defaults/index.js';
import {
    getBinaryNodeChild as _0x8f,
    getBinaryNodeChildBuffer as _0x9a,
    jidNormalizedUser as _0x0b
} from '../WABinary/index.js';
import { aesDecryptGCM as _0x1c, aesEncryptGCM as _0x2d, hkdf as _0x3e } from './crypto.js';
import { generateMessageIDV2 as _0x4f } from './generics.js';

const _0x5a = () => _0x8b();
let _0x6b;

export const isAnimatedWebp = (_0x7c: Uint8Array) => {
    if (_0x7c.length < 12) return false;

    const _0x8d = Buffer.from(_0x7c.buffer, _0x7c.byteOffset, _0x7c.byteLength);

    if (_0x8d.toString('ascii', 0, 4) !== 'RIFF' || _0x8d.toString('ascii', 8, 12) !== 'WEBP') return false;

    let _0x9e = 12;

    while (_0x9e + 8 <= _0x8d.length) {
        const _0x0f = _0x8d.toString('ascii', _0x9e, _0x9e + 4);
        const _0x1a = _0x8d.readUInt32LE(_0x9e + 4);
        const _0x2b = _0x9e + 8;
        const _0x3c = _0x2b + _0x1a;

        if (_0x3c > _0x8d.length) return false;

        if (_0x0f === 'VP8X' && _0x1a >= 1 && (_0x8d[_0x2b]! & 0x02) !== 0) return true;
        if (_0x0f === 'ANIM' || _0x0f === 'ANMF') return true;

        _0x9e = _0x3c + (_0x1a % 2);
    }

    return false;
};

export const getImageProcessingLibrary = async () => {
    if (_0x6b) {
        return _0x6b;
    }

    const [_0x4c, _0x5d, _0x6e] = await Promise.all([
        import('sharp').catch(() => { }),
        import('@napi-rs/image').catch(() => { }),
        import('jimp').catch(() => { })
    ]);

    if (_0x4c) {
        _0x6b = { sharp: _0x4c };
    }
    else if (_0x5d) {
        _0x6b = { image: _0x5d };
    }
    else if (_0x6e) {
        _0x6b = { jimp: _0x6e };
    }
    else {
        throw new _0x1a('No image processing library available');
    }

    return _0x6b;
};

export const hkdfInfoKey = (_0x7f) => {
    const _0x8a = _0x5c[_0x7f];
    return `WhatsApp ${_0x8a} Keys`;
};

export const getRawMediaUploadData = async (_0x9b, _0x0c, _0x1d) => {
    const { stream: _0x2e } = await getStream(_0x9b);
    _0x1d?.debug('got stream for raw upload');

    const _0x3f = _0x3c.createHash('sha256');
    const _0x4a = _0x9c(_0x8b(), _0x0c + _0x4f());
    const _0x5b = _0x6f(_0x4a);

    let _0x6c = 0;

    try {
        for await (const _0x7d of _0x2e) {
            _0x6c += _0x7d.length;
            _0x3f.update(_0x7d);

            if (!_0x5b.write(_0x7d)) {
                await _0x4d(_0x5b, 'drain');
            }
        }

        _0x5b.end();
        await _0x4d(_0x5b, 'finish');
        _0x2e.destroy();

        const _0x8e = _0x3f.digest();
        _0x1d?.debug('hashed data for raw upload');

        return {
            filePath: _0x4a,
            fileSha256: _0x8e,
            fileLength: _0x6c
        };
    }
    catch (_0x9f) {
        _0x5b.destroy();
        _0x2e.destroy();

        try {
            await _0x7a.unlink(_0x4a);
        }
        catch { }

        throw _0x9f;
    }
};

export async function getMediaKeys(_0x0a, _0x1b) {
    if (!_0x0a) {
        throw new _0x1a('Cannot derive from empty media key');
    }

    if (typeof _0x0a === 'string') {
        _0x0a = Buffer.from(_0x0a.replace('data:;base64,', ''), 'base64');
    }

    const _0x2c = _0x3e(_0x0a, 112, { info: hkdfInfoKey(_0x1b) });

    return {
        iv: _0x2c.slice(0, 16),
        cipherKey: _0x2c.slice(16, 48),
        macKey: _0x2c.slice(48, 80)
    };
}

export const extractVideoThumb = async (_0x3d, _0x4e, _0x5f) => {
    const _0x6a = _0x2b('ffmpeg', [
        '-loglevel', 'error',
        '-ss', String(_0x4e),
        '-i', _0x3d,
        '-an', '-sn', '-dn',
        '-map_metadata', '-1',
        '-vf', `scale=${_0x5f.width}:-1`,
        '-frames:v', '1',
        '-c:v', 'mjpeg',
        '-f', 'image2pipe',
        'pipe:1'
    ], {
        stdio: ['ignore', 'pipe', 'pipe']
    });

    let _0x7b = Buffer.alloc(0);
    const _0x8c = [];

    _0x6a.stdout.on('data', (_0x9d) => {
        _0x7b = Buffer.concat([_0x7b, _0x9d]);
    });

    _0x6a.stderr.on('data', (_0x0e) => _0x8c.push(_0x0e));

    const [_0x1f] = await _0x4d(_0x6a, 'close');

    if (_0x1f !== 0) {
        throw new _0x1a(`FFmpeg failed (code ${_0x1f}):\n` +
            Buffer.concat(_0x8c).toString('utf8'));
    }

    return _0x7b;
};

export const extractImageThumb = async (_0x2a, _0x3b = 32) => {
    if (_0x2a instanceof _0x0d) {
        _0x2a = await toBuffer(_0x2a);
    }

    const _0x4c = await getImageProcessingLibrary();

    if ('sharp' in _0x4c && _0x4c.sharp?.default) {
        const _0x5d = _0x4c.sharp.default(_0x2a);
        const _0x6e = await _0x5d.metadata();
        const _0x7f = await _0x5d.resize(_0x3b).jpeg({ quality: 50 }).toBuffer();

        return {
            buffer: _0x7f,
            original: {
                width: _0x6e.width,
                height: _0x6e.height
            }
        };
    }
    else if ('image' in _0x4c && _0x4c.image?.Transformer) {
        if (!Buffer.isBuffer(_0x2a)) {
            _0x2a = await _0x7a.readFile(_0x2a);
        }

        const _0x8a = new _0x4c.image.Transformer(_0x2a);
        const _0x9b = await _0x8a.metadata();
        const _0x0c = await _0x8a.resize(_0x3b, undefined, 0).jpeg(50);

        return {
            buffer: _0x0c,
            original: {
                width: _0x9b.width,
                height: _0x9b.height
            }
        };
    }
    else if ('jimp' in _0x4c && _0x4c.jimp?.Jimp) {
        const _0x1d = await _0x4c.jimp.Jimp.read(_0x2a);
        const _0x2e = {
            width: _0x1d.width,
            height: _0x1d.height
        };

        const _0x3f = await _0x1d
            .resize({ w: _0x3b, mode: _0x4c.jimp.ResizeStrategy.BILINEAR })
            .getBuffer('image/jpeg', { quality: 50 });

        return {
            buffer: _0x3f,
            original: _0x2e
        };
    }
    else {
        throw new _0x1a('No image processing library available');
    }
};

export const encodeBase64EncodedStringForUpload = (_0x4a) =>
    encodeURIComponent(_0x4a.replace(/\+/g, '-').replace(/\//g, '_').replace(/\=+$/, ''));

export const generateProfilePicture = async (_0x5b, _0x6c) => {
    let _0x7d;

    const { width: _0x8e = 720, height: _0x9f = 720 } = _0x6c || {};

    if (Buffer.isBuffer(_0x5b)) {
        _0x7d = _0x5b;
    }
    else {
        const { stream: _0x0a } = await getStream(_0x5b);
        _0x7d = await toBuffer(_0x0a);
    }

    const _0x1b = await getImageProcessingLibrary();
    let _0x2c;

    if ('sharp' in _0x1b && _0x1b.sharp?.default) {
        _0x2c = _0x1b.sharp
            .default(_0x7d)
            .resize(_0x8e, _0x9f)
            .jpeg({ quality: 80 })
            .toBuffer();
    }
    else if ('image' in _0x1b && _0x1b.image?.Transformer) {
        _0x2c = new _0x1b.image
            .Transformer(_0x7d)
            .resize(_0x8e, _0x9f, 0)
            .jpeg(80);
    }
    else if ('jimp' in _0x1b && _0x1b.jimp?.Jimp) {
        const _0x3d = await _0x1b.jimp.Jimp.read(_0x7d);
        const _0x4e = Math.min(_0x3d.width, _0x3d.height);
        const _0x5f = _0x3d.crop({ x: 0, y: 0, w: _0x4e, h: _0x4e });

        _0x2c = _0x5f
            .resize({ w: _0x8e, h: _0x9f, mode: _0x1b.jimp.ResizeStrategy.BILINEAR })
            .getBuffer('image/jpeg', { quality: 80 });
    }
    else {
        throw new _0x1a('No image processing library available');
    }

    return {
        img: await _0x2c
    };
};

export const mediaMessageSHA256B64 = (_0x6a) => {
    const _0x7b = Object.values(_0x6a)[0];
    return _0x7b?.fileSha256 && Buffer.from(_0x7b.fileSha256).toString('base64');
};

export async function getAudioDuration(_0x8c) {
    const _0x9d = await import('music-metadata');
    let _0x0e;

    const _0x1f = {
        duration: true
    };

    if (Buffer.isBuffer(_0x8c)) {
        _0x0e = await _0x9d.parseBuffer(_0x8c, undefined, _0x1f);
    }
    else if (typeof _0x8c === 'string') {
        _0x0e = await _0x9d.parseFile(_0x8c, _0x1f);
    }
    else {
        _0x0e = await _0x9d.parseStream(_0x8c, undefined, _0x1f);
    }

    return _0x0e.format.duration;
}

export async function getAudioWaveform(_0x2a, _0x3b) {
    try {
        const { default: _0x4c } = await import('audio-decode');
        let _0x5d;

        if (Buffer.isBuffer(_0x2a)) {
            _0x5d = _0x2a;
        }
        else if (typeof _0x2a === 'string') {
            const _0x6e = _0x5e(_0x2a);
            _0x5d = await toBuffer(_0x6e);
        }
        else {
            _0x5d = await toBuffer(_0x2a);
        }

        const _0x7f = await _0x4c(_0x5d);
        const _0x8a = _0x7f.getChannelData(0);
        const _0x9b = 64;
        const _0x0c = Math.floor(_0x8a.length / _0x9b);
        const _0x1d = [];

        for (let _0x2e = 0; _0x2e < _0x9b; _0x2e++) {
            const _0x3f = _0x0c * _0x2e;
            let _0x4a = 0;

            for (let _0x5b = 0; _0x5b < _0x0c; _0x5b++) {
                _0x4a = _0x4a + Math.abs(_0x8a[_0x3f + _0x5b]);
            }

            _0x1d.push(_0x4a / _0x0c);
        }

        const _0x6c = Math.pow(Math.max(..._0x1d), -1);
        const _0x7d = _0x1d.map(_0x8e => _0x8e * _0x6c);
        const _0x9f = new Uint8Array(_0x7d.map(_0xa0 => Math.floor(100 * _0xa0)));

        return _0x9f;
    }
    catch (_0xa1) {
        _0x3b?.debug('Failed to generate waveform: ' + _0xa1);
    }
}

export const toReadable = (_0xa2) => {
    const _0xa3 = new _0x0d({ read: () => { } });
    _0xa3.push(_0xa2);
    _0xa3.push(null);
    return _0xa3;
};

export const toBuffer = async (_0xa4) => {
    const _0xa5 = [];

    for await (const _0xa6 of _0xa4) {
        _0xa5.push(_0xa6);
    }

    _0xa4.destroy();
    return Buffer.concat(_0xa5);
};

export const getStream = async (_0xa7, _0xa8) => {
    if (Buffer.isBuffer(_0xa7)) {
        return { stream: toReadable(_0xa7), type: 'buffer' };
    }

    if ('stream' in _0xa7) {
        return { stream: _0xa7.stream, type: 'readable' };
    }

    const _0xa9 = _0xa7.url.toString();

    if (_0xa9.startsWith('data:')) {
        const _0xaa = Buffer.from(_0xa9.split(',')[1], 'base64');
        return { stream: toReadable(_0xaa), type: 'buffer' };
    }

    if (_0xa9.startsWith('http://') || _0xa9.startsWith('https://')) {
        return { stream: await getHttpStream(_0xa7.url, _0xa8), type: 'remote' };
    }

    return { stream: _0x5e(_0xa7.url), type: 'file' };
};

export async function generateThumbnail(_0xab, _0xac, _0xad) {
    let _0xae;
    let _0xaf;

    if (_0xac === 'image') {
        const { buffer: _0xb0, original: _0xb1 } = await extractImageThumb(_0xab);
        _0xae = _0xb0.toString('base64');

        if (_0xb1.width && _0xb1.height) {
            _0xaf = {
                width: _0xb1.width,
                height: _0xb1.height
            };
        }
    }
    else if (_0xac === 'video') {
        try {
            const _0xb2 = await extractVideoThumb(_0xab, '00:00:00', { width: 32, height: 32 });
            _0xae = _0xb2.toString('base64');
        }
        catch (_0xb3) {
            _0xad.logger?.debug('could not generate video thumb: ' + _0xb3);
        }
    }

    return {
        thumbnail: _0xae,
        originalImageDimensions: _0xaf
    };
}

export const getHttpStream = async (_0xb4, _0xb5 = {}) => {
    const _0xb6 = await fetch(_0xb4.toString(), {
        dispatcher: _0xb5.dispatcher,
        method: 'GET',
        headers: _0xb5.headers
    });

    if (!_0xb6.ok) {
        throw new _0x1a(`Failed to fetch stream from ${_0xb4}`, {
            statusCode: _0xb6.status,
            data: { url: _0xb4 }
        });
    }

    return _0xb6.body instanceof _0x0d ? _0xb6.body : _0x0d.fromWeb(_0xb6.body);
};

export const encryptedStream = async (_0xb7, _0xb8, { logger: _0xb9, saveOriginalFileIfRequired: _0xba, opts: _0xbb } = {}) => {
    const { stream: _0xbc, type: _0xbd } = await getStream(_0xb7, _0xbb);
    _0xb9?.debug('fetched media stream');

    const _0xbe = _0x3c.randomBytes(32);
    const { cipherKey: _0xbf, iv: _0xc0, macKey: _0xc1 } = await getMediaKeys(_0xbe, _0xb8);

    const _0xc2 = _0x9c(_0x5a(), _0xb8 + _0x4f() + '-enc');
    const _0xc3 = _0x6f(_0xc2);

    let _0xc4;
    let _0xc5;

    if (_0xba) {
        _0xc5 = _0x9c(_0x5a(), _0xb8 + _0x4f() + '-original');
        _0xc4 = _0x6f(_0xc5);
    }

    let _0xc6 = 0;

    const _0xc7 = _0x3c.createCipheriv('aes-256-cbc', _0xbf, _0xc0);
    const _0xc8 = _0x3c.createHmac('sha256', _0xc1).update(_0xc0);
    const _0xc9 = _0x3c.createHash('sha256');
    const _0xca = _0x3c.createHash('sha256');

    const _0xcb = async (_0xcc) => {
        _0xca.update(_0xcc);
        _0xc8.update(_0xcc);

        if (!_0xc3.write(_0xcc)) {
            await _0x4d(_0xc3, 'drain');
        }
    };

    try {
        for await (const _0xcd of _0xbc) {
            _0xc6 += _0xcd.length;

            if (_0xbd === 'remote' &&
                _0xbb?.maxContentLength &&
                _0xc6 + _0xcd.length > _0xbb.maxContentLength) {
                throw new _0x1a(`content length exceeded when encrypting "${_0xbd}"`, {
                    data: { media: _0xb7, type: _0xbd }
                });
            }

            if (_0xc4) {
                if (!_0xc4.write(_0xcd)) {
                    await _0x4d(_0xc4, 'drain');
                }
            }

            _0xc9.update(_0xcd);
            await _0xcb(_0xc7.update(_0xcd));
        }

        await _0xcb(_0xc7.final());

        const _0xce = _0xc8.digest().slice(0, 10);
        _0xca.update(_0xce);

        const _0xcf = _0xc9.digest();
        const _0xd0 = _0xca.digest();

        _0xc3.write(_0xce);

        const _0xd1 = _0x4d(_0xc3, 'finish');
        const _0xd2 = _0xc4 ? _0x4d(_0xc4, 'finish') : Promise.resolve();

        _0xc3.end();
        _0xc4?.end?.();
        _0xbc.destroy();

        await _0xd1;
        await _0xd2;

        _0xb9?.debug('encrypted data successfully');

        return {
            mediaKey: _0xbe,
            originalFilePath: _0xc5,
            encFilePath: _0xc2,
            mac: _0xce,
            fileEncSha256: _0xd0,
            fileSha256: _0xcf,
            fileLength: _0xc6
        };
    }
    catch (_0xd3) {
        _0xc3.destroy();
        _0xc4?.destroy?.();
        _0xc7.destroy();
        _0xc8.destroy();
        _0xc9.destroy();
        _0xca.destroy();
        _0xbc.destroy();

        try {
            await _0x7a.unlink(_0xc2);

            if (_0xc5) {
                await _0x7a.unlink(_0xc5);
            }
        }
        catch (_0xd4) {
            _0xb9?.error({ err: _0xd4 }, 'failed deleting tmp files');
        }

        throw _0xd3;
    }
};

export const DEF_MEDIA_HOST = 'mmg.whatsapp.net';

const _0xd5 = 16;

const _0xd6 = (_0xd7) => {
    return Math.floor(_0xd7 / _0xd5) * _0xd5;
};

export const getUrlFromDirectPath = (_0xd8, _0xd9 = DEF_MEDIA_HOST) =>
    `https://${_0xd9}${_0xd8}`;

const _0xda = (_0xdb) => {
    if (!_0xdb) return undefined;

    try {
        return new _0x2f(_0xdb).host;
    }
    catch {
        return undefined;
    }
};

export const downloadContentFromMessage = async ({ mediaKey: _0xdc, directPath: _0xdd, url: _0xde }, _0xdf, _0xe0 = {}) => {
    const _0xe1 = _0xe0.host ?? _0xda(_0xde);
    const _0xe2 = _0xdd ? getUrlFromDirectPath(_0xdd, _0xe1) : _0xde;

    if (!_0xe2) {
        throw new _0x1a('No valid media URL or directPath present in message', { statusCode: 400 });
    }

    const _0xe3 = await getMediaKeys(_0xdc, _0xdf);
    return downloadEncryptedContent(_0xe2, _0xe3, _0xe0);
};

export const downloadEncryptedContent = async (_0xe4, { cipherKey: _0xe5, iv: _0xe6 }, { startByte: _0xe7, endByte: _0xe8, options: _0xe9 } = {}) => {
    let _0xea = 0;
    let _0xeb = 0;
    let _0xec = false;

    if (_0xe7) {
        const _0xed = _0xd6(_0xe7 || 0);

        if (_0xed) {
            _0xeb = _0xed - _0xd5;
            _0xea = _0xed;
            _0xec = true;
        }
    }

    const _0xee = _0xe8 ? _0xd6(_0xe8 || 0) + _0xd5 : undefined;
    const _0xef = _0xe9?.headers ? _0xe9.headers : undefined;

    const _0xf0 = {
        ...(_0xef
            ? Array.isArray(_0xef)
                ? Object.fromEntries(_0xef)
                : _0xef
            : {}),
        Origin: _0x4b
    };

    if (_0xeb || _0xee) {
        _0xf0.Range = `bytes=${_0xeb}-`;

        if (_0xee) {
            _0xf0.Range += _0xee;
        }
    }

    const _0xf1 = await getHttpStream(_0xe4, {
        ...(_0xe9 || {}),
        headers: _0xf0
    });

    let _0xf2 = Buffer.from([]);
    let _0xf3;

    const _0xf4 = (_0xf5, _0xf6) => {
        if (_0xe7 || _0xe8) {
            const _0xf7 = _0xea >= _0xe7 ? undefined : Math.max(_0xe7 - _0xea, 0);
            const _0xf8 = _0xea + _0xf5.length < _0xe8 ? undefined : Math.max(_0xe8 - _0xea, 0);

            _0xf6(_0xf5.slice(_0xf7, _0xf8));
            _0xea += _0xf5.length;
        }
        else {
            _0xf6(_0xf5);
        }
    };

    const _0xf9 = new _0x1e({
        transform(_0xfa, _, _0xfb) {
            let _0xfc = _0xf2.length ? Buffer.concat([_0xf2, _0xfa]) : _0xfa;
            const _0xfd = _0xd6(_0xfc.length);

            _0xf2 = _0xfc.slice(_0xfd);
            _0xfc = _0xfc.slice(0, _0xfd);

            if (!_0xf3) {
                let _0xfe = _0xe6;

                if (_0xec) {
                    _0xfe = _0xfc.slice(0, _0xd5);
                    _0xfc = _0xfc.slice(_0xd5);
                }

                _0xf3 = _0x3c.createDecipheriv('aes-256-cbc', _0xe5, _0xfe);

                if (_0xe8) {
                    _0xf3.setAutoPadding(false);
                }
            }

            try {
                _0xf4(_0xf3.update(_0xfc), _0xff => this.push(_0xff));
                _0xfb();
            }
            catch (_0x100) {
                _0xfb(_0x100);
            }
        },

        final(_0x101) {
            try {
                _0xf4(_0xf3.final(), _0x102 => this.push(_0x102));
                _0x101();
            }
            catch (_0x103) {
                _0x101(_0x103);
            }
        }
    });

    return _0xf1.pipe(_0xf9, { end: true });
};

export function extensionForMediaMessage(_0x104) {
    const _0x105 = (_0x106) => _0x106.split(';')[0]?.split('/')[1];
    const _0x107 = Object.keys(_0x104)[0];

    let _0x108;

    if (_0x107 === 'locationMessage' || _0x107 === 'liveLocationMessage' || _0x107 === 'productMessage') {
        _0x108 = '.jpeg';
    }
    else {
        const _0x109 = _0x104[_0x107];
        _0x108 = _0x105(_0x109.mimetype);
    }

    return _0x108;
}

const _0x10a = () => {
    return (typeof process !== 'undefined' &&
        process.versions?.node !== null &&
        typeof process.versions.bun === 'undefined' &&
        typeof globalThis.Deno === 'undefined');
};

export const uploadWithNodeHttp = async ({ url: _0x10b, filePath: _0x10c, headers: _0x10d, timeoutMs: _0x10e, agent: _0x10f }, _0x110 = 0) => {
    if (_0x110 > 5) {
        throw new Error('Too many redirects');
    }

    const _0x111 = new _0x2f(_0x10b);
    const _0x112 = _0x111.protocol === 'https:' ? await import('https') : await import('http');
    const _0x113 = await _0x7a.stat(_0x10c);
    const _0x114 = _0x113.size;

    return new Promise((_0x115, _0x116) => {
        const _0x117 = _0x112.request({
            hostname: _0x111.hostname,
            port: _0x111.port || (_0x111.protocol === 'https:' ? 443 : 80),
            path: _0x111.pathname + _0x111.search,
            method: 'POST',
            headers: {
                ..._0x10d,
                'Content-Length': _0x114
            },
            agent: _0x10f,
            timeout: _0x10e
        }, _0x118 => {
            if (_0x118.statusCode && _0x118.statusCode >= 300 && _0x118.statusCode < 400 && _0x118.headers.location) {
                _0x118.resume();

                const _0x119 = new _0x2f(_0x118.headers.location, _0x10b).toString();

                _0x115(uploadWithNodeHttp({
                    url: _0x119,
                    filePath: _0x10c,
                    headers: _0x10d,
                    timeoutMs: _0x10e,
                    agent: _0x10f
                }, _0x110 + 1));

                return;
            }

            let _0x11a = '';

            _0x118.on('data', _0x11b => (_0x11a += _0x11b));

            _0x118.on('end', () => {
                try {
                    _0x115(JSON.parse(_0x11a));
                }
                catch {
                    _0x115(undefined);
                }
            });
        });

        _0x117.on('error', _0x116);

        _0x117.on('timeout', () => {
            _0x117.destroy();
            _0x116(new Error('Upload timeout'));
        });

        const _0x11c = _0x5e(_0x10c);
        _0x11c.pipe(_0x117);

        _0x11c.on('error', _0x11d => {
            _0x117.destroy();
            _0x116(_0x11d);
        });
    });
};

const _0x11e = async ({ url: _0x11f, filePath: _0x120, headers: _0x121, timeoutMs: _0x122, agent: _0x123 }) => {
    const _0x124 = _0x5e(_0x120);
    const _0x125 = _0x0d.toWeb(_0x124);

    const _0x126 = typeof _0x123?.dispatch === 'function' ? _0x123 : undefined;

    const _0x127 = await fetch(_0x11f, {
        ...(_0x126 ? { dispatcher: _0x126 } : {}),
        method: 'POST',
        body: _0x125,
        headers: _0x121,
        duplex: 'half',
        signal: _0x122 ? AbortSignal.timeout(_0x122) : undefined
    });

    try {
        return await _0x127.json();
    }
    catch {
        return undefined;
    }
};

const _0x128 = async (_0x129, _0x12a) => {
    if (_0x10a()) {
        _0x12a?.debug('Using Node.js https module for upload (avoids undici buffering bug)');
        return _0x129 ? uploadWithNodeHttp(_0x129) : undefined;
    }
    else {
        _0x12a?.debug('Using web-standard Fetch API for upload');
        return _0x11e(_0x129);
    }
};

export const getWAUploadToServer = ({ customUploadHosts: _0x12b, fetchAgent: _0x12c, logger: _0x12d, options: _0x12e }, _0x12f) => {
    return async (_0x130, { mediaType: _0x131, fileEncSha256B64: _0x132, timeoutMs: _0x133, newsletter: _0x134 }) => {
        let _0x135 = await _0x12f(false);
        let _0x136;

        const _0x137 = [..._0x12b, ..._0x135.hosts];

        _0x132 = encodeBase64EncodedStringForUpload(_0x132);

        const _0x138 = (() => {
            const _0x139 = _0x12e?.headers;

            if (!_0x139) return {};

            return Array.isArray(_0x139) ? Object.fromEntries(_0x139) : _0x139;
        })();

        const _0x13a = {
            ..._0x138,
            'Content-Type': 'application/octet-stream',
            Origin: _0x4b
        };

        for (const { hostname: _0x13b } of _0x137) {
            _0x12d.debug(`uploading to "${_0x13b}"`);

            const _0x13c = encodeURIComponent(_0x135.auth);
            const _0x13d = _0x134 ? _0x7e : _0x6d;
            const _0x13e = _0x134 ? '&server_thumb_gen=1' : '';

            const _0x13f = `https://${_0x13b}${_0x13d[_0x131]}/${_0x132}?auth=${_0x13c}&token=${_0x132}${_0x13e}`;

            let _0x140;

            try {
                _0x140 = await _0x128({
                    url: _0x13f,
                    filePath: _0x130,
                    headers: _0x13a,
                    timeoutMs: _0x133,
                    agent: _0x12c
                }, _0x12d);

                if (_0x140?.url || _0x140?.direct_path) {
                    _0x136 = {
                        mediaUrl: _0x140.url,
                        directPath: _0x140.direct_path,
                        meta_hmac: _0x140.meta_hmac,
                        handle: _0x140.handle,
                        fbid: _0x140.fbid,
                        ts: _0x140.ts,
                        thumbnailDirectPath: _0x140.thumbnail_info?.thumbnail_direct_path,
                        thumbnailSha256: _0x140.thumbnail_info?.thumbnail_sha256
                    };

                    break;
                }
                else {
                    _0x135 = await _0x12f(true);
                    throw new Error(`upload failed, reason: ${JSON.stringify(_0x140)}`);
                }
            }
            catch (_0x141) {
                const _0x142 = _0x13b === _0x137[_0x135.hosts.length - 1]?.hostname;

                _0x12d.warn({
                    trace: _0x141?.stack,
                    uploadResult: _0x140
                }, `Error in uploading to ${_0x13b} ${_0x142 ? '' : ', retrying...'}`);
            }
        }

        if (!_0x136) {
            throw new _0x1a('Media upload failed on all hosts', { statusCode: 500 });
        }

        return _0x136;
    };
};

const _0x143 = (_0x144) => {
    return _0x3e(_0x144, 32, { info: 'WhatsApp Media Retry Notification' });
};

export const encryptMediaRetryRequest = (_0x145, _0x146, _0x147) => {
    const _0x148 = { stanzaId: _0x145.id };
    const _0x149 = _0x3a.ServerErrorReceipt.encode(_0x148).finish();
    const _0x14a = _0x3c.randomBytes(12);
    const _0x14b = _0x143(_0x146);
    const _0x14c = _0x2d(_0x149, _0x14b, _0x14a, Buffer.from(_0x145.id));

    const _0x14d = {
        tag: 'receipt',
        attrs: {
            id: _0x145.id,
            to: _0x0b(_0x147),
            type: 'server-error'
        },
        content: [
            {
                tag: 'encrypt',
                attrs: {},
                content: [
                    { tag: 'enc_p', attrs: {}, content: _0x14c },
                    { tag: 'enc_iv', attrs: {}, content: _0x14a }
                ]
            },
            {
                tag: 'rmr',
                attrs: {
                    jid: _0x145.remoteJid,
                    from_me: (!!_0x145.fromMe).toString(),
                    participant: _0x145.participant || undefined
                }
            }
        ]
    };

    return _0x14d;
};

export const decodeMediaRetryNode = (_0x14e) => {
    const _0x14f = _0x8f(_0x14e, 'rmr');

    const _0x150 = {
        key: {
            id: _0x14e.attrs.id,
            remoteJid: _0x14f.attrs.jid,
            fromMe: _0x14f.attrs.from_me === 'true',
            participant: _0x14f.attrs.participant
        }
    };

    const _0x151 = _0x8f(_0x14e, 'error');

    if (_0x151) {
        const _0x152 = +_0x151.attrs.code;

        _0x150.error = new _0x1a(`Failed to re-upload media (${_0x152})`, {
            data: _0x151.attrs,
            statusCode: getStatusCodeForMediaRetry(_0x152)
        });
    }
    else {
        const _0x153 = _0x8f(_0x14e, 'encrypt');
        const _0x154 = _0x9a(_0x153, 'enc_p');
        const _0x155 = _0x9a(_0x153, 'enc_iv');

        if (_0x154 && _0x155) {
            _0x150.media = {
                ciphertext: _0x154,
                iv: _0x155
            };
        }
        else {
            _0x150.error = new _0x1a('Failed to re-upload media (missing ciphertext)', { statusCode: 404 });
        }
    }

    return _0x150;
};

export const decryptMediaRetryData = ({ ciphertext: _0x156, iv: _0x157 }, _0x158, _0x159) => {
    const _0x15a = _0x143(_0x158);
    const _0x15b = _0x1c(_0x156, _0x15a, _0x157, Buffer.from(_0x159));

    return _0x3a.MediaRetryNotification.decode(_0x15b);
};

export const getStatusCodeForMediaRetry = (_0x15c) => _0x15d[_0x15c];

const _0x15d = {
    [_0x3a.MediaRetryNotification.ResultType.SUCCESS]: 200,
    [_0x3a.MediaRetryNotification.ResultType.DECRYPTION_ERROR]: 412,
    [_0x3a.MediaRetryNotification.ResultType.NOT_FOUND]: 404,
    [_0x3a.MediaRetryNotification.ResultType.GENERAL_ERROR]: 418
};
