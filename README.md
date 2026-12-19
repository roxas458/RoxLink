# RoxLink

Web-first communication platform.

## 0.2.0 development preview

Community creation, owner-managed channels, profiles, moderation endpoints, chat and theme settings. Localization is partial. Friends, direct messages, invitations and voice are not implemented. Not ready for public deployment.

## Local development

Use Node.js 22+ and PostgreSQL. Create a database and apply both SQL files in order:

```sh
psql "$DATABASE_URL" -f server/schema.sql
psql "$DATABASE_URL" -f server/migrations/002.sql
npm install
```

Copy .env.example to .env and configure DATABASE_URL and APP_ORIGIN. Run npm run dev and open http://localhost:5173. For a production-style local build use npm run build and npm start, with APP_ORIGIN matching the served origin. Build and integration testing remain pending.

## Mobile installation (PWA)

- iOS: open https://roxlink.onrender.com in Safari, tap Share, then Add to Home Screen.
- Android: open the same URL in Chrome, open the menu, then Install app or Add to Home screen if available.
- Internet access is required for messaging. Offline mode only displays a connection fallback; private messages are not cached by the service worker.
