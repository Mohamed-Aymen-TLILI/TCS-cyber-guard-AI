# TCS-cyber-guard-AI

**Vigie — check suspicious messages and contribute to collective digital protection.**

An MVP built for the Lausanne Swiss AI Weeks Hackathon. The application analyzes suspicious messages with Apertus, explains risk indicators, provides recommendations, and supports voluntary community reporting.

This is an independent prototype. No official affiliation with TCS is claimed.

## Features

- Text, URL and phone number analysis.
- Screenshot upload, camera capture and OCR.
- Manual `.eml` email import.
- Automatic masking of common identifiers, with text review before AI submission for images and emails.
- Validated, structured AI assessments with recommendations and explicit uncertainty.
- Community reports, threat correlation, alerts and statistics.
- Filters by date, canton and risk level.
- Private team test library, separate from community reports.
- English, French, German, Italian and Romansh interfaces.
- Expo Go compatibility and a browser version.

## Quick start

### Prerequisites

- Git.
- Docker Desktop running Linux containers.
- Node.js 24 LTS and npm.
- Available ports:
  - `8080`: backend API.
  - `8082`: browser interface.
  - `5433`: local PostgreSQL access.
  - `8081`: Expo development server, when used.
- Java 21 only if building or testing the backend outside Docker. Maven is provided through the wrapper.

Clone the private repository:

```sh
git clone https://github.com/Mohamed-Aymen-TLILI/TCS-cyber-guard-AI.git
cd TCS-cyber-guard-AI
```

Access to the private repository is required.

### 1. Start the backend

Create the root `.env` file from `.env.example` without overwriting an existing configuration.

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

The first build downloads dependencies and may take several minutes.

Check the API:

[http://localhost:8080/api/health](http://localhost:8080/api/health)

Expected response:

```json
{"status":"UP"}
```

If startup fails:

```sh
docker compose ps
docker compose logs --tail 80 backend
```

The default **demo** mode requires no API key. It uses a simple heuristic and clearly identified synthetic data, not a live AI assessment.

### 2. Start the browser interface

Open a second terminal at the repository root:

```sh
cd mobile
npm ci
npm run team
```

Open:

[http://localhost:8082](http://localhost:8082)

Keep Docker and this terminal running.

To test on multiple phones:

1. Connect the phones and computer to the same Wi-Fi network.
2. Open `http://YOUR_COMPUTER_IP:8082` in Safari or Chrome.
3. Use the computer’s Wi-Fi address, not a VirtualBox or WSL address.

The server prints available network addresses. No Expo account is required for the browser version.

If necessary, allow port `8082` through the firewall on the trusted private network.

### 3. Enable live Apertus analysis

Edit the `.env` file at the **repository root**:

```dotenv
AI_MODE=live
PUBLICAI_API_KEY=YOUR_LOCAL_API_KEY
PUBLICAI_BASE_URL=https://api.publicai.co/v1
PUBLICAI_MODEL=swiss-ai/apertus-v1.5-8b
PUBLICAI_USER_AGENT=TCS-cyber-guard-AI/0.1 Lausanne-Hackathon
FINGERPRINT_KEY=YOUR_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
```

Replace the placeholder values.

Generate a random secret using Node.js:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `FINGERPRINT_KEY`, then recreate the backend:

```sh
docker compose up -d --force-recreate backend
```

The API key stays on the backend. Never commit it or place it in an `EXPO_PUBLIC_*` variable.

The backend rejects the demonstration fingerprint key in live mode. Provider failures do not silently fall back to synthetic assessments.

Live analysis depends on Public AI availability and account quotas.

### 4. Run with Expo Go

Inside `mobile`, copy `.env.example` to `.env` if it does not already exist.

Set:

```dotenv
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:8080
```

From the `mobile` directory:

```sh
npx expo start --lan --clear
```

Scan the QR code using an Expo Go version compatible with SDK 58.

The computer and phone must be on the same network. On a phone, `localhost` refers to the phone itself.

Allow local network access and, if necessary, ports `8080` and `8081` on the private network.

If Expo requires authentication, run:

```sh
npx expo login
```

Use the same account in Expo Go for that session. For team testing without a shared Expo account, use the browser version on port `8082`.

## Suggested jury demonstration

1. Select a language.
2. Paste this synthetic example:

   ```text
   Urgent: pay CHF 1.90 at https://parcel-demo.example/pay to release your parcel.
   ```

3. Consent to analysis and review the assessment, detected indicators and recommendations.
4. Import a screenshot containing the same message.
5. Review and edit the extracted text before separately consenting to AI analysis.
6. In **demo mode**, voluntarily report the example with an optional canton.
7. Explore community alerts and filter statistics by date, canton and risk.
8. Use **Team tests** to evaluate examples with Apertus without creating community reports.

The `.example` domain is synthetic and is never visited.

Demonstration data is labeled and separated from live community data.

## Private team test library

Set a separate random secret of at least 32 characters in the root `.env`:

```dotenv
TEAM_LIBRARY_TOKEN=YOUR_RANDOM_TEAM_ACCESS_CODE
```

Recreate the backend:

```sh
docker compose up -d --force-recreate backend
```

Each team member enters this code in the application.

The library supports:

- Reviewed and redacted examples.
- Synthetic, redacted TCS or other redacted sources.
- Human labels: known scam, verified legitimate or uncertain.
- Separate consent for shared storage and AI evaluation.
- Comparison of expected and observed results.
- Separate counts for false positives, false negatives, inconclusive results and failures.

Evaluations do not create community reports or alerts.

Examples are retained for 30 days, with hourly cleanup, and can be deleted manually. The library supports up to 200 examples and retains up to 20 evaluation attempts per example.

## Architecture

The backend is a **modular monolith** built with Java 21 and Spring Boot.

```text
backend/       Spring Boot API, OCR, AI integration, persistence and tests
mobile/        Expo / TypeScript application and interface tests
docs/          Architecture, API reference, security and validation
scripts/       PowerShell demonstration utilities
compose.yaml   Backend and PostgreSQL services
.env.example   Backend configuration template without real secrets
```

Backend modules:

| Module | Responsibility |
|---|---|
| `analysis` | Input validation, redaction, indicator extraction and structured AI assessments |
| `ocr` | Image validation and local Tesseract processing |
| `email` | Safe MIME text extraction and authenticated inbound webhook |
| `community` | HMAC fingerprints, voluntary reports, correlation, statistics and retention |
| `evaluation` | Private examples and isolated evaluation results |
| `config` | HTTP errors, request limits, CORS and client configuration |

The Expo application shares interface code across iOS, Android and the browser.

The browser server forwards only allowlisted API routes to the backend. Submitted URLs are never used as proxy destinations.

## API documentation

With the backend running:

- [Swagger UI](http://localhost:8080/swagger-ui.html)
- [OpenAPI JSON](http://localhost:8080/v3/api-docs)

Main endpoints:

| Endpoint | Purpose |
|---|---|
| `POST /api/analyze/text` | Analyze submitted text |
| `POST /api/analyze/url` | Analyze a URL without visiting it |
| `POST /api/analyze/phone` | Assess a submitted phone number |
| `POST /api/prepare/image` | Extract and redact screenshot text for review |
| `POST /api/prepare/email` | Extract and redact an EML subject and body for review |
| `POST /api/reports` | Submit a voluntary community report |
| `GET /api/campaigns` | Retrieve correlated campaigns |
| `GET /api/alerts` | Retrieve early warnings |
| `GET /api/statistics` | Retrieve filtered community statistics |
| `GET /api/tests` | Retrieve the protected team library and evaluation statistics |
| `POST /api/tests/examples` | Save a reviewed example |
| `POST /api/tests/evaluate` | Evaluate an example independently of community data |
| `POST /api/tests/delete` | Delete an example and its results |
| `POST /api/email/inbound` | Receive text from a configured external email gateway |

See [the technical reference](docs/REFERENCE.md) for request fields and configuration details.

## Privacy and security

- All submitted content is treated as untrusted data.
- Suspicious URLs are not automatically visited.
- Attachments are not executed.
- Imported email HTML is converted to text without rendering or loading remote images.
- The model receives no tools capable of triggering actions.
- AI responses must match validated structured fields.
- Common identifiers are masked before AI submission.
- Automatic masking is incomplete: users must review remaining private details.
- Ordinary analyses do not store raw messages, screenshots or EML files.
- The team library stores reviewed, redacted text only after explicit storage consent.
- Community correlation uses HMAC fingerprints.
- Location is limited to an optional canton; no GPS tracking is required.
- Secrets belong in local environment variables, never in the repository.

File parsing does not guarantee that every malicious file is harmless. Handle original phishing samples in an isolated analysis environment.

## Tests and builds

### Backend

With Java 21, from `backend`:

Windows:

```powershell
.\mvnw.cmd verify
```

macOS / Linux:

```sh
sh mvnw verify
```

The default backend tests use H2 and a simulated provider. No live API key is required.

PostgreSQL integration tests can use `TEST_DATABASE_URL`, `TEST_DATABASE_USER` and `TEST_DATABASE_PASSWORD`.

**Use a dedicated test database only. The suites delete test analyses and examples.**

### Mobile

From `mobile`:

```sh
npm ci
npm run typecheck
npm test
npx expo export --platform all --max-workers 2
```

### Browser integration tests

Prerequisites: Chrome, a running backend in live mode, a valid Public AI key and a root `.env` file. Configure `TEAM_LIBRARY_TOKEN` to include the private-library scenario.

From `mobile`:

```sh
npm run team:build
npm run test:team
```

These tests combine synthetic intercepted responses for interface behavior with real Apertus calls for selected integration scenarios.

Latest recorded validation, **5 December 2026**:

- 35 backend tests passed.
- 13 mobile tests passed.
- 16 browser scenarios passed.
- Web, iOS and Android exports succeeded.
- PostgreSQL migrations and integration tests passed.

See [validation results and limitations](docs/VALIDATION.md).

## Useful commands

| Action | Command |
|---|---|
| Stop services without deleting the database | `docker compose down` |
| Rebuild the backend | `docker compose up -d --build backend` |
| Apply root environment changes | `docker compose up -d --force-recreate backend` |
| Rebuild the browser interface | `npm run team:build` from `mobile` |
| Start the browser server | `npm run team:serve` from `mobile` |
| Restart Expo with a clean cache | `npx expo start --lan --clear` from `mobile` |

PostgreSQL data is stored in a Docker volume and is not included in Git.

Do not use `docker compose down -v` if the database must be preserved.

## Known limitations

- Assessments communicate uncertainty and are not proof of fraud or safety.
- OCR and automatic redaction can miss information.
- Model accuracy has not been established on a representative labeled dataset.
- Email import is manual. Automatic reception requires an external gateway; no mailbox or outgoing reply service is connected.
- Assistance links to official resources; no expert consultation service is integrated.
- Alerts appear in the application, without push notifications.
- The canton map is illustrative.
- Community reports are unverified and do not represent unique victims.
- The community indicator is the share of selected reports assessed as HIGH, not a national threat score.
- The private library uses a shared access code, not individual accounts.
- The HTTP deployment is intended for a trusted local network.
- Public deployment requires HTTPS, appropriate authentication, moderation and a security review.
- Translations require human review, especially Romansh.
- Installation on a clean computer and complete physical-device testing remain part of final acceptance.

## Technology stack

- Java 21
- Spring Boot 3.5.9
- Spring AI 1.1.2
- Maven Wrapper 3.9.9
- PostgreSQL 17.7 and Flyway
- Tess4J 5.11.0 / Lept4J 1.16.1
- Tesseract provided through Docker
- Angus Mail 2.0.4
- jsoup 1.21.2
- Expo 58.1.1
- React Native 0.88.1
- TypeScript

Dependency versions are defined in the Maven POM files and `mobile/package-lock.json`.

## Additional documentation

The detailed project documents are currently in French:

- [Architecture](docs/ARCHITECTURE.md)
- [API reference and security](docs/REFERENCE.md)
- [Validation](docs/VALIDATION.md)
- [Private repository preparation](docs/REPOSITORY.md)
