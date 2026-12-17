import { AudioPlayerStatus, CallStatus, createAudioPlayer, createAudioResource, createCallManager, entersState } from 'baileys-voip'
import { jidNormalizedUser, isJidGroup, isJidNewsletter } from '../WABinary/index.js'

const MAX_ALLOWED_CALL_MS = 300000
const MIN_COOLDOWN_MS = 30000
const DEFAULT_CALL_MS = 90000
const DEFAULT_RING_TIMEOUT_MS = 30000

function normalizeJid(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${label} must be a WhatsApp JID`)
  const jid = jidNormalizedUser(value.trim())
  if (!jid || isJidGroup(jid) || isJidNewsletter(jid) || !jid.includes('@')) {
    throw new TypeError(`${label} must be a direct user JID`)
  }
  return jid
}

function createSocketAdapter(sock) {
  return Object.assign(Object.create(sock), {
    getStatus: () => sock.ws?.isOpen ? 'open' : 'close'
  })
}

export function createVoiceCallManager(sock, options = {}) {
  if (!sock?.ws || !sock?.authState || !sock?.signalRepository || !sock?.ev) {
    throw new TypeError('A connected Skelton socket is required')
  }

  const ownerJids = new Set((options.ownerJids || []).map(value => normalizeJid(value, 'ownerJids entry')))
  const allowedJids = new Set((options.allowedJids || []).map(value => normalizeJid(value, 'allowedJids entry')))
  if (!ownerJids.size) throw new TypeError('ownerJids must contain at least one owner JID')
  if (!allowedJids.size) throw new TypeError('allowedJids must contain at least one consented recipient JID')

  const cooldownMs = Math.max(MIN_COOLDOWN_MS, Number(options.cooldownMs) || 60000)
  const maxCallMs = Math.min(MAX_ALLOWED_CALL_MS, Math.max(10000, Number(options.maxCallMs) || DEFAULT_CALL_MS))
  const ringTimeoutMs = Math.min(45000, Math.max(10000, Number(options.ringTimeoutMs) || DEFAULT_RING_TIMEOUT_MS))
  const manager = createCallManager(createSocketAdapter(sock))

  let activeSession = null
  let nextCallAt = 0
  let destroyed = false

  const assertOwner = actorJid => {
    const actor = normalizeJid(actorJid, 'actorJid')
    if (!ownerJids.has(actor)) throw new Error('Only configured owners can control voice calls')
  }

  const releaseSession = session => {
    if (session.timer) clearTimeout(session.timer)
    if (activeSession === session) activeSession = null
    session.player?.stop()
  }

  const finishSession = session => {
    if (session.ending) return session.ending
    session.ending = Promise.resolve().then(async () => {
      if (session.timer) clearTimeout(session.timer)
      session.player?.stop()
      try {
        await session.call?.hangup()
      } finally {
        if (activeSession === session) activeSession = null
      }
    })
    return session.ending
  }
  
  const api = {
    async placeAudioCall({ actorJid, targetJid, audioSource }) {
      assertOwner(actorJid)
      if (destroyed) throw new Error('Voice call manager is closed')
      const target = normalizeJid(targetJid, 'targetJid')
      if (!allowedJids.has(target)) throw new Error('Recipient is not on the consented recipient allowlist')
      if (activeSession) throw new Error('Another voice call is already active')
      if (Date.now() < nextCallAt) throw new Error('Voice call cooldown is active')
      if (typeof audioSource !== 'string' && (!audioSource || typeof audioSource.pipe !== 'function')) {
        throw new TypeError('audioSource must be a file path or readable stream')
      }
      const session = { target, call: null, player: null, timer: null, ending: null }
      activeSession = session
      try {
        const call = await manager.place(target, { video: false })
        session.call = call
        const player = createAudioPlayer()
        session.player = player
        call.once(CallStatus.Ended, () => releaseSession(session))
        player.once(AudioPlayerStatus.Idle, () => {
          if (activeSession === session) void finishSession(session)
        })
        player.once('error', () => {
          if (activeSession === session) void finishSession(session)
        })
        try {
          await entersState(call, CallStatus.Active, ringTimeoutMs)
        } catch (error) {
          await finishSession(session).catch(() => {})
          throw error
        }
        call.subscribe(player)
        player.play(createAudioResource(audioSource))
        session.timer = setTimeout(() => void finishSession(session), maxCallMs)
        session.timer.unref?.()
        nextCallAt = Date.now() + cooldownMs
        return {
          callId: call.id,
          target,
          status: 'active',
          maxDurationMs: maxCallMs
        }
      } catch (error) {
        if (session.call) await finishSession(session).catch(() => {})
        else if (activeSession === session) activeSession = null
        throw error
      }
    },

    async endCall(actorJid) {
      assertOwner(actorJid)
      if (!activeSession) return false
      await finishSession(activeSession)
      return true
    },

    async destroy() {
      if (destroyed) return
      destroyed = true
      if (activeSession) await finishSession(activeSession).catch(() => {})
      await manager.destroy()
    },

    get activeCall() {
      if (!activeSession) return null
      return {
        callId: activeSession.call?.id || null,
        target: activeSession.target
      }
    }
  }

  return api
}
