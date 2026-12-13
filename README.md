mmo-cr-frontend-tests

A Playwright test suite that runs journey tests against the MMO Catch Recording frontend.

The UI journey suite runs against Chrome, Microsoft Edge, Firefox and desktop Safari.

Internet Explorer 11 is not supported by Playwright and is therefore subject to separate technical confirmation. It is
not included in the automated browser matrix until an IE11-compatible test approach is agreed.

- [Local Development](#local-development)
  - [Requirements](#requirements)
    - [Node.js](#nodejs)
  - [Setup](#setup)
  - [Running local tests](#running-local-tests)
  - [Debugging local tests](#debugging-local-tests)
  - [Reports](#reports)
  - [Formatting and type checking](#formatting-and-type-checking)
  - [Add favourite gear UI tests](#add-favourite-gear-ui-tests)
  - [UI flow helpers & page objects](#ui-flow-helpers--page-objects)
  - [Project structure](#project-structure)
  - [API tests](#api-tests)
- [Production](#production)
  - [Running the tests](#running-the-tests)
- [Requirements of CDP Environment Tests](#requirements-of-cdp-environment-tests)
- [Running on GitHub](#running-on-github)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Local Development

### Requirements

#### Node.js

Please install [Node.js](http://nodejs.org/) `>= v22.13.1` and [npm](https://nodejs.org/) `>= v9`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
nvm use
```

### Setup

Install application dependencies:

```bash
npm install
```

Install the browsers used by the UI projects when running locally for the first time (add `--with-deps` on Linux):

```bash
npx playwright install firefox webkit chrome msedge
```

### Running local tests

Copy `.env.example` to `.env` (loaded automatically by [playwright.config.ts](playwright.config.ts)) and set
`CATCH_RECORDING_ENV` to `dev`, `test` or `prod` to choose the frontend under test (defaults to `test`). Set
`CATCH_RECORDING_USER1_EMAIL` and `CATCH_RECORDING_USER1_PASSWORD` (or `CATCH_RECORDING_EMAIL` /
`CATCH_RECORDING_PASSWORD`) for the primary UI test account, plus `CATCH_RECORDING_USER2_EMAIL`..`USER4` (or
`CATCH_RECORDING_ACCOUNTS`) when running with multiple workers.

| Command                   | Runs                                                       |
| ------------------------- | ---------------------------------------------------------- |
| `npm test`                | All projects: every browser project plus the `api` project |
| `npm run test:ui`         | UI tests in Chrome only                                    |
| `npm run test:ui:all`     | UI tests in Chrome, Edge, Firefox and Safari               |
| `npm run test:api`        | API tests only                                             |
| `npm run test:pipeline`   | Chrome UI tests plus API tests (used by the CDP pipeline)  |
| `npm run test:smoke`      | Tests tagged `@smoke`                                      |
| `npm run test:regression` | Tests tagged `@regression`                                 |

UI tests default to one sequential worker (`PLAYWRIGHT_WORKERS=1`, `fullyParallel: false`) because favourites are
scoped by vessel in the backend and test accounts share the same vessels. Authenticated specs pin `test.use(user1)`
from [fixtures/commonfixture.ts](fixtures/commonfixture.ts) (or rely on worker index assignment) and reuse the session
saved by [tests/auth.setup.ts](tests/auth.setup.ts), while unauthenticated and sign-out specs isolate with
`test.use({ storageState: { cookies: [], origins: [] } })`. When using distinct accounts without shared vessels, set
`PLAYWRIGHT_WORKERS=<N>` alongside `CATCH_RECORDING_USER1_EMAIL`..`USER20` (or `CATCH_RECORDING_ACCOUNTS`) in `.env`
to enable parallel workers (`fullyParallel: true`), or target a specific account with `test.use(user2)`–`user4` (or
`user('custom')`).

Draft cleanup uses `catchRecordFlow.deleteCreatedDrafts()` to delete only drafts opened by the current
test through `navigationFlow.openNewRecord()` (also returned and tracked automatically by `startCatchRecord()` and
`catchRecordFlow.startRecord()`, so specs using `createdRecords` do not need to push references manually). Pre-existing
and submitted records are preserved during test teardown. Before any UI test project starts,
[tests/auth.setup.ts](tests/auth.setup.ts) also runs `favouritesFlow.removeAllFavourites()` for each configured
account to remove all saved favourites for `vessels.testVessel` via the UI. The `createdRecords` session fixture applies
per-test cleanup, including drafts created before a journey fails, and batches favourite removals in teardown via
`favouritesFlow`. Cleanup errors remain test failures; the account-wide `draftCleanup: 'all'` option is no longer
supported.

To run the favourites scenarios across all configured browsers:

```bash
npx playwright test tests/ui/favourites/createAndAmendFavourites.spec.ts
```

### Debugging local tests

Failed tests automatically retain Playwright traces locally (`trace: 'retain-on-failure'`; `'on-first-retry'` on CI).

```bash
npx playwright test --debug
npx playwright show-trace test-results/<failed-test>/trace.zip
```

### Reports

Tests write Allure results to `allure-results/` and a Playwright HTML report to `playwright-report/`.

```bash
npm run generate:report   # build and open the Allure report
npx playwright show-report # open the Playwright HTML report
```

### Formatting and type checking

```bash
npm run format                                             # apply Prettier formatting
npm run format:check                                       # check formatting
npm run lint                                               # TypeScript type check (tsc --noEmit)
npm run typecheck                                          # alias for tsc --noEmit
npx tsc --noEmit --noUnusedLocals --noUnusedParameters     # strict unused-symbol check
```

The Husky pre-commit hook runs `format:check` and `lint` (run `npm run setup:husky` if `.npmrc` `ignore-scripts=true` skipped `postinstall`).

### Add favourite gear UI tests

Set `CATCH_RECORDING_EMAIL` and `CATCH_RECORDING_PASSWORD` for a test account (for example in the local `.env` file), then run:

```bash
npx playwright test tests/ui/gears/addGear.spec.ts --project=Chrome
```

These tests cover catalogue search and selection, required and invalid hook measurements (including zero), saving one or more gears, keyboard-only entry, and availability when starting a new catch record in the same login session. They create favourites in the test environment; use a dedicated test account. The zero-measurement test currently fails because the test environment accepts zero. Native datalist suggestion popups cannot be inspected reliably by Playwright; the search test checks the available matching option and the invalid-gear submission error instead. Offline synchronisation, audit records, mobile-app behavior, and performance targets require separate integration/device checks and are not asserted by this web UI spec.

### UI flow helpers & page objects

Shared UI flows are test-scoped fixtures from [fixtures/commonfixture.ts](fixtures/commonfixture.ts).
Use `navigationFlow`, `favouritesFlow`, `gearFlow`, `speciesFlow`, `mapFlow`, and `catchRecordFlow` instead of passing page objects
to static helper methods. Each flow reuses the current test's page objects; calls take only the data they need:

- `navigationFlow.signIn()` navigates directly to `/records` when reusing saved `storageState` (falling back to `/sign-in` if unauthenticated). Use `openHomePage()` or `openSignIn()` explicitly when testing the landing or sign-in journey.
- `favouritesFlow` provides batched multi-item removals (`removePortsFromAccount`, `removeGearsFromAccount`, `removeSpeciesListFromAccount`) alongside single-item helpers.
- Date helpers (`daysAgo`, `reviewDate`, `recordsListDate` in [catchRecordFlow.ts](tests/ui/helpers/catchRecordFlow.ts)) format and compute UK (`Europe/London`) calendar dates consistently.
- Page objects under `pages/` inherit shared helpers (`errorSummary()`, `errorMessage()`, `errorSummaryLinks()`, `textOf()`, `summaryRowIn()`, `summaryValueIn()`) and base classes (`BasePage`, `DateInputPage`, `PortSelectionPage`, `YesNoPage`, `RemoveSelectionPage`) from [basePage.ts](pages/shared/basePage.ts).

```ts
import { test, user1 } from '../../../fixtures/commonfixture';

test.describe('Favourite gear', () => {
  test.use(user1);

  test('add a favourite gear', async ({ navigationFlow, favouritesFlow }) => {
    await navigationFlow.signInAndOpenAccount();
    await favouritesFlow.ensureGearAdded('Pots');
  });
});
```

The import path depends on the spec's location (the example above is for a spec in `tests/ui/<area>/`). Request page objects or `page` separately when making assertions
or performing direct browser actions.

### Project structure

| Path                                                   | Purpose                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [fixtures/commonfixture.ts](fixtures/commonfixture.ts) | Page-object and flow fixtures, language/account selection, record and favourites cleanup |
| `pages/`                                               | Page objects grouped by feature, extending [basePage.ts](pages/shared/basePage.ts)       |
| `tests/ui/`                                            | UI specs: `e2e/` journeys plus feature folders; `helpers/` holds the shared flow classes |
| `tests/api/`, `services/`                              | API specs and the API clients they use                                                   |
| `locales/`                                             | English and Welsh UI strings used through i18next (`utils/i18n.ts`)                      |
| `test-data/`                                           | Shared test data and reference-data selection                                            |
| `utils/`                                               | i18n, test-account and `withSteps` helpers                                               |
| `test-cases/`                                          | Approved Markdown test plans produced by the BDD planner agent (see `.github/agents/`)   |
| `allure-setup.ts`, `reference-data-setup.ts`           | Global setups run before every test run                                                  |

### API tests

Alongside the browser journey tests, this suite supports pure API tests using Playwright's `request` fixture.

- Browser (UI) specs live under `tests/ui/` and API specs live under `tests/api/`. The `api` project only runs
  `tests/api/`, and the browser projects only run `tests/ui/`, so each spec runs once.
- Add API clients under `services/` (mirroring the `pages/` pattern), extending `BaseApi`, and expose them via a fixture in
  [fixtures/commonfixture.ts](fixtures/commonfixture.ts).
- Configure the target with `CATCH_RECORDING_API_BASE_URL` (falls back to the frontend URL selected by `CATCH_RECORDING_ENV`
  if the API is served from the same host) and, if required, `CATCH_RECORDING_API_TOKEN` to send a bearer token on every
  request.
- `referenceDataApi` (`services/referenceData.api.ts`) calls the reference data service
  (`/reference-data-service/api/v1/reference-data/vessels`, `/ports`, `/gears` and `/species`, e.g. on
  `https://mmo-cr-catch-recording-service.api.test.cdp-int.defra.cloud`). It uses its own request context built from
  `CATCH_RECORDING_API_BASE_URL` and `CATCH_RECORDING_API_TOKEN`, so it can be used from UI specs as well as API specs.
- Before the tests run, [reference-data-setup.ts](reference-data-setup.ts) calls the reference data service and picks:
  - five distinct random active GB ports as `ports.first` … `ports.fifth`. Only ports the add-port search can list are
    chosen: the search types the first 2 characters (`searchTermFor`) and shows at most 10 matches;
  - active gears for `gears.setLonglines` (single `GN` fixed measurement with a random `gearDimension`),
    `gears.seineNets` (`GM` + `ME` fixed measurements), `gears.traps` (`TRAPS` category), `gears.trollingLines`, and
    `gears.searchable`;
  - distinct active species for `catchSpecies.cod`, `catchSpecies.mackerel`, `catchSpecies.shads`, and two random
    active species whose 2-character prefixes become `catchSpecies.searchTerms.first` / `.second`.

  All are exposed in [test-data/testData.ts](test-data/testData.ts) (alongside `vessels.testVessel`, which is fixed to `'ACHILLES'`). If the API cannot be reached, the static fallbacks
  there are used.

Run only the API tests with:

```bash
npm run test:api
```

### Integration tests

Run the web frontend against real backends, MongoDB, Redis and S3 in local Docker, with a stubbed Entra ID.
They never touch a CDP environment. See [tests/integration/README.md](tests/integration/README.md).

```bash
npm run test:integration
```

## Production

### Running the tests

Tests are run from the CDP-Portal under the Test Suites section. Before any changes can be run, a new docker image must be built, this will happen automatically when a pull request is merged into the `main` branch.
You can check the progress of the build under the actions section of this repository. Builds typically take around 1-2 minutes.

The CDP pipeline runs `npm run test:pipeline` (Chrome UI tests plus API tests) to stay within the pipeline time limit.
Run the other browsers locally or through the GitHub journey tests workflow.

The results of the test run are made available in the portal.

## Requirements of CDP Environment Tests

1. Your service builds as a docker container using the `.github/workflows/publish.yml`
   The workflow tags the docker images allowing the CDP Portal to identify how the container should be run on the platform.
   It also ensures its published to the correct docker repository.

2. The Dockerfile's entrypoint script should return exit code of 0 if the test suite passes or 1/>0 if it fails

3. Test reports should be published to S3 using the script in `./bin/publish-tests.sh`

## Running on GitHub

Alternatively you can run the test suite as a GitHub workflow.
Test runs on GitHub are not able to connect to the CDP Test environments. Instead, they run the tests agains a version of the services running in docker.
A docker compose `compose.yml` is included as a starting point, which includes the databases (mongodb, redis) and infrastructure (localstack) pre-setup.

Steps:

1. Edit the compose.yml to include your services.
2. Modify the scripts in docker/scripts to pre-populate the database, if required and create any localstack resources.
3. Test the setup locally with `docker compose up` and `npm test`
4. Set up the workflow trigger in `.github/workflows/journey-tests`.

By default, the provided workflow will run when triggered manually from GitHub or when triggered by another workflow.

If you want to use the repository exclusively for running docker composed based test suites consider disabling the `publish.yml` workflow.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
