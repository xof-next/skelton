import { proto } from '../../WAProto/index.js'

 
export const GROUP_HISTORY_TOGGLE_ACTION = 'group_history_toggle'

 
export const GroupHistoryToggleMode = {
	UNKNOWN: 0,
	ON: 1,
	OFF: 2
} as const

export type GroupHistoryToggleAction = proto.SyncActionValue.IGroupHistoryToggleAction

 
export type SyncActionValueWithGroupHistoryToggle = proto.ISyncActionValue

export const decodeSyncActionData = (bytes: Uint8Array): proto.ISyncActionData => proto.SyncActionData.decode(bytes)

export const encodeSyncActionData = (data: proto.ISyncActionData): Uint8Array =>
	proto.SyncActionData.encode(data).finish()
