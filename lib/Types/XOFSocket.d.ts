import type { Agent } from 'https';
import { proto } from '../../WAProto/index.js';
import type { URL } from 'url';
import type { ILogger } from '../Utils/logger.js';
import type { AuthenticationState, LIDMapping, SignalAuthState, TransactionCapabilityOptions } from './XOFAuth.js';
import type { GroupMetadata } from './XOFGroupMetadata.js';
import { type MediaConnInfo, type WAMessageKey } from './XOFMessage.js';
import type { SignalRepositoryWithLIDStore } from './XOFSignal.js';
import type { DisconnectInitiator } from './XOFState.js';
export type WAVersion = [number, number, number];
export type WABrowserDescription = [string, string, string];
export type CacheStore = {
     
    get<T>(key: string): Promise<T> | T | undefined;
     
    set<T>(key: string, value: T): Promise<void> | void | number | boolean;
     
    del(key: string): void | Promise<void> | number | boolean;
     
    flushAll(): void | Promise<void>;
    close?: () => void;
};
export type PossiblyExtendedCacheStore = CacheStore & {
    mget?: <T>(keys: string[]) => Promise<Record<string, T | undefined>>;
    mset?: <T>(entries: {
        key: string;
        value: T;
    }[]) => Promise<void> | void | number | boolean;
    mdel?: (keys: string[]) => void | Promise<void> | number | boolean;
};
export type PatchedMessageWithRecipientJID = proto.IMessage & {
    recipientJid?: string;
};
export type NoiseCertificateRoot = {
     
    publicKey: Uint8Array;
     
    serial?: number;
};




export type RecentMessageCacheOptions = {
    



    maxMessages?: number;
    




    ttlMs?: number;
};
export type SocketConfig = {
    



    newsletterAutoManager?: boolean;
    

    getStatusSessionMode?: () => 0 | 1 | 2 | 3;
     
    waWebSocketUrl: string | URL;
    



    noiseCertificateRoot?: NoiseCertificateRoot;
     
    connectTimeoutMs: number;
     
    defaultQueryTimeoutMs: number | undefined;
     
    keepAliveIntervalMs: number;
    









    autoConnect?: boolean;
    





    reconnect?: boolean | ReconnectPolicy;
    


    mobile?: boolean;
     
    agent?: Agent;
     
    logger: ILogger;
     
    version: WAVersion;
     
    browser: WABrowserDescription;
     
    pushName?: string;
     
    fetchAgent?: Agent;
    


    printQRInTerminal?: boolean;
     
    emitOwnEvents: boolean;
    




    autoImportGroupHistory?: boolean;
     
    customUploadHosts: MediaConnInfo['hosts'];
     
    retryRequestDelayMs: number;
     
    maxMsgRetryCount: number;
     
    qrTimeout?: number;
     
    auth: AuthenticationState;
     
    shouldSyncHistoryMessage: (msg: proto.Message.IHistorySyncNotification) => boolean;
     
    transactionOpts: TransactionCapabilityOptions;
     
    markOnlineOnConnect: boolean;
     
    countryCode: string;
     
    mediaCache?: CacheStore;
    


    msgRetryCounterCache?: CacheStore;
     
    userDevicesCache?: PossiblyExtendedCacheStore;
     
    callOfferCache?: CacheStore;
     
    placeholderResendCache?: CacheStore;
    




    scheduledMessageCache?: CacheStore;
     
    linkPreviewImageThumbnailWidth: number;
     
    syncFullHistory: boolean;
     
    fireInitQueries: boolean;
    



    generateHighQualityLinkPreview: boolean;
     
    enableAutoSessionRecreation: boolean;
     
    enableRecentMessageCache: boolean;
    

















    recentMessageCache?: RecentMessageCacheOptions;
    




    shouldIgnoreJid: (jid: string) => boolean | undefined;
    


    patchMessageBeforeSending: (msg: proto.IMessage, recipientJids?: string[]) => Promise<PatchedMessageWithRecipientJID[] | PatchedMessageWithRecipientJID> | PatchedMessageWithRecipientJID[] | PatchedMessageWithRecipientJID;
     
    appStateMacVerification: {
        patch: boolean;
        snapshot: boolean;
    };
     
    options: RequestInit;
    





















    getMessage: (key: WAMessageKey) => Promise<proto.IMessage | undefined>;
     
    cachedGroupMetadata: (jid: string) => Promise<GroupMetadata | undefined>;
    makeSignalRepository: (auth: SignalAuthState, logger: ILogger, pnToLIDFunc?: (jids: string[]) => Promise<LIDMapping[] | undefined>) => SignalRepositoryWithLIDStore;
};
export type ReconnectContext = {
     
    error: Error | undefined;
     
    statusCode: number | undefined;
     
    initiatedBy: DisconnectInitiator;
     
    attempt: number;
     
    isLoggedIn: boolean;
};
 
export type ReconnectPolicy = (context: ReconnectContext) => number | false;
