import { Boom } from '@hapi/boom';
import { proto } from '../../WAProto/index.js';
import { getBinaryNodeChild, isJidGroup } from '../WABinary/index.js';




export const MAX_STATUS_MENTIONS = 5;





const UNWRAPPED_GROUP_STATUS_KEYS = new Set([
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
]);
 
const FUTURE_PROOF_KEYS = new Set([
    'ephemeralMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'documentWithCaptionMessage'
]);




export const isGroupStatusAddon = (message) => Object.keys(message).some(key => {
    const content = message[key];
    if (!content) {
        return false;
    }
    if (UNWRAPPED_GROUP_STATUS_KEYS.has(key)) {
        return true;
    }
    const inner = FUTURE_PROOF_KEYS.has(key) ? content.message : undefined;
    return !!inner && isGroupStatusAddon(inner);
});




const markGroupStatusContent = (message) => {
    for (const key of Object.keys(message)) {
        const content = message[key];
        if (key === 'conversation' || !content || typeof content !== 'object') {
            continue;
        }
        if (FUTURE_PROOF_KEYS.has(key)) {
            const wrapper = content;
            if (wrapper.message) {
                return { ...message, [key]: { ...wrapper, message: markGroupStatusContent(wrapper.message) } };
            }
            continue;
        }
        const withContext = content;
        return {
            ...message,
            [key]: { ...withContext, contextInfo: { ...(withContext.contextInfo || {}), isGroupStatus: true } }
        };
    }
    return message;
};








export const wrapGroupStatusMessage = (message) => {
    if (isGroupStatusAddon(message)) {
        return message;
    }
    const { messageContextInfo, ...rest } = message;
    let inner = rest;
    if (typeof inner.conversation === 'string') {
        inner.extendedTextMessage = { text: inner.conversation };
        delete inner.conversation;
    }
    inner = markGroupStatusContent(inner);
    return {
        groupStatusMessageV2: { message: inner },
        ...(messageContextInfo ? { messageContextInfo } : {})
    };
};
 
export const hasGroupStatusWrapper = (message) => !!message?.groupStatusMessageV2?.message || !!message?.groupStatusMessage?.message;





export const isGroupStatusStanza = (node) => {
    if (!isJidGroup(node.attrs.from)) {
        return false;
    }
    return node.tag === 'status' || getBinaryNodeChild(node, 'meta')?.attrs.is_group_status === 'true';
};
 
export const isGroupStatusMessage = (msg) => msg.isGroupStatus === true || hasGroupStatusWrapper(msg.message);





export const generateStatusMentionMessage = (statusKey, target) => {
    if (!statusKey.id) {
        throw new Boom('Status mention needs the status message ID', { statusCode: 400 });
    }
    const inner = {
        message: {
            protocolMessage: {
                key: { remoteJid: statusKey.remoteJid, fromMe: statusKey.fromMe, id: statusKey.id },
                type: proto.Message.ProtocolMessage.Type.STATUS_MENTION_MESSAGE
            }
        }
    };
    return isJidGroup(target) ? { groupStatusMentionMessage: inner } : { statusMentionMessage: inner };
};
 
export const getStatusMentionMetaAttrs = (target) => isJidGroup(target) ? { is_group_status_mention: 'true' } : { is_status_mention: 'true' };




export const getStatusMention = (message) => {
    const group = message?.groupStatusMentionMessage?.message?.protocolMessage;
    const user = message?.statusMentionMessage?.message?.protocolMessage;
    const protocol = group || user;
    if (protocol?.type !== proto.Message.ProtocolMessage.Type.STATUS_MENTION_MESSAGE) {
        return undefined;
    }
    return { statusId: protocol.key?.id ?? undefined, statusKey: protocol.key ?? undefined, isGroupMention: !!group };
};
