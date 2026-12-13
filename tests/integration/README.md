# Web frontend integration tests

Real `mmo-cr-external-frontend` + real backends + real MongoDB, Redis and S3 emulator, all in local Docker.
Only Entra ID is replaced. Nothing here touches a CDP environment.

```bash
npm run test:integration          # published defradigital/* images (CI default)
npm run test:integration:local    # build from the sibling repos in mmo-cr-workspace
INTEGRATION_KEEP_STACK=1 npm run test:integration   # leave the stack running to debug
INTEGRATION_REUSE_STACK=1 npx playwright test -c playwright.integration.config.ts <spec>   # rerun against it
npx playwright test -c playwright.integration.config.ts --ui   # watch tests step by step
```

Requires Docker. The full suite (43 tests, 4 of them `fixme` findings) takes about 3 minutes once the images are pulled.
Tests run in two Playwright projects: `integration`, then `resilience`, which stops and restarts containers.

## How it works

| Step                       | What happens                                                                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `global-setup.ts`          | Generates a per-run RSA signing key, publishes its JWKS and discovery document via the `oidc-stub` container, then `docker compose up --wait`                                |
| `reference-data-bootstrap` | One-shot container that loads the reference-data service's committed seed files (`resources/reference-data/seed`) into S3                                                    |
| `integrationFixture.ts`    | Extends `commonfixture`, so every page object and flow is reused. Each browser context starts signed in (see Authentication). Adds `catchRecordingDb` for MongoDB assertions |
| Spec                       | Drives the UI and asserts on what the user sees, compared with the seeded data                                                                                               |
| `global-teardown.ts`       | `docker compose down -v`, so the next run starts from empty databases                                                                                                        |

### Stack (`compose.integration.yml`)

| Service                                       | Role                                                                                                                 |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `external-frontend`                           | System under test, on `http://localhost:3300`                                                                        |
| `reference-data` + `reference-data-bootstrap` | Real service, seeded S3 (`floci`)                                                                                    |
| `catch-recording`                             | Real service + MongoDB                                                                                               |
| `user-profile`                                | Real service: roles for every token are looked up here (`AUTHORIZATION_*`). Its own mock role data is used unchanged |
| `oidc-stub`                                   | nginx serving only the discovery document and JWKS. The backends validate tokens exactly as they do against Entra    |
| `mongodb`, `redis`, `floci`                   | Infrastructure                                                                                                       |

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

One spec per page group. Each test drives the UI and asserts on what the user sees **and** what was
persisted (MongoDB, Redis, S3 artifacts), plus an accessibility check on each page it visits.

| Spec                         | Pages                                                                       | Verifies                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `referenceData.spec.ts`      | select vessel                                                               | Offered vessels are exactly the seeded active vessels (frontend → reference-data → S3, real token + role lookup)                 |
| `catchRecordJourney.spec.ts` | whole journey                                                               | Submitted record in `catch-records`: status, owner, vessel, trip, gear, area, species, JSON and PDF artifacts                    |
| `tripDetails.spec.ts`        | select vessel, trip date, departure/return date                             | Draft created; same-day and multi-day dates saved with the trip section; future date rejected and not saved                      |
| `ports.spec.ts`              | departure/return port, add/remove port                                      | Favourite ports in `vessel-profiles`; ports saved as reference-data snapshots; searched ports saved on trip and favourites       |
| `gears.spec.ts`              | gear selection, add/remove gear                                             | Favourite gears; gear saved with measurement as characteristic snapshot; two gears saved separately                              |
| `statisticalArea.spec.ts`    | statistical area, other, `/map-data/*`                                      | Map layers match the seeded GeoJSON (ports layer derived from ports with coordinates); area saved; unknown code rejected         |
| `species.spec.ts`            | species selection, add/remove species, catch not landed, species not landed | Favourite species; search incl. scientific-name fallback; weights saved; invalid weight rejected; catch kept onboard saved       |
| `checkAnswers.spec.ts`       | check your details                                                          | Review shows the saved record; change from review updates only that answer; submitted once even after Back                       |
| `records.spec.ts`            | records, draft, record details                                              | Statuses match MongoDB; deleted draft removed from MongoDB; draft resumes; PDF receipt matches the stored artifact checksum (S3) |
| `amendRecord.spec.ts`        | edit reason, edit review, history                                           | Second submission, new artifacts, amendment reason, history events and page; reason required                                     |
| `account.spec.ts`            | account, add skipper, skipper details/check/confirmation, remove skipper    | User, seeded vessels and favourites shown; skippers saved and removed in `vessel-profiles`; names required                       |
| `session.spec.ts`            | sign out, protected and public pages                                        | Sign-out deletes the Redis session; protected pages redirect to sign in; untrusted token signs the user out                      |
| `resilience.spec.ts`         | records, select vessel                                                      | Backend stopped or unresponsive → 503 page within the timeout, recovery afterwards                                               |

Not covered here: static and placeholder pages (about, guidance, cookies, privacy, change email/address/contact
number/vessel owner, reset password), Entra sign-in and forgotten password, and the confirm-same-port page
(only shown when the live journey has a previous trip's port). These stay in the `tests/ui` E2E suite.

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

| #   | Service         | Finding                                                                                                                                                                                                                                                                                         |
| --- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 ★ | catch-recording | **Vessel-scoped authorisation not enforced on draft creation.** `POST /v1/catch-records` only checks `catch-record.create` on _any_ vessel, then validates the vessel against reference-data's full list. A user who only skippers SEA SPRAY can create a draft for it (`tripDetails.spec.ts`). |
| 2 ★ | frontend        | **Account lists every vessel as "Vessel owned"** and "Vessels skipper of" as N/A, regardless of the user's roles (`account.spec.ts`).                                                                                                                                                           |
| 3 ★ | frontend        | **Gear measurement range not enforced.** Mesh size 1 mm is accepted (reference-data says 20–300). Catch-recording rejects it with `VALUE_OUT_OF_RANGE`, and the user only sees "The catch record is not ready. Check your answers." (`gears.spec.ts`).                                          |
| 4   | catch-recording | The range check may be skipped for string values: `"1"` was accepted where the number `1` was rejected.                                                                                                                                                                                         |
| 5 ★ | frontend        | Skipper confirmation heading reads "Skipper added for vessel **selected vessel**" (`account.spec.ts`).                                                                                                                                                                                          |
| 6   | frontend        | Accessibility: account links have doubled accessible names ("Add skipper skipper", "Add port port"); the skipper declaration is a single radio button rather than a checkbox.                                                                                                                   |
| 7   | frontend        | The record history page shows raw event codes and ISO timestamps (for example `DRAFT_CREATED — 2026-12-13T17:41:52.597Z`).                                                                                                                                                                      |
| 8   | frontend        | Error pages show only "503 / Something went wrong", not GOV.UK's "Sorry, there is a problem with the service" pattern.                                                                                                                                                                          |
| 9   | test repo       | `locales/en.ts` is behind the latest frontend copy, for example the edit-reason error message, which affects `tests/ui` against environments running `latest`.                                                                                                                                  |
| 10  | workspace       | The workspace clones (frontend, user-profile) were behind the published images; `mmo-cr-catch-recording-service` pins `mongodb` 7.6.0, which has a critical advisory (fixed in 7.9+).                                                                                                           |

## Notes

- Published images are `linux/amd64` only, so they run under emulation on Apple silicon.
- `npm run test:integration:local` builds whatever is checked out in the sibling repos. Pull them first:
  the workspace clones were behind `latest` when this suite was written.
- The seed files are read from `../../backend/mmo-cr-reference-data-service/resources`. Set `REFERENCE_DATA_REPO`
  to change it. CI must check that repo out, because the published image doesn't contain `resources/`.
