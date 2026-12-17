import type { Readable } from 'node:stream'
import type { WASocket } from '../index.js'

export type VoiceCallManagerOptions = {
  ownerJids: string[]
  allowedJids: string[]
  cooldownMs?: number
  maxCallMs?: number
  ringTimeoutMs?: number
}

export type PlaceAudioCallOptions = {
  actorJid: string
  targetJid: string
  audioSource: string | Readable
}

export type ActiveVoiceCall = {
  callId: string | null
  target: string
} | null

export type VoiceCallManager = {
  placeAudioCall(options: PlaceAudioCallOptions): Promise<{
    callId: string
    target: string
    status: 'active'
    maxDurationMs: number
  }>
  endCall(actorJid: string): Promise<boolean>
  destroy(): Promise<void>
  readonly activeCall: ActiveVoiceCall
}

export declare function createVoiceCallManager(
  sock: WASocket,
  options: VoiceCallManagerOptions
): VoiceCallManager
