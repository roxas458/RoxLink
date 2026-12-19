<div align="center">

<img src="apps/web/public/icon.svg" width="96" alt="RoxLink logo">

# RoxLink

**A web-first platform for communities, conversations, and connections.**

[Open RoxLink](https://roxlink.onrender.com) · [Report an issue](https://github.com/roxas458/RoxLink/issues)

![Version](https://img.shields.io/badge/development-0.9.0-6875e8)
![License](https://img.shields.io/badge/license-MIT-6875e8)
[![Build](https://github.com/roxas458/RoxLink/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/roxas458/RoxLink/actions/workflows/validate.yml)

</div>

## About

RoxLink brings community spaces and personal conversations together in a browser-based application. Built around a modular architecture, it supports desktop and mobile browsers without requiring a native installation.

## Features

| Communities | Messaging | Personalization |
| --- | --- | --- |
| Community creation and invitations | Real-time channel chat | Custom profiles and avatars |
| Channels and categories | Friends and direct messages | Light and dark themes |
| Roles and permissions | Replies, reactions and pinned messages | English and Russian interface |
| Moderation and audit logs | Message search and attachments | Mobile-friendly PWA |

## Architecture

RoxLink uses an npm workspace monorepo with a React frontend, an Express backend, PostgreSQL persistence and WebSocket communication.

```text
RoxLink/
├── apps/
│   ├── web/          # React + TypeScript + Vite
│   └── server/       # Express, WebSocket, PostgreSQL
├── packages/
│   ├── protocol/     # Shared data types
│   └── ui/           # Shared React components
├── tests/            # Automated regression tests
├── scripts/          # Build utilities
└── server/index.js   # Deployment compatibility entry point
```

## Getting started

Requirements: Node.js 22+, npm and PostgreSQL.

```sh
git clone https://github.com/roxas458/RoxLink.git
cd RoxLink
npm install
```

Copy `.env.example` to `.env` and configure `DATABASE_URL`, `PORT` and `APP_ORIGIN`. Create the PostgreSQL database before starting the application. The server initializes the schema and applies migrations on startup.

```sh
npm run dev
```

Open [localhost:5173](http://localhost:5173).

For a production-style build:

```sh
npm test
npm run build
npm start
```

Set `APP_ORIGIN` to the actual served origin (for example, `http://localhost:3000` for a local production-style run).

## Mobile experience

RoxLink can be installed as a Progressive Web App:

- **iOS:** Safari → Share → Add to Home Screen.
- **Android:** Chrome → menu → Install app or Add to Home screen.

Messaging requires an internet connection. The offline fallback does not cache private conversations.

## Development

| Release | Focus |
| --- | --- |
| 0.7.0 | Modular architecture and shared workspaces |
| 0.8.0 | Real-time direct messages, delivery receipts, typing indicators and social experience |
| 0.9.0 | Private group chats, group avatars, opt-in discovery and social notifications |
| Future | Further mobile improvements and platform expansion |

Voice and video calls are not currently supported. RoxLink is under active development; automated builds do not replace full security and device testing.

## License

Released under the [MIT License](LICENSE).

<div align="center">

**RoxLink** · Built for connected communities.

</div>
