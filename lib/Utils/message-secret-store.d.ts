import type { proto } from '../../WAProto/index.js';
import type { LIDMappingStore } from '../Signal/lid-mapping';
import type { ChatMutation, SignalKeyStore, WAMessage, WAMessageKey } from '../Types';
import type { ILogger } from './logger';
import { type MessageAddonParent } from './message-addon';
 
export declare const getEphemeralExpiration: (message: proto.IMessage | null | undefined) => number | undefined;








export declare const getMessageSecretKeyId: (key: WAMessageKey, meId: string | undefined) => string | undefined;


















export declare class MessageSecretStore {
    private readonly keys;
    private readonly getMeId;
    private readonly logger?;
     
    private readonly lidMapping?;
    private readonly recent;
    private pending;
     
    private inFlight;
     
    private failedDeletes;
     
    private deletes;
    private flushScheduled;
    private retryTimer;
    private retryDelayMs;
    private closed;
     
    private readonly runDetached;
     
    private writes;
     
    private chatDeletes;
    private chatDeleteRun;
    constructor(keys: SignalKeyStore, getMeId: () => string | undefined, logger?: ILogger, 
     
    lidMapping?: Pick<LIDMappingStore, "getLIDForPN" | "getPNForLID"> | undefined);
     
    remember(key: WAMessageKey, message: proto.IMessage | null | undefined, timestampS?: number, ephemeralS?: number | undefined): void;
     
    rememberMessages(messages: Iterable<WAMessage>): void;
     
    get(key: WAMessageKey): Promise<MessageAddonParent | undefined>;
    




    flush(): Promise<void>;
     
    private write;
     
    close(): void;
    






    forget(keys: WAMessageKey[]): any;
    






    forgetChat(jid: string, untilS?: number): any;
    



    applySyncAction({ syncAction, index }: ChatMutation): any;
    private deleteQueuedChats;
     
    private idsOf;
     
    private forms;
     
    private findIds;
    private read;
     
    private deleteNow;
     
    private drop;
    private serial;
    private scheduleRetry;
    private scheduleFlush;
}
