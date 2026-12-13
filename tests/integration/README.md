# Web frontend integration tests

Real `mmo-cr-external-frontend` + real backends + real MongoDB, Redis and S3 emulator, all in local Docker.
Only Entra ID is replaced. Nothing here touches a CDP environment.

```bash
npm run test:integration          # published defradigital/* images (CI default)
npm run test:integration:local    # build from the sibling repos in mmo-cr-workspace
INTEGRATION_KEEP_STACK=1 npm run test:integration   # leave the stack running to debug
```

Requires Docker. The run takes about 30 seconds once the images are pulled.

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

| Spec                         | Verifies                                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `referenceData.spec.ts`      | Frontend → reference-data → S3 with real token validation and role lookup. The select vessel page offers exactly the seeded active vessels, with no accessibility violations                                                                                                                                                 |
| `catchRecordJourney.spec.ts` | The whole journey through the UI: favourites, vessel, trip, ports, gear and measurement, statistical area, species, review, declaration and submit. Then asserts on the record in MongoDB (`catch-records`): `SUBMITTED`, owner and submitter, vessel, ports, gear, area, species and weight, and the JSON and PDF artifacts |

`referenceData.spec.ts` was verified to fail with a 503 page when reference-data is down (with a cold frontend:
the frontend caches reference data in memory).

## Test data

Use [test-data/integrationData.ts](../../test-data/integrationData.ts), not `test-data/testData.ts`. The stack is
seeded from reference-data's small committed seed: 3 vessels, 3 ports, 3 gears, 3 species and one statistical
area. Most CDP values in `testData.ts` don't exist in that seed.

## Adding a test

1. Use `test`/`expect` from `fixtures/integrationFixture.ts`, and the existing page objects and flows.
2. Seed what the test needs and assert on what the user sees. Also assert on what was persisted (Mongo / API) where relevant.
3. Keep tests order-independent: the whole stack is disposed only at the end of the run.

Next candidates, in order: backend validation surfaced (see Findings); seeded draft resumes; amend a
submitted record; backend unavailable or slow; invalid or expired token; submission artifacts present in S3.

## Findings

Issues this suite surfaced, to raise with the service teams:

- **Gear measurement range isn't enforced by the frontend.** Reference-data returns min/max values (Otter trawl
  mesh size 20–300 mm), but the frontend accepts 1. Catch-recording then rejects it with `VALUE_OUT_OF_RANGE`,
  and the user only sees "The catch record is not ready. Check your answers."
- **Catch-recording may skip the range check for string values.** `"1"` as a string was accepted for the same
  characteristic, while the number `1` was rejected.
- **Stale data in the workspace clones.** The `mmo-cr-user-profile-service` clone lacked the `reference-data.read`
  capability that the published image has.

## Notes

- Published images are `linux/amd64` only, so they run under emulation on Apple silicon.
- `npm run test:integration:local` builds whatever is checked out in the sibling repos. Pull them first:
  the workspace clones were behind `latest` when this suite was written.
- The seed files are read from `../../backend/mmo-cr-reference-data-service/resources`. Set `REFERENCE_DATA_REPO`
  to change it. CI must check that repo out, because the published image doesn't contain `resources/`.
