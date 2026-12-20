








 
export type AddonUseCase = 'Poll Vote' | 'Enc Reaction' | 'Enc Comment' | 'Event Response' | 'Event Edit' | 'Poll Edit' | 'Poll Add Option' | 'Message Edit';
export type AddonJidPair = {
    originalSender: string;
    addonSender: string;
};
export type BotMessageCandidate = {
    msgId: string;
    targetSender: string;
    botJid: string;
};
export type CandidateDecryptResult = {
    plaintext: Uint8Array;
    index: number;
};
export interface MessageSecretCrypto {
    deriveAddonKey(messageSecret: Uint8Array, stanzaId: string, originalSender: string, addonSender: string, useCase: AddonUseCase): Uint8Array;
    encryptAddon(plaintext: Uint8Array, messageSecret: Uint8Array, iv: Uint8Array, stanzaId: string, pair: AddonJidPair, useCase: AddonUseCase): Uint8Array;
     
    decryptAddon(encPayload: Uint8Array, iv: Uint8Array, messageSecret: Uint8Array, stanzaId: string, candidates: AddonJidPair[], useCase: AddonUseCase): CandidateDecryptResult;
    deriveBotMessageKey(messageSecret: Uint8Array, candidate: BotMessageCandidate): Uint8Array;
    encryptBotMessage(plaintext: Uint8Array, messageSecret: Uint8Array, iv: Uint8Array, candidate: BotMessageCandidate): Uint8Array;
     
    decryptBotMessage(encPayload: Uint8Array, iv: Uint8Array, messageSecret: Uint8Array, candidates: BotMessageCandidate[]): CandidateDecryptResult;
}
 
export declare const nodeMessageSecretCrypto: MessageSecretCrypto;
 
export declare const wasmMessageSecretCrypto: MessageSecretCrypto | undefined;
export declare const messageSecretCrypto: MessageSecretCrypto;
