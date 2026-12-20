import { proto } from '../../WAProto/index.js';
 
export declare const GROUP_HISTORY_TOGGLE_ACTION = "group_history_toggle";
 
export declare const GroupHistoryToggleMode: {
    readonly UNKNOWN: 0;
    readonly ON: 1;
    readonly OFF: 2;
};
export type GroupHistoryToggleAction = proto.SyncActionValue.IGroupHistoryToggleAction;
 
export type SyncActionValueWithGroupHistoryToggle = proto.ISyncActionValue;
export declare const decodeSyncActionData: (bytes: Uint8Array) => proto.ISyncActionData;
export declare const encodeSyncActionData: (data: proto.ISyncActionData) => Uint8Array;
