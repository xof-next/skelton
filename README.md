# @xof/skelton

A modular WhatsApp Web client library maintained by **XOF**. Skelton provides a WebSocket-based interface for building WhatsApp integrations with message handling, interactive message construction, group and business operations, newsletter capabilities, media utilities, persistent authentication adapters, and optional AI and calling components.

> Skelton is an unofficial integration library. It is not affiliated with, endorsed by, or supported by WhatsApp or Meta.

## Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Authentication & Session Storage](#authentication--session-storage)
- [Core Capabilities](#core-capabilities)
- [Interactive Message Builders](#interactive-message-builders)
- [Newsletter Capabilities](#newsletter-capabilities)
- [AI Integrations](#ai-integrations)
- [Voice & Video Calling](#voice--video-calling)
- [Media & Utility Modules](#media--utility-modules)
- [TypeScript Support](#typescript-support)
- [Optional Integrations](#optional-integrations)
- [Runtime Requirements](#runtime-requirements)
- [Project Information](#project-information)

## Overview

Skelton is designed as a developer-focused toolkit rather than a complete hosted service. It exposes the underlying socket interface alongside reusable utilities and higher-level builders.

Key capabilities include:

- WebSocket connection and WhatsApp session management.
- Message sending, receiving, updates, and event processing.
- Group, community, contact, chat, and business operations.
- Interactive message construction, including buttons and carousels.
- Newsletter management and newsletter status operations.
- Authentication-state adapters for multiple storage systems.
- Protocol, binary, cryptographic, and synchronization utilities.
- Optional AI provider integrations.
- Optional voice and video calling components.

## Installation

```bash
npm install @xof/skelton
```

Skelton uses ESM.

```js
import makeWASocket, {
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} from '@xof/skelton'
```

## Quick Start

```js
import makeWASocket, {
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} from '@xof/skelton'

const { state, saveCreds } = await useMultiFileAuthState('./auth')
const { version } = await fetchLatestBaileysVersion()

const sock = makeWASocket({
  auth: state,
  version
})

sock.ev.on('creds.update', saveCreds)

sock.ev.on('connection.update', ({ connection, qr }) => {
  if (qr) {
    console.log('Scan QR code:', qr)
  }

  if (connection === 'open') {
    console.log('WhatsApp connected')
  }

  if (connection === 'close') {
    console.log('Connection closed')
  }
})

sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type !== 'notify') return

  for (const message of messages) {
    console.log(message)
  }
})
```

## Authentication & Session Storage

Skelton provides several authentication-state adapters.

| Adapter | Description |
|---|---|
| `useMultiFileAuthState` | Multi-file authentication storage |
| `useSingleFileAuthState` | Single-file authentication storage |
| `useMongoDBAuthState` | MongoDB persistence |
| `useMySQLAuthState` | MySQL persistence |
| `usePostgresAuthState` | PostgreSQL persistence |
| `useSQLiteAuthState` | SQLite persistence |
| `useRedisAuthState` | Redis persistence |
| `useNekoDBAuth` | NekoDB integration |

Database adapters require their corresponding database drivers.

## Core Capabilities

### Socket & Connection Management

- WebSocket connection management.
- Connection lifecycle events.
- Credential updates.
- Browser and device configuration.
- Authentication configuration.
- Logging and socket configuration.

### Message Management

- Send and receive messages.
- Message update processing.
- Message key and metadata handling.
- Quoted message support.
- Message retry and acknowledgement utilities.
- Message encoding and decoding.
- Protocol-level message structures.

### Groups & Communities

- Group metadata operations.
- Participant management.
- Group settings.
- Community-related workflows.
- Group event handling.
- Group information synchronization.

### Contacts, Chats & Presence

- Contact information management.
- JID utilities.
- Chat information and synchronization.
- Presence-related operations.
- Identity and account information handling.

### Business Features

Business-related modules provide supporting operations and data structures for business account information and business messaging workflows.

Availability depends on account permissions and server-side support.

## Interactive Message Builders

Skelton includes a modular message-building system for creating structured and interactive WhatsApp content.

### Available Builders

| Builder | Description |
|---|---|
| `MessageBuilder` / `MB` | Main message-building interface |
| `Button` | Interactive button construction |
| `ButtonV2` | Extended button builder |
| `Carousel` | Carousel-style interactive content |
| `AIRich` | Rich interactive content |
| `Toolkit` | Shared builder utilities |

### XOF Custom Builders

- `XOFBaseBuilder`
- `XOFButton`
- `XOFButtonV2`
- `XOFCarousel`
- `XOFToolkit`
- `XOFMessageBuilder`
- `XOFMB`

Example:

```js
import {
  XOFButton,
  XOFButtonV2,
  XOFCarousel,
  XOFToolkit,
  XOFMessageBuilder
} from '@xof/skelton'
```

Interactive payload compatibility depends on the WhatsApp client and server implementation.

## Newsletter Capabilities

Skelton includes dedicated newsletter and channel-related operations.

| Method | Description |
|---|---|
| `newsletterSubscribePremium(jid)` | Requests premium newsletter subscription |
| `newsletterUnsubscribePremium(jid)` | Requests premium newsletter unsubscription |
| `newsletterListPremium(jid)` | Retrieves premium newsletter listing information |
| `sendNewsletterStatus(jid, content, options?)` | Sends a newsletter status update |
| `sendNewsletterStatusReaction(jid, parentServerId, reaction, options?)` | Sends a reaction associated with a newsletter status |
| `revokeNewsletterStatus(jid, statusId, options?)` | Revokes a newsletter status |
| `getNewsletterStatuses(jid, options?)` | Retrieves newsletter status information |
| `getNewsletterStatusUpdates(jid, options?)` | Retrieves newsletter status updates |

Operations depend on server-side availability and account permissions.

## AI Integrations

Skelton provides optional integrations for multiple AI providers.

Supported exports:

- `OpenAIProvider`
- `GeminiProvider`
- `AnthropicProvider`
- `AIPlugin`

These integrations allow applications to incorporate AI-powered functionality through supported providers.

API credentials should be stored securely using environment variables or a secret manager.

## Voice & Video Calling

The `Voip` module provides components for supported calling workflows.

Available components include:

- `VoipClient`
- `makeVoipClient`
- `ActiveCall`
- Call state definitions.
- Call configuration types.
- Audio feeder components.
- Video feeder components.
- Relay transport.
- Signaling components.

Some calling features require additional WebRTC dependencies and compatible runtime environments.

## Media & Utility Modules

Skelton includes utilities for working with WhatsApp media and internal protocol structures.

### Media Processing

- Image processing.
- Audio processing.
- Video processing.
- Sticker generation.
- Sticker-pack utilities.
- Media metadata handling.
- Link-preview generation.
- External advertisement reply metadata.

### Protocol & Encoding

- Message decoding and encoding.
- Binary-node utilities.
- JID processing.
- Protocol constants.
- WhatsApp protobuf definitions.
- Cryptographic utilities.
- Signal-related functionality.

### Synchronization & Performance

- App-state synchronization.
- User synchronization.
- Group metadata utilities.
- Message history helpers.
- Message retry utilities.
- Event buffering.
- Locking and caching utilities.

## TypeScript Support

Skelton includes TypeScript declaration files and type definitions for its major modules.

Supported type areas include:

- Socket configuration.
- Messages and message keys.
- Contacts and groups.
- Business information.
- Authentication.
- Interactive message payloads.
- Synchronization.
- Calling components.

Example:

```ts
import makeWASocket, {
  type WASocket
} from '@xof/skelton'

const sock: WASocket = makeWASocket({
  auth: state
})
```

Refer to the included TypeScript declarations for exact parameter definitions and return types.

## Optional Integrations

Some modules require additional dependencies.

| Integration | Package |
|---|---|
| Image processing | `@napi-rs/image`, `jimp`, or `sharp` |
| Audio decoding | `audio-decode` |
| Voice/video calling | `@roamhq/wrtc` |
| FFmpeg workflows | `fluent-ffmpeg` and FFmpeg |
| Link previews | `link-preview-js` |
| MongoDB storage | `mongodb` |
| MySQL storage | `mysql2` |
| PostgreSQL storage | `pg` |
| Redis storage | `ioredis` |
| SQLite storage | `better-sqlite3` |
| NekoDB storage | `@nekodb/client` |

Install only the dependencies required by your application.

## Runtime Requirements

- Node.js with ESM support.
- Outbound WebSocket connectivity.
- Compatible WhatsApp account and client environment.
- Additional native dependencies for selected modules.

Use a maintained Node.js release and keep dependencies updated.

## Project Information

| Property | Information |
|---|---|
| Package | `@xof/skelton` |
| Maintainer | XOF |
| Repository | [xof-next/skelton](https://github.com/xof-next/skelton) |
| License | MIT |

## Disclaimer

Skelton is an independent, unofficial software library. WhatsApp and Meta are trademarks of their respective owners.

This project is provided as-is, without warranties. Developers are responsible for their implementation, data handling, and compliance with applicable laws and platform terms.

---

Documentation maintained by XOF.
