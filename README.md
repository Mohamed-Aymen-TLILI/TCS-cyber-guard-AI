# TCS-cyber-guard-AI

**Cyber Guard — check suspicious messages and help protect your community.**

MVP for the Lausanne Swiss AI Weeks Hackathon. Analyze text, links, phone numbers, screenshots and emails with Apertus, receive recommendations, submit voluntary reports and explore community trends. This is an independent prototype and does not claim official affiliation with TCS.

## Features

- Text, URL and phone number submissions, screenshots, camera capture and manual `.eml` import.
- OCR, masking of common identifiers and text review before AI processing of images and emails.
- Validated structured AI responses, actionable recommendations and explicit uncertainty.
- Alerts and statistics filtered by date range, canton and risk.
- A private test library, separate from community reports.
- English, French, German, Italian and Romansh interfaces; Expo Go and browser support.

## Install on another computer

### Prerequisites

Git, Docker Desktop with Linux containers, Node.js 24 LTS and npm. Available ports: 8080 (API), 8082 (web), 5433 (local PostgreSQL) and 8081 (Expo). Java 21 is required only to develop or test the backend outside Docker; the Maven wrapper is included.

Clone the private repository and open a terminal at its root. The first build downloads dependencies and may take several minutes.

### 1. Start the backend

Create `.env` from `.env.example` without overwriting an existing configuration.

Windows PowerShell:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --build
```

macOS / Linux:

```sh
test -f .env || cp .env.example .env
docker compose up -d --build
```

Open the [health endpoint](http://localhost:8080/api/health). Expected response: `{"status":"UP"}`. To troubleshoot, run `docker compose ps` and `docker compose logs --tail 80 backend`.

The initial **demo** mode works without an API key. It uses a heuristic and explicitly labeled synthetic data, without calling a real AI model.

### 2. Browser interface — the easiest option for the jury

In a second terminal, starting at the repository root:

```sh
cd mobile
npm ci
npm run team
```

Open the [application](http://localhost:8082). Keep Docker running and leave this terminal open.

On each phone, connect to the same Wi-Fi and open `http://YOUR_PC_IP:8082` in Safari or Chrome. No Expo account is required. The server prints available addresses; choose the Wi-Fi address, not a VirtualBox or WSL address. If necessary, allow port 8082 through the firewall for private networks only.

### 3. Live analysis with Apertus

Edit the **root** `.env` locally:

```dotenv
AI_MODE=live
PUBLICAI_API_KEY=YOUR_LOCAL_API_KEY
PUBLICAI_BASE_URL=https://api.publicai.co/v1
PUBLICAI_MODEL=swiss-ai/apertus-v1.5-8b
PUBLICAI_USER_AGENT=TCS-cyber-guard-AI/0.1 Lausanne-Hackathon
FINGERPRINT_KEY=YOUR_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
```

Replace the placeholder values. Generate a random secret with Node.js:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the output into `FINGERPRINT_KEY`, then run:

```sh
docker compose up -d --force-recreate backend
```

The API key stays on the server: never put it in Git or an `EXPO_PUBLIC_*` variable. The server rejects the demo fingerprint key in live mode. Provider failures do not produce a fabricated fallback verdict. Calls depend on Public AI availability and quotas.

### 4. Expo Go on iPhone or Android

In `mobile`, copy `.env.example` to `.env` if it does not already exist, then set:

```dotenv
EXPO_PUBLIC_API_URL=http://YOUR_PC_IP:8080
```

From that directory, run:

```sh
npx expo start --lan --clear
```

Scan the QR code using an Expo Go version compatible with SDK 58. The computer and phone must be on the same network; `localhost` on a phone refers to the phone itself. Allow local network access and, if necessary, ports 8080/8081 on the private network. If Expo requires authentication, run `npx expo login` and use the same account in Expo Go for that session. For team testing without a shared account, use the browser interface on port 8082.

## Jury demonstration

1. Choose a language and paste: `Urgent: pay CHF 1.90 at https://parcel-demo.example/pay to release your parcel.`
2. Consent to analysis and review the verdict, detected signals and recommendations.
3. Import a screenshot of this text, review the extracted text and separately consent to AI analysis.
4. In **demo** mode, voluntarily report the example with an optional canton, then view alerts and statistics.
5. To evaluate examples with Apertus without creating false community reports, use **Team tests**.

The `.example` domain is fictional and is never visited. Synthetic data is labeled and kept separate from live mode.

To enable the private library, set a separate random secret of at least 32 characters in `TEAM_LIBRARY_TOKEN`, then recreate the backend. Each team member enters this code in the app. Shared storage and sending text to the AI require separate consent.

## Architecture and documentation

```text
backend/       Spring Boot API, OCR, AI, persistence and tests
mobile/        Expo / TypeScript application and UI tests
docs/          Architecture, API, security and validation
scripts/       PowerShell demonstration utilities
compose.yaml   Backend and PostgreSQL services
.env.example   Server configuration without real secrets
```

- [Architecture and data flows](docs/ARCHITECTURE.md)
- [API and security reference](docs/REFERENCE.md)
- [Tests, results and limitations](docs/VALIDATION.md)
- [Preparing the private repository for the jury](docs/REPOSITORY.md)
- [Local Swagger UI](http://localhost:8080/swagger-ui.html) · [OpenAPI JSON](http://localhost:8080/v3/api-docs)

## Useful commands

| Action | Command / directory |
|---|---|
| Stop services without deleting the database | `docker compose down` at the repository root |
| Rebuild the backend | `docker compose up -d --build backend` |
| Update the web interface | `npm run team:build` in `mobile`, then reload |
| Check the mobile app | `npm run typecheck`, then `npm test` in `mobile` |
| Test the backend | `mvnw.cmd verify` (Windows) or `sh mvnw verify` (macOS/Linux), in `backend`, with Java 21 |
| Export all platforms | `npx expo export --platform all --max-workers 2` in `mobile` |

PostgreSQL data is stored in a Docker volume and is not part of the repository. Avoid `docker compose down -v` if you need to preserve it.

## MVP limitations

Masking is heuristic and requires human review. An assessment is not proof of fraud or safety. Suspicious links are never visited and attachments are never executed, but no parser guarantees that every file is harmless: handle genuine samples in an isolated environment.

Email import is manual; the webhook requires an external gateway and no mailbox is connected. The help screen opens official resources and does not include a live expert service. Alerts are not push notifications. The map is illustrative; reports do not represent unique victims or verified fraud cases.

This HTTP deployment is intended for a trusted network. A public launch requires HTTPS, authentication, moderation and a security review, among other measures. Translations, especially Romansh, require human review.

## Technology stack

Java 21 · Spring Boot 3.5.9 · Spring AI 1.1.2 · Maven 3.9.9 · PostgreSQL 17.7 · Flyway · Tess4J 5.11.0 / Lept4J 1.16.1 · Tesseract via Docker · Angus Mail 2.0.4 · jsoup 1.21.2 · Expo 58.1.1 · React Native 0.88.1 · TypeScript.

Versions are pinned in the POM files and `mobile/package-lock.json`. The mobile native modules are compatible with Expo Go.
