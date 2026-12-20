import type { AuthenticationState, SignalDataTypeMap } from '../Types';
import type { ILogger } from './logger';







export type MigrateAuthStateResult = {
    creds: {
        copied: boolean;
    };
    counts: Partial<Record<keyof SignalDataTypeMap, number>>;
    verified: boolean;
    warnings: string[];
};
export type MigrateAuthStateOptions = {
    from: AuthenticationState;
    to: AuthenticationState;
     
    batchSize?: number;
    




    skipExisting?: boolean;
    logger?: ILogger;
    






    verify?: boolean;
};





















export declare function migrateAuthState({ from, to, batchSize, skipExisting, logger, verify }: MigrateAuthStateOptions): Promise<MigrateAuthStateResult>;
