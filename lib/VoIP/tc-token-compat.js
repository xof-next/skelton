import { Buffer } from 'node:buffer'
import { buildMergedTcTokenIndexWrite, isTcTokenExpired, resolveIssuanceJid, resolveTcTokenJid, shouldSendNewTcToken, storeTcTokensFromIqResult } from '../Utils/tc-token-utils.js'
import { isHostedLidUser, isHostedPnUser, isJidMetaAI, isLidUser, isPnUser, jidNormalizedUser } from '../WABinary/index.js'

const BOT_PHONE_REGEX = /^1313555\d{4}$|^131655500\d{2}$/
const inFlightIssuances = new WeakMap()

function isRegularUser(jid) {
  if (!jid) return false
  const user = jid.split('@')[0] || ''
  if (user === '0' || BOT_PHONE_REGEX.test(user) || isJidMetaAI(jid)) return false
  return Boolean(isPnUser(jid) || isLidUser(jid) || isHostedPnUser(jid) || isHostedLidUser(jid) || jid.endsWith('@c.us'))
}

export async function readTcToken(sock, jid) {
  try {
    const lidMapping = sock.signalRepository.lidMapping
    const userJid = jidNormalizedUser(jid)
    const storageJid = await resolveTcTokenJid(userJid, lidMapping.getLIDForPN.bind(lidMapping))
    const { [storageJid]: entry } = await sock.authState.keys.get('tctoken', [storageJid])
    if (entry?.token?.length && !isTcTokenExpired(entry.timestamp)) return entry.token
  } catch (error) {
    sock.logger?.debug({ error, jid }, 'VoIP token lookup failed')
  }
}

export async function issueTcTokenIfNeeded(sock, jid) {
  try {
    const userJid = jidNormalizedUser(jid)
    if (!isRegularUser(userJid)) return
    const keys = sock.authState.keys
    const lidMapping = sock.signalRepository.lidMapping
    const getLIDForPN = lidMapping.getLIDForPN.bind(lidMapping)
    const storageJid = await resolveTcTokenJid(userJid, getLIDForPN)
    let pending = inFlightIssuances.get(keys)
    if (!pending) {
      pending = new Set()
      inFlightIssuances.set(keys, pending)
    }
    if (pending.has(storageJid)) return
    pending.add(storageJid)
    try {
      const { [storageJid]: entry } = await keys.get('tctoken', [storageJid])
      if (!shouldSendNewTcToken(entry?.senderTimestamp)) return
      const timestamp = Math.floor(Date.now() / 1000)
      const issueJid = await resolveIssuanceJid(
        userJid,
        Boolean(sock.serverProps?.lidTrustedTokenIssueToLid),
        getLIDForPN,
        lidMapping.getPNForLID.bind(lidMapping)
      )
      const result = await sock.issuePrivacyTokens([issueJid], timestamp)
      await storeTcTokensFromIqResult({ result, fallbackJid: storageJid, keys, getLIDForPN })
      await keys.transaction(async () => {
        const { [storageJid]: currentEntry } = await keys.get('tctoken', [storageJid])
        const indexWrite = await buildMergedTcTokenIndexWrite(keys, [storageJid])
        await keys.set({
          tctoken: {
            ...indexWrite,
            [storageJid]: {
              token: Buffer.alloc(0),
              ...currentEntry,
              senderTimestamp: timestamp
            }
          }
        })
      }, `tctoken:${storageJid}`)
    } finally {
      pending.delete(storageJid)
    }
  } catch (error) {
    sock.logger?.debug({ error, jid }, 'VoIP token issuance failed')
  }
}
