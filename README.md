# LifeLink

LifeLink is a donation coordination prototype for India. It supports communication with healthcare institutions and does not facilitate organ or tissue trading or direct public matching.

## Stack

PERN with Prisma ORM, Vite, Tailwind CSS, React Router and Lucide icons.

## Project structure

```text
client/
  public/                 Illustration assets
  src/                    React layout, routes and styles
  vite.config.js          Development API proxy
server/
  src/                    Express API
  prisma/schema.prisma    PostgreSQL data model
  prisma/seed.js          Fictional demonstration records
  .env.example            Local configuration template
```

## Local setup

Requirements include Node.js 20.19+ or 22.12+, npm and a local PostgreSQL instance.

1. Run `npm install` from the repository root.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` to your local database.
3. Run `npm run db:generate`.
4. Run `npm run db:migrate` and enter an initial migration name when prompted.
5. Run `npm run db:seed`.
6. Run `npm run dev` and open the Vite URL printed in the terminal.

The API defaults to port 4000. The Vite proxy forwards requests under `/api` to that port. If you change the API port, update the proxy in `client/vite.config.js` too.

## Phase 1 scope

- Responsive home page, navigation, public information pages and a basic institution directory.
- Express health, impact and verified-institution endpoints.
- PostgreSQL schema for the requested entities and role types.
- Repeatable seed with fictional institutions, inventory, role records and example cases.

The seed records are demonstration data. Institution verification labels and impact figures in a seeded database are fictional. The role records are not working login accounts. Authentication, role enforcement and private document handling remain unimplemented. Do not deploy this prototype with real patient information.

QR cards, escalation, admin analytics and multilingual support are planned for subsequent phases.

## Phase 2 blood workflows

- Register blood donor interest at `/donor`.
- Submit an emergency blood request at `/blood/request`.
- Browse reported inventory by group, component, city or location at `/blood/inventory`.
- Prepare a device-local inventory plan at `/blood/inventory-draft`. Drafts do not publish inventory.
- Requests use exact group and component matching, with city or distance filtering and reported unit counts. Clinical compatibility and availability require confirmation by the treating institution.
- Potential duplicates are flagged using group, component, city and a two-hour window. A flag is a review signal and does not establish that two requests refer to the same incident.
- New requests expire after 24 hours. A server sweep runs on startup and every minute.

After pulling schema changes, run `npm run db:generate` and `npm run db:migrate` before starting the server. Run `npm test` for the dependency-free utility tests.

Donor interest registrations are separate from the seeded user records. Account linking, availability updates and live inventory editing require authenticated hospital and donor workflows. Do not use real patient data in this prototype.

## Phase 3 hospital workspace

Open `/hospital-portal` for the fictional hospital dashboard. It includes an overview, priority-sorted alerts, case progression, inventory editing and response-time estimates. Demo changes are stored in the browser and synchronize across tabs on the same device. Simulate alert creates a fictional incoming case.

The server routes new blood requests to a verified institution with matching stock and assigned staff, records status history and creates in-app notification records. Unrouted requests are retried every minute. Internal workflows support case acknowledgement, coordination, fulfillment and inventory updates with audit records. Email, SMS and push adapters return a not-configured result.

The dashboard is a standalone demonstration. Live case access, inventory publishing, notification streaming and account-specific case actions require authenticated integration. The internal workflow functions are not exposed as public case endpoints.

Run the schema migration before starting the updated server.

## Phase 4 organ and tissue assistance

- Open `/organ` for assistance options, `/family-assistance` for guided deceased-donor family support, or `/donation-enquiry` for general organ and tissue enquiries.
- The three-step intake records a coordination acknowledgement and creates an enquiry. It does not certify medical eligibility or capture legal consent to donation.
- Enquiries are routed to verified transplant centres with assigned coordinators, using distance when coordinates are supplied and city otherwise. Unrouted enquiries are retried with the blood routing sweep.
- The hospital demo includes fictional donation alerts and coordination status transitions.
- The server records status history and supports internal enquiry progression. Live coordinator access and account-specific status tracking remain unavailable without authentication.

No medical documents are uploaded or stored through the intake. Private document handling remains pending. Consult [NOTTO’s transplant manual](https://notto.mohfw.gov.in/WriteReadData/Portal/News/848_1_NOTTO_TRANSPLANT_MANUAL-final_version.pdf) for official coordination guidance.

## Phase 5

- `/donor-card` records donation intentions and creates a printable QR reference card. The QR contains an opaque card ID, and the card does not establish legal consent.
- Set `ESCALATION_SECONDS` in `server/.env` to configure the unacknowledged routing delay (30–86400 seconds, default 300). The server checks every 30 seconds and routes to the next eligible institution when available. Existing routed cases without a routing attempt are skipped.
- `/admin` shows 30-day aggregate response analytics and a local administrative demo. Hospital and admin actions remain demonstration-only until authenticated integration.
- Use the language selector for English and Hindi. Navigation, home, key form labels and consent notices are translated. Other text falls back to English.

Run `npm install` after the new QR dependency, then regenerate Prisma and migrate the schema before starting the server.

## Verification

The production frontend build, Prisma schema validation, Prisma client generation and all 11 unit tests passed. The initial migration and demo seed were applied to the configured Neon database. Read-only smoke tests passed for health, impact, institutions, blood inventory and analytics.

The seed contains fictional institutions and role records. Live authenticated workflows and private uploads remain incomplete.

For repeatable API checks, start the server and run `npm run smoke` in another terminal. Set `LIFELINK_API_URL` to override the default `http://127.0.0.1:4000`. The smoke checks use read-only HTTP requests.

## Public endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Process health |
| `GET /api/impact` | Aggregate counts from the database |
| `GET /api/institutions` | Public fields of verified institutions |
| `GET /api/blood/inventory` | Reported inventory with optional filters |
| `POST /api/blood/donors` | Register donor interest |
| `POST /api/blood/requests` | Submit a blood request and obtain inventory matches |
| `POST /api/blood/matches` | Preview exact-group inventory matches |

Official information resources are [NOTTO](https://notto.mohfw.gov.in/) and [e-RaktKosh](https://eraktkosh.mohfw.gov.in/).
