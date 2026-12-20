 
export declare const warnDeprecatedGroupModules: () => void;
 
export declare function encrypt(key: Uint8Array, data: Uint8Array, iv: Uint8Array): Buffer;
 
export declare function decrypt(key: Uint8Array, data: Uint8Array, iv: Uint8Array): Buffer;
 
export declare function calculateMAC(key: Uint8Array, data: Uint8Array): Buffer;
 
export declare function deriveSecrets(input: Uint8Array, salt: Uint8Array, info: Uint8Array, chunks?: number): Buffer[];
 
export declare function generateKeyPair(): {
    pubKey: Buffer;
    privKey: Buffer;
};
export declare function calculateSignature(privKey: Uint8Array, message: Uint8Array): Buffer;
 
export declare function verifySignature(pubKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean;
