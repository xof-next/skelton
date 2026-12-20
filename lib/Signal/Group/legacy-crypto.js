




import { aesCbcDecrypt, aesCbcEncrypt, deriveSecrets as deriveSecretChunks, hmacSha256 } from 'libsignal/crypto';
import { calculateSignature as sign, generateKeyPair as generateCurveKeyPair, verifySignature as verify } from 'libsignal/curve';
const toBuffer = (bytes) => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
let warned = false;
 
export const warnDeprecatedGroupModules = () => {
    if (warned)
        return;
    warned = true;
    process.emitWarning("baileys/lib/Signal/Group is deprecated and will be removed in the next major. Group encryption now runs in baileys-core; use the socket's signalRepository (encryptGroupMessage, decryptGroupMessage, processSenderKeyDistributionMessage) instead.", { type: 'DeprecationWarning', code: 'BAILEYS_SIGNAL_GROUP' });
};
warnDeprecatedGroupModules();
 
export function encrypt(key, data, iv) {
    return toBuffer(aesCbcEncrypt(key, data, iv));
}
 
export function decrypt(key, data, iv) {
    return toBuffer(aesCbcDecrypt(key, data, iv));
}
 
export function calculateMAC(key, data) {
    return toBuffer(hmacSha256(key, data));
}
 
export function deriveSecrets(input, salt, info, chunks = 3) {
    if (chunks < 1 || chunks > 3)
        throw new Error('chunks must be between 1 and 3');
    return deriveSecretChunks(input, salt, info, chunks).map(toBuffer);
}
 
export function generateKeyPair() {
    const pair = generateCurveKeyPair();
    return { pubKey: toBuffer(pair.public), privKey: toBuffer(pair.private) };
}
export function calculateSignature(privKey, message) {
    return toBuffer(sign(privKey, message));
}
 
export function verifySignature(pubKey, message, signature) {
    return verify(pubKey, message, signature);
}
