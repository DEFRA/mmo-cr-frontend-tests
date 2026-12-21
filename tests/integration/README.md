# Web frontend integration tests

Real `mmo-cr-external-frontend` + real backends + real MongoDB, Redis and S3 emulator, all in local Docker.
Only Entra ID is replaced. Nothing here touches a CDP environment.

To see each test step by step (calls, containers and assertions), open
[integration-test-explorer.html](../../../../docs/architecture/integration-test-explorer.html) in a browser.

```bash
npm run test:integration          # published defradigital/* images (CI default)
npm run test:integration:local    # build from the sibling repos in mmo-cr-workspace
INTEGRATION_KEEP_STACK=1 npm run test:integration   # leave the stack running to debug
INTEGRATION_PULL=0 npm run test:integration         # skip pulling images (offline); results may be stale
INTEGRATION_REUSE_STACK=1 npx playwright test -c playwright.integration.config.ts <spec>   # rerun against it
npx playwright test -c playwright.integration.config.ts --ui   # watch tests step by step
```

Requires Docker. The full suite (51 tests, 5 of them `fixme` findings) takes about 3 minutes once the images are pulled.
Tests run in two Playwright projects: `integration`, then `resilience`, which stops and restarts containers.

## Layout

| Folder          | Contents                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| `catch-record/` | Creating a catch record: trip details, ports, gears, statistical area, species, check answers, submit |
| `records/`      | Records list, record details, amendments and access to other users' records                           |
| `account/`      | Your account and skipper pages                                                                        |
| `platform/`     | Reference data, session handling and resilience (backend outages)                                     |
| `support/`      | Global setup/teardown and stack, token, session and artifact helpers                                  |

## How it works

| Step                         | What happens                                                                                                                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `support/global-setup.ts`    | Generates a per-run RSA signing key, publishes its JWKS and discovery document via the `oidc-stub` container, removes anything a crashed run left behind, then `docker compose up --pull always --wait` (torn down again if startup fails) |
| `reference-data-bootstrap`   | One-shot container that loads the reference-data service's committed seed files (`resources/reference-data/seed`) into S3                                                                                                                  |
| `integrationFixture.ts`      | Extends `commonfixture`, so every page object and flow is reused. Each browser context starts signed in (see Authentication). Adds `catchRecordingDb` for MongoDB assertions                                                               |
| Spec                         | Drives the UI and asserts on what the user sees, compared with the seeded data                                                                                                                                                             |
| `support/global-teardown.ts` | `docker compose down -v`, so the next run starts from empty databases                                                                                                                                                                      |

### Stack (`compose.integration.yml`)

| Service                                       | Role                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `external-frontend`                           | System under test, on `http://localhost:3300`                                                                                                                                                                                                                                                                 |
| `reference-data` + `reference-data-bootstrap` | Real service, seeded S3 (`floci`)                                                                                                                                                                                                                                                                             |
| `catch-recording`                             | Real service + MongoDB                                                                                                                                                                                                                                                                                        |
| `user-profile`                                | Real service: roles for every token are looked up here (`AUTHORIZATION_*`). Its own mock role data is used unchanged. `AUTH_BYPASS_TOKEN_VERIFICATION=true` mirrors `cdp-app-config` (dev) because the other backends don't send a token to the role lookup yet; remove it when user-profile drops the bypass |
| `oidc-stub`                                   | **Fake sign-in server** that stands in for Microsoft Entra. An nginx container that publishes only the public signing key (JWKS) and discovery document, so the backends can check a token is genuine exactly as they do against Entra. It shows no sign-in page and issues no tokens                         |
| `mongodb`, `redis`, `floci`                   | Infrastructure                                                                                                                                                                                                                                                                                                |

`mmo-cr-authentication-service` is not needed: no service in the web frontend path calls it.

### Authentication

The frontend signs in through Entra native authentication on a fixed `https://<tenant>.ciamlogin.com` host.
That host can't be redirected without changing the app, and all changes are kept to this repo.
So the sign-in UI is **not** part of this suite, because it is covered by the E2E tests in `tests/ui`.

Instead, `support/session.ts` writes the same session the sign-in controller would write. That is the
`@hapi/yar` store in Redis, under the `@hapi/catbox-redis` key `mmo-cr-external-frontend:!%40hapi%2Fyar:<id>`,
plus the Iron-sealed `session` cookie. The session carries a real RS256 access token, which both backends
verify against the stub JWKS, then authorise through user-profile. If the frontend changes its session
keys, cache name or Redis prefix, update `support/session.ts`.

| Identity                | `oid`        | Used for                                                                              |
| ----------------------- | ------------ | ------------------------------------------------------------------------------------- |
| Test user (Nusirat)     | `ce7a00d3-…` | Browser session token, sent to both backends. Owner of ACHILLES, Skipper of SEA SPRAY |
| Service identity (Paul) | `04095ff8-…` | `REFERENCE_DATA_SERVICE_TOKEN` used by catch-recording                                |

Both users are seeded in `mmo-cr-user-profile-service`. The test user must own ACHILLES, the account page's default
vessel, because saving favourites needs the Owner role.
Both backends share one audience (`api://mmo-cr-integration`), because the frontend sends the same token to each.

## Tests

Specs are grouped by feature, one spec per page group. Each test drives the UI and asserts on what the user sees **and** what was
persisted (MongoDB, Redis, S3 artifacts), plus an accessibility check on each page it visits.

| Spec                                      | Pages                                                                       | Verifies                                                                                                                                                                                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platform/referenceData.spec.ts`          | select vessel                                                               | Offered vessels are exactly the seeded active vessels (frontend → reference-data → S3, real token + role lookup)                                                                                                                                                    |
| `catch-record/catchRecordJourney.spec.ts` | whole journey, confirmation                                                 | Submitted record in `catch-records` (status, owner, vessel, trip, gear, area, species, JSON and PDF artifacts); confirmation shows the reference and downloads the stored PDF; two gears submitted with their own area and species; confirmation needs a submission |
| `catch-record/tripDetails.spec.ts`        | select vessel, trip date, departure/return date                             | Draft created; same-day and multi-day dates saved with the trip section; future date rejected and not saved                                                                                                                                                         |
| `catch-record/ports.spec.ts`              | departure/return port, add/remove port, confirm same port                   | Favourite ports in `vessel-profiles`; ports saved as reference-data snapshots; searched ports saved on trip and favourites; a resumed draft confirms its saved port (yes keeps it, no lets the user pick another, which is saved)                                   |
| `catch-record/gears.spec.ts`              | gear selection, add/remove gear                                             | Favourite gears; gear saved with measurement as characteristic snapshot; two gears saved separately                                                                                                                                                                 |
| `catch-record/statisticalArea.spec.ts`    | statistical area, other, `/map-data/*`                                      | Map layers match the seeded GeoJSON (ports layer derived from ports with coordinates); area saved; unknown code rejected; single area by id ★                                                                                                                       |
| `catch-record/species.spec.ts`            | species selection, add/remove species, catch not landed, species not landed | Favourite species; search incl. scientific-name fallback; weights saved; invalid weight rejected; catch kept onboard saved                                                                                                                                          |
| `catch-record/checkAnswers.spec.ts`       | check your details                                                          | Review shows the saved record; changing the return port or a species weight from the review updates only that answer; submitted once even after Back                                                                                                                |
| `records/records.spec.ts`                 | records, draft, record details                                              | Statuses match MongoDB; deleted draft removed from MongoDB; draft resumes; PDF receipt matches the stored artifact checksum (S3)                                                                                                                                    |
| `records/amendRecord.spec.ts`             | edit reason, edit review, history                                           | Second submission, new artifacts, amendment reason, history events and page; reason required                                                                                                                                                                        |
| `records/recordAccess.spec.ts`            | records, record details, history, receipt download                          | Another user's record (seeded in MongoDB) is not listed and can't be opened, its history read or its PDF downloaded (403/404)                                                                                                                                       |
| `account/account.spec.ts`                 | account, add skipper, skipper details/check/confirmation, remove skipper    | User, seeded vessels and favourites shown; skippers saved and removed in `vessel-profiles`; names required                                                                                                                                                          |
| `platform/session.spec.ts`                | sign out, protected and public pages                                        | Sign-out deletes the Redis session; protected pages redirect to sign in; untrusted token signs the user out                                                                                                                                                         |
| `platform/resilience.spec.ts`             | records, select vessel                                                      | Backend stopped or unresponsive → 503 page within the timeout, recovery afterwards                                                                                                                                                                                  |

Not covered here: static and placeholder pages (about, guidance, cookies, privacy, change email/address/contact
number/vessel owner, reset password), Entra sign-in and forgotten password. These stay in the `tests/ui` E2E suite.

### Pending coverage

| Priority | Item                                                                                       | Why it is pending                                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medium   | Choosing a statistical area by clicking the map                                            | The map opens around the departure port; the committed seed has no sub-rectangle near any seeded port (map shows `29E5x` near Plymouth, seed has `27D8x`). Needs a seed area there |
| Medium   | Record actions replayed with a used `actionKey` (resume, delete, edit, complete)           | Needs a way to capture and replay the form's action key; covered by service tests today                                                                                            |
| Medium   | Change links from the review for gear, area and catch kept onboard                         | Same pattern as the return port and species weight tests; not yet written                                                                                                          |
| Low      | History page content and accessibility                                                     | Blocked on finding 7 (raw event codes); add once the page has its final design                                                                                                     |
| Low      | Resilience for user-profile, Redis and S3 outages                                          | Only catch-recording and reference-data outages are covered                                                                                                                        |
| Low      | Smoke (200 + accessibility) for static pages: about, guidance, cookies, privacy, change-\* | Static content, no backend; covered by `tests/ui`                                                                                                                                  |

`test.fixme` marks the correct behaviour for each open finding below; remove it when the finding is fixed.

## Test data

Use [test-data/integrationData.ts](../../test-data/integrationData.ts), not `test-data/testData.ts`. The stack is
seeded from reference-data's small committed seed: 3 vessels, 3 ports, 3 gears, 3 species and one statistical
area. Most CDP values in `testData.ts` don't exist in that seed.

## Adding a test

1. Use `test`/`expect` from `fixtures/integrationFixture.ts`, and the existing page objects and flows.
2. Seed what the test needs and assert on what the user sees. Also assert on what was persisted (Mongo / API) where relevant.
3. Keep tests order-independent: the whole stack is disposed only at the end of the run.

Each test starts with no favourites or skippers on the seeded vessels (reset in MongoDB by the fixture), so set up
what it needs with `test.use({ testFavourites, reuseExistingFavourites: false })` or through the UI.

## Findings

Issues this suite surfaced, to raise with the service teams. Those with a `fixme` test are marked ★.

| #    | Service         | Finding                                                                                                                                                                                                                                                                                                      |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 ★  | catch-recording | **Vessel-scoped authorisation not enforced on draft creation.** `POST /v1/catch-records` only checks `catch-record.create` on _any_ vessel, then validates the vessel against reference-data's full list. A user who only skippers SEA SPRAY can create a draft for it (`catch-record/tripDetails.spec.ts`). |
| 2 ★  | frontend        | **Account lists every vessel as "Vessel owned"** and "Vessels skipper of" as N/A, regardless of the user's roles (`account/account.spec.ts`).                                                                                                                                                                |
| 3 ★  | frontend        | **Gear measurement range not enforced.** Mesh size 1 mm is accepted (reference-data says 20–300). Catch-recording rejects it with `VALUE_OUT_OF_RANGE`, and the user only sees "The catch record is not ready. Check your answers." (`catch-record/gears.spec.ts`).                                          |
| 4    | catch-recording | The range check may be skipped for string values: `"1"` was accepted where the number `1` was rejected.                                                                                                                                                                                                      |
| 5 ★  | frontend        | Skipper confirmation heading reads "Skipper added for vessel **selected vessel**" (`account/account.spec.ts`).                                                                                                                                                                                               |
| 6    | frontend        | Accessibility: account links have doubled accessible names ("Add skipper skipper", "Add port port"); the skipper declaration is a single radio button rather than a checkbox.                                                                                                                                |
| 7    | frontend        | The record history page shows raw event codes and ISO timestamps (for example `DRAFT_CREATED — 2026-12-13T17:41:52.597Z`).                                                                                                                                                                                   |
| 8    | frontend        | Error pages show only "503 / Something went wrong", not GOV.UK's "Sorry, there is a problem with the service" pattern.                                                                                                                                                                                       |
| 9    | test repo       | `locales/en.ts` is behind the latest frontend copy, for example the edit-reason error message, which affects `tests/ui` against environments running `latest`.                                                                                                                                               |
| 10   | workspace       | The workspace clones (frontend, user-profile) were behind the published images; `mmo-cr-catch-recording-service` pins `mongodb` 7.6.0, which has a critical advisory (fixed in 7.9+).                                                                                                                        |
| 11 ★ | frontend        | **`/map-data/statistical-areas/{id}` always answers 503.** Reference-data returns the raw ArcGIS feature (`OBJECTID`, `sub_code`), but the frontend's item validator requires a feature `id` and `properties.code` (`catch-record/statisticalArea.spec.ts`).                                                 |
| 12   | frontend        | The map draws sub-rectangles from a grid bundled in the frontend, not from reference data. Picking one that reference data doesn't have shows a bare 400 page ("Select a statistical area available from the Reference Data Service" is only logged), instead of an error message on the map page.           |
| 13   | test stack      | `compose up` never pulled, so runs used whatever `latest` was cached locally (10–11 Dec): the suite was green while the current images could not start. Setup now pulls, and clears a crashed run's leftovers.                                                                                               |

## Notes

- Published images are `linux/amd64` only, so they run under emulation on Apple silicon.
- The reference-data seed is mounted from the sibling clone, so it must match the image version: a stale clone fails
  `reference-data-bootstrap` with `structural-validation` errors. Pull it before running.
- `npm run test:integration:local` builds whatever is checked out in the sibling repos. Pull them first:
  the workspace clones were behind `latest` when this suite was written.
- The seed files are read from `../../backend/mmo-cr-reference-data-service/resources`. Set `REFERENCE_DATA_REPO`
  to change it. CI must check that repo out, because the published image doesn't contain `resources/`.
