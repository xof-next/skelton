import { normalizeExternalAdReply } from '../../Utils/external-ad-reply.js';
export class BaseBuilder {
    _title = '';
    _subtitle = '';
    _body = '';
    _footer = '';
    _contextInfo = {};
    _extraPayload = {};
    setTitle(title) {
        if (typeof title !== 'string') {
            throw new TypeError('Title must be a string');
        }
        this._title = title;
        return this;
    }
    setSubtitle(subtitle) {
        if (typeof subtitle !== 'string') {
            throw new TypeError('Subtitle must be a string');
        }
        this._subtitle = subtitle;
        return this;
    }
    setBody(body) {
        if (typeof body !== 'string') {
            throw new TypeError('Body must be a string');
        }
        this._body = body;
        return this;
    }
    setFooter(footer) {
        if (typeof footer !== 'string') {
            throw new TypeError('Footer must be a string');
        }
        this._footer = footer;
        return this;
    }
    setContextInfo(obj) {
        if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
            throw new TypeError('ContextInfo must be a plain object');
        }
        this._contextInfo = obj;
        return this;
    }
    addPayload(obj) {
        if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
            throw new TypeError('Payload must be a plain object');
        }
        Object.assign(this._extraPayload, obj);
        return this;
    }
}
 
export const findLastIndexOf = (items, predicate) => {
    for (let index = items.length - 1; index >= 0; index -= 1) {
        if (predicate(items[index])) {
            return index;
        }
    }
    return -1;
};




export const withDefaultBizNode = (defaultNode, additionalNodes = []) => additionalNodes.some(node => node?.tag === 'biz') ? [...additionalNodes] : [defaultNode, ...additionalNodes];





export const builderContextInfo = (contextInfo) => contextInfo?.externalAdReply
    ? { ...contextInfo, externalAdReply: normalizeExternalAdReply(contextInfo.externalAdReply) }
    : contextInfo;
