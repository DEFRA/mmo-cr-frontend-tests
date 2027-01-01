---
name: record-your-catch-requirements
description: The Record Your Catch (MMO catch recording) web requirement baseline - sign-in, password reset, catch records list and statuses, draft actions, vessel, trip dates, ports, gear, statistical areas, species and weights, catch not landed, check answers and submission, amendments, vessel favourites, Welsh language, accessibility and resilience - as numbered requirements with acceptance criteria and evidence. Use when writing, reviewing or tracing test scenarios, BDD or test plans for Record Your Catch, when checking Jira acceptance criteria for gaps, or when asked what the web frontend is supposed to do.
---

# Record Your Catch - requirement baseline (web, v1.0)

Record Your Catch lets a fisher (vessel owner, skipper or agent) sign in, create a catch record for a
fishing trip (vessel → trip dates → ports → gear → per-gear statistical area and species weights →
catch not landed), check the answers, submit, download a PDF receipt, and later amend and resubmit.

Use this document as the **baseline** for expected behaviour. Every test scenario must trace to one or more
requirement IDs below (for example `REQ-SPC-04`) **and**, when one exists, to the Jira key (`CRAR-<number>`).

> **Precedence.** A Jira ticket's acceptance criteria (pasted, or fetched with the `fetch-jira-workitem` skill)
> win over this document. When they disagree, don't pick one: list the conflict under **Open questions**.
> This baseline was reverse-engineered from the external frontend's `main` branch (code, README, copy) and this
> suite. It is not a signed-off specification. Update it, and its Change log, when a story changes behaviour.

## How to write test scenarios from this document

1. Work section by section. For each requirement in scope, cover:
   - the **positive** path,
   - every listed **error message** (copy comes from `locales/en.ts` / `errorMessages` in `test-data/testData.ts`;
     never retype it into a spec),
   - **boundary values** for every number, date or length limit (min − 1, min, max, max + 1),
   - **state** rules (earlier answers, saved favourites, draft or submitted status, record version),
   - **concurrency** rules (two tabs, double submit, Back after submit),
   - **failure / degradation** rules (a dependency is down, slow, or returns 401/403/409/5xx),
   - **Welsh (`Cymraeg`)** and **accessibility** where the page supports them (`REQ-I18N`, `REQ-A11Y`).
2. Output a table: `ID | Scenario | Requirement(s) | Type (positive / negative / boundary / state / concurrency / failure / i18n / a11y) | Expected result`.
   Use IDs like `TS-SPC-001`.
3. Write each scenario as **behaviour**, not as clicks through a particular page object. Don't assign test
   layers here. Layer assignment is a separate step (see the `shift-left-testing` skill).
4. Don't invent behaviour that isn't in this document or the ticket. If something is ambiguous or marked
   **Open**, list it under **Open questions** instead of guessing.
5. Reference data (ports, gears, species) is picked at run time by `reference-data-setup.ts`. Use the exports in
   `test-data/testData.ts`; never hardcode port, gear or species names.

## System context

The layer-assignment step needs to know which component owns each rule. Paths below are relative to the
external frontend repo (`mmo-cr-external-frontend`) unless they start with `tests/`, `pages/` or `docs/`.
See the workspace `docs/architecture/` folder for sequence diagrams and the full risk list (R1-R18).

| Component                                      | Owns                                                                                                                                        | Datastore                                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Browser                                        | What the fisher sees and does: pages, forms, error summaries, map interaction, Back/refresh, language links                                 | Cookies (`lang`, encrypted session cookie)                                                                                         |
| External frontend (`mmo-cr-external-frontend`) | Routing, form validation (Joi + helpers), journey order, per-gear loop, copy and Welsh catalogue, map-data proxies, idempotency keys        | Redis `@hapi/yar` session (`journey`, tokens, favourites cache)                                                                    |
| Microsoft Entra External ID                    | Password check, one-time code, password reset codes, tokens                                                                                 | Entra tenant                                                                                                                       |
| Catch Recording Service                        | Catch record lifecycle (Draft → Submitted → amend → resubmit), versioning (`If-Match`), idempotency, vessel favourites, skippers, artifacts | MongoDB `catch-records`, `catch-record-history`, `vessel-profiles`, `catch-idempotency-claims`; S3 `snapshot.json` + `receipt.pdf` |
| Reference Data Service                         | Vessels, ports, gears (and their measurements), species, statistical areas, map layers; active/inactive status                              | In-memory store loaded from S3                                                                                                     |
| User Profile Service (mock)                    | Roles per user and vessel → capabilities (`catch-record.create/read/update/submit/amend`)                                                   | In-memory                                                                                                                          |

Weights are kilograms. Dates are UK calendar days in `Europe/London`.

---

## 1. Sign in, sign out and access (`REQ-AUTH`)

| ID          | Requirement                                                                                         | Acceptance criteria                                                                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| REQ-AUTH-01 | A registered user signs in with email address and password.                                         | Valid credentials → **Your catch records** (`/records`). If Entra asks for a one-time code, `/sign-in/code` is shown first.                                        |
| REQ-AUTH-02 | Sign-in must not reveal which accounts exist.                                                       | Wrong password **and** unregistered email both show the same message: "The email address or password you entered is incorrect".                                    |
| REQ-AUTH-03 | Sign-in input is validated.                                                                         | Empty email → "Enter your email address"; empty password → "Enter your password". Errors appear in the error summary and against the field.                        |
| REQ-AUTH-04 | Catch-record and account pages require sign-in.                                                     | Unauthenticated access to `/records`, `/account`, `/select-vessel`, `/check-answers` (`signInData.protectedRoutes`) → sign-in page.                                |
| REQ-AUTH-05 | Signing out ends the session.                                                                       | "You have been signed out" is shown; protected pages then require sign-in again.                                                                                   |
| REQ-AUTH-06 | An expired or rejected token signs the user out.                                                    | Catch Recording or Reference Data returning 401 → user is signed out and asked to sign in again. E blocked: no way to force an expired token (OQ-G6).              |
| REQ-AUTH-07 | The sign-in page explains how to get an account.                                                    | "Create an account" panel: **Vessel owner** - invitation email when the vessel is added; **Skipper or agent** - ask the vessel owner to add you.                   |
| REQ-AUTH-08 | A user only sees and changes records for vessels they're authorised for.                            | The list shows only the caller's records. Picking a vessel without a role is refused and **no draft is created** (expected message: OQ-5).                         |
| REQ-AUTH-09 | Repeated wrong passwords lock the account for a time (proposed, confirm).                           | After repeated failures the user sees a lockout message and cannot sign in until the lock ends. Evidence: `entra.test.js` lockout case. Copy and duration: OQ-G7.  |
| REQ-AUTH-10 | If Entra asks for a one-time code, the user must enter it to finish signing in (proposed, confirm). | `/sign-in/code` is shown; a wrong code shows an error and the user can retry or resend. Evidence: `entra.test.js` one-time code tests. E coverage blocked (OQ-G5). |
| REQ-AUTH-11 | Leading and trailing spaces in the email are ignored at sign-in (proposed, confirm).                | The email is trimmed before validation and sign-in; the same account is found. Evidence: `controller.js` trims the email; no FE unit test covers it yet.           |

Evidence: `src/server/routes/sign-in`, `sign-out`; `tests/ui/sign-in/*`; `docs/architecture/03-user-journey-and-sequences.md` §3.3.

## 2. Forgotten password (`REQ-PWD`)

| ID         | Requirement                                       | Acceptance criteria                                                                                                                          |
| ---------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-PWD-01 | A user can request a reset code by email address. | "Reset your password" → "Send reset code". The hint says a code is sent **if** an account exists (no account enumeration).                   |
| REQ-PWD-02 | Email address is validated.                       | Empty → "Enter your email address"; bad format → "Enter an email address in the correct format, like name@example.com".                      |
| REQ-PWD-03 | The user enters the emailed reset code.           | Empty → "Enter your reset code"; wrong code → "The reset code you entered is incorrect". The page says the code expires after **5 minutes**. |
| REQ-PWD-04 | The user can request a new code.                  | "Send a new code" → success banner "We have sent you a new code."                                                                            |
| REQ-PWD-05 | A valid code and new password complete the reset. | Password reset successful page; the user can sign in with the new password.                                                                  |

Evidence: `src/server/routes/forgotten-password`, `reset-password`, `password-reset-successful`; `tests/ui/forgotten-password/*`.

## 3. Your catch records list and statuses (`REQ-REC`)

| ID         | Requirement                                                                | Acceptance criteria                                                                                                                                                           |
| ---------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-REC-01 | The list shows the signed-in user's records.                               | Each row shows the reference, trip end date and status. Up to 100 records are fetched from the backend.                                                                       |
| REQ-REC-02 | The list is paginated locally.                                             | 10 records per page; "Showing X to Y of Z"; an out-of-range `page` is clamped to the nearest valid page (never an error).                                                     |
| REQ-REC-03 | Display status labels.                                                     | Never-submitted draft → **Draft**; submitted once → **Received**; submitted two or more times → **Amended**. **Complete** and **Late** labels are preserved (see OQ-2, OQ-3). |
| REQ-REC-04 | The status survives sign-out.                                              | The label comes from the backend submission count, not session history; it is the same in a fresh session.                                                                    |
| REQ-REC-05 | A draft opens the draft action page; a submitted record opens its summary. | Draft → "What do you want to do with your draft record?"; submitted → "Catch record for <vessel>" read-only summary.                                                          |
| REQ-REC-06 | "Create a new catch record" starts a separate draft.                       | The current journey is cleared; the previous backend draft is **not** deleted.                                                                                                |
| REQ-REC-07 | Backend failures are visible.                                              | A failed list or detail read shows the error page; the frontend never falls back to fixture records or guesses a status.                                                      |

Evidence: README "Full catch-record integration", "Catch-record heading reference"; `common/helpers/records/pagination.js`, `status-display.js`; `tests/ui/e2e/viewCatchRecords.spec.ts`, `catchRecordStatuses.spec.ts`.

## 4. Draft actions (`REQ-DRF`)

| ID         | Requirement                                              | Acceptance criteria                                                                                                                           |
| ---------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-DRF-01 | The user must choose an action.                          | No selection → "Select what you want to do with this draft record".                                                                           |
| REQ-DRF-02 | **Complete catch record** resumes the same draft.        | Saved answers are prefilled (dates, ports, gear measurements, per-gear areas and weights). No new record is created and nothing is submitted. |
| REQ-DRF-03 | **Delete catch record** deletes a never-submitted draft. | After success the user returns to the list and the record is gone. A draft with earlier submissions can't be deleted.                         |
| REQ-DRF-04 | Delete is version-checked.                               | If the draft changed since the page opened (version conflict), the user must reopen it; nothing is deleted.                                   |
| REQ-DRF-05 | Saved items no longer in the catalogue block editing.    | "A saved gear is no longer available. This record cannot be edited without changing its saved selections." Nothing is silently removed.       |

Evidence: README "Full catch-record integration"; `src/server/routes/draft`; `tests/ui/e2e/unfinishedRecords.spec.ts`.

## 5. Vessel (`REQ-VES`)

| ID         | Requirement                                          | Acceptance criteria                                                                                                             |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| REQ-VES-01 | The user selects the vessel used on the trip.        | "Which vessel did you use?" lists active vessels from Reference Data. No selection → "Select the vessel you used on this trip". |
| REQ-VES-02 | A valid vessel creates the draft.                    | The draft reference replaces the "New catch record" caption on later pages, including on validation errors.                     |
| REQ-VES-03 | Creating the draft is idempotent within the journey. | Retrying or reposting the same vessel never creates a second draft.                                                             |
| REQ-VES-04 | The vessel can't be changed once the draft exists.   | A different vessel → "You cannot change vessel for this record". Check answers shows the vessel without a Change link.          |

Evidence: README "Catch Recording draft creation"; `src/server/routes/select-vessel`; `tests/ui/e2e/createCatchRecord.spec.ts`.

## 6. Trip dates (`REQ-TRP`)

| ID         | Requirement                                                                           | Acceptance criteria                                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-TRP-01 | The user says whether the trip started and finished today.                            | No selection → "Select whether your trip started and finished today". Yes uses today's `Europe/London` date for both dates.                                                                                            |
| REQ-TRP-02 | Otherwise the user enters departure and return dates.                                 | Nothing entered → "Enter the date you left for your trip"; missing parts → "…must include a day / a month / a year / a day and month / …"; invalid date → "Enter a date in the correct format, for example 31 3 2019". |
| REQ-TRP-03 | Dates can't be in the future.                                                         | Departure after today → "Date you left for your trip must be today or in the past"; same rule for the return date.                                                                                                     |
| REQ-TRP-04 | Return is on or after departure.                                                      | Return before departure → "Date you returned from your trip must be the same as or after the date you left".                                                                                                           |
| REQ-TRP-05 | A trip lasts at most **30 days**.                                                     | Return − departure = 30 days accepted; 31 → "Your trip cannot be longer than 30 days".                                                                                                                                 |
| REQ-TRP-06 | Departure is at most **365 days** ago and not before the launch floor **2025-07-24**. | The later of the two floors applies. 365 days ago accepted; 366 → "…cannot be more than 365 days in the past"; before the floor → "…must be on or after <date>" (OQ-4).                                                |
| REQ-TRP-07 | Dates are judged on the server's UK calendar day.                                     | Tests compute relative dates with `daysAgo(days, referenceDate)` in `Europe/London`; `page.clock` can't move the server's day.                                                                                         |

Evidence: `common/helpers/journey/trip-date-rules.js`, `routes/trip-departure-date`, `trip-return-date`; `tests/ui/trip-dates/tripDateValidation.spec.ts`.

## 7. Ports (`REQ-PRT`)

| ID         | Requirement                                                        | Acceptance criteria                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| REQ-PRT-01 | With favourite ports saved, departure and return use a radio list. | No selection → "Select the port you left from" / "Select the port you returned to". An **Add port** link opens the search for that phase.                                                              |
| REQ-PRT-02 | With no favourites, the user searches all active ports.            | Only active Reference Data ports can be chosen; text that isn't a listed port → "Select a port from the list". The search lists at most 10 matches.                                                    |
| REQ-PRT-03 | A port chosen by search becomes a vessel favourite.                | It's offered as a radio option on later records. If the record save then fails, the answers roll back but the favourite stays.                                                                         |
| REQ-PRT-04 | Same-port shortcut for a resumed draft.                            | A draft whose saved departure and return ports match asks "Was <port> the port or the closest port you set off from and returned to?". Yes → gear; No → normal selection. A new record never shows it. |
| REQ-PRT-05 | Saved answers are preselected even if no longer a favourite.       | The answer is shown but not re-saved as a favourite.                                                                                                                                                   |

Evidence: README "Catch-record heading reference" (ports paragraphs); `routes/departure-port`, `return-port`, `add-port`, `confirm-same-port`; `tests/ui/port-selection/*`.

## 8. Gear and measurements (`REQ-GEA`)

| ID         | Requirement                                                             | Acceptance criteria                                                                                                                                        |
| ---------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-GEA-01 | The user selects one or more gears used on the trip.                    | "What gear did you use?" No selection → "Select the gear used on this trip".                                                                               |
| REQ-GEA-02 | Each selected gear asks for its Reference Data measurements.            | "Enter the measurements for <gear>". Missing required measurement → e.g. "Enter the mesh size", "Enter the gear dimension by length or width of the gear". |
| REQ-GEA-03 | Measurements are whole numbers.                                         | Non-integer or non-numeric → "Enter a whole number".                                                                                                       |
| REQ-GEA-04 | Gear can be added to the vessel's favourites.                           | Not a listed gear → "Select the gear you want to add"; already saved → "<gear> has already been added to your gear".                                       |
| REQ-GEA-05 | Deselecting or removing a gear removes its catch answers from the trip. | Its area and species weights no longer appear on Check answers.                                                                                            |
| REQ-GEA-06 | Measurement defaults are prefilled within the session per vessel.       | Explicit trip values (including 0 or a cleared input) win over defaults; defaults are cleared on sign-out.                                                 |

Evidence: README "Reference Data Service", "Vessel favourites"; `routes/gear-selection`, `add-gear`, `remove-gear`; `tests/ui/gears/*`, `tests/ui/e2e/fishingGear.spec.ts`.

## 9. Statistical area - per gear (`REQ-ARE`)

| ID         | Requirement                                                                                 | Acceptance criteria                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-ARE-01 | For **each** gear, in selection order, the user gives the area where most catch was caught. | "Where was the majority of your catch caught using <gear>?". The page carries a validated `gearId`; Back, refresh and a second tab keep the right gear.                                              |
| REQ-ARE-02 | The area can be chosen on the map.                                                          | Selecting a sea subrectangle highlights it and shows its code. Subrectangles that don't overlap the sea can't be selected. Zoom in / Zoom out controls are available.                                |
| REQ-ARE-03 | If the map can't load, the user can retry or use another way.                               | "The map could not be loaded" with a **Retry** button; **Other** opens manual entry.                                                                                                                 |
| REQ-ARE-04 | Manual entry ("Other").                                                                     | No choice → "Select a statistical subrectangle"; bad format → "Enter a statistical subrectangle in the correct format, for example 38E84"; unknown code → "Enter a valid statistical sub area code." |
| REQ-ARE-05 | The area must exist in Reference Data before it's saved.                                    | An offline-only map selection can't be saved. Resuming a draft re-centres the map on the saved area.                                                                                                 |

Evidence: README "Reference Data Service" (map), "Full catch-record integration" (statistical areas); `routes/statistical-area`, `statistical-area-other`; `tests/ui/statistical-area/*`.

## 10. Species and weights - per gear (`REQ-SPC`)

| ID         | Requirement                                                                                              | Acceptance criteria                                                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| REQ-SPC-01 | For each gear, the user selects species caught with it.                                                  | "Which species did you catch with <gear>?". None selected → "Select at least one species".                                                                                                                               |
| REQ-SPC-02 | The user can add a species that isn't listed.                                                            | Search by name; no match → "No results found"; not a listed species → "Enter the species caught on this trip"; already added → "<species> has already been added.". Adding saves a **vessel favourite**, not the record. |
| REQ-SPC-03 | Each selected species needs a weight above minimum size retained.                                        | Empty → "Enter the weight above minimum size retained".                                                                                                                                                                  |
| REQ-SPC-04 | Weight is a number **> 0** with **at most 1 decimal place**; upper cap **10,000 kg** is disputed (OQ-6). | 0 or negative → "…must be more than 0kg"; 0.1 accepted; 10000 accepted; 10.55 → "…must be a number with up to 1 decimal place"; non-numeric → error. Above 10,000: see OQ-6 before asserting.                            |
| REQ-SPC-05 | Retained weight must be higher than legally discarded weight, when recorded.                             | Otherwise → "Weight above minimum size retained must be higher than weight legally discarded".                                                                                                                           |
| REQ-SPC-06 | After the last gear the journey moves to catch not landed.                                               | Saving species for gear _n_ opens gear _n + 1_'s area page; after the last gear → catch not landed.                                                                                                                      |
| REQ-SPC-07 | Removing a vessel species clears it from every gear.                                                     | Its selections and weights disappear from all gears.                                                                                                                                                                     |

Evidence: `common/helpers/species/weight-validation.js`; `routes/species-selection`, `add-species`, `remove-species`; `tests/ui/species/*`.

## 11. Catch not landed - per trip (`REQ-NLD`)

| ID         | Requirement                                   | Acceptance criteria                                                                                                                                                                       |
| ---------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-NLD-01 | Asked once per trip, after the last gear.     | "Is there any catch you won't be landing straight away?" No selection → "Select whether any catch from this trip will not be landed straight away".                                       |
| REQ-NLD-02 | Yes → the user records species kept onboard.  | One page lists the **distinct** species caught across all gears, with one trip-level weight each.                                                                                         |
| REQ-NLD-03 | Kept-onboard weight follows the weight rules. | Empty → "Enter the weight above minimum size kept onboard or in keep pots in kilograms"; 0 → "…must be more than 0kg"; 2 decimal places → "…must be a number with up to 1 decimal place". |
| REQ-NLD-04 | Shown once on Check answers.                  | Not duplicated under each gear.                                                                                                                                                           |

Evidence: README "Catch answers per gear"; `routes/catch-not-landed`, `species-not-landed`; `tests/ui/e2e/catchNotLanded.spec.ts`.

## 12. Check answers and submission (`REQ-SUB`)

| ID         | Requirement                                                              | Acceptance criteria                                                                                                                             |
| ---------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-SUB-01 | Check answers shows trip details once, then one group per gear.          | Vessel, dates, ports; per gear: measurements, area, species and weights; then species kept onboard (if any).                                    |
| REQ-SUB-02 | Every answer except the vessel has a Change link that returns to review. | Change links are gear-scoped; dependent answers and newly added gears must be completed before confirmation.                                    |
| REQ-SUB-03 | Submitting shows the declaration and warning.                            | "Accept and submit trip details" with the inaccurate-recording warning.                                                                         |
| REQ-SUB-04 | Successful submission shows the confirmation with the reference.         | "Your catch record has been submitted" with the reference. The record shows **Received** in the list; a PDF receipt can be downloaded.          |
| REQ-SUB-05 | Submission never creates duplicates.                                     | Double click, refresh or Back-then-submit → one record, one submission number.                                                                  |
| REQ-SUB-06 | Conflicts and failures are visible and safe.                             | A version conflict asks the user to reopen the record; unsaved trip changes block submission; API errors are shown, never a false confirmation. |
| REQ-SUB-07 | Late records.                                                            | **Open** (OQ-3): a warning when the trip ended more than 24 hours before submission is planned but not implemented.                             |

Evidence: README "Catch answers per gear", "Full catch-record integration"; `routes/check-answers`, `confirmation`; `tests/ui/e2e/submitCatchRecord.spec.ts`, `reviewCatchRecord.spec.ts`, `changeAnswers.spec.ts`, `lateCatchRecord.spec.ts`.

## 13. Submitted record, PDF and amendment (`REQ-AMD`)

| ID         | Requirement                                                        | Acceptance criteria                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-AMD-01 | A submitted record shows a read-only summary from saved snapshots. | Trip details, "2. Gear used", "3. Species caught" (each with its "Caught with" gear), species not landed; a missing area shows "Not entered". Values don't come from the journey. |
| REQ-AMD-02 | The user can download the PDF receipt.                             | **Download PDF** returns the latest submission's PDF.                                                                                                                             |
| REQ-AMD-03 | **Edit catch record** asks why.                                    | "Why are you editing this catch record?" Empty, too long or invalid characters → error (limits: OQ-1). A valid reason returns the record to Draft with the same reference.        |
| REQ-AMD-04 | Amendment review.                                                  | "Edit catch record for <vessel>" with Change links and the previous submission time and actor (or "Not available").                                                               |
| REQ-AMD-05 | Resubmission creates the next submission, not a new record.        | Same reference; submission number + 1; list label **Amended**.                                                                                                                    |
| REQ-AMD-06 | The edit reason isn't stored by the backend.                       | Don't assert the reason in record history (architecture risk R11).                                                                                                                |

Evidence: README "Catch-record heading reference", "Full catch-record integration"; `routes/record-details`, `live-records`, `edit-catch-record-reason`, `edit-catch-record-review`; `tests/ui/e2e/amendCatchRecord.spec.ts`, `viewSubmittedRecord.spec.ts`.

## 14. Account and vessel favourites (`REQ-FAV`)

| ID         | Requirement                                                             | Acceptance criteria                                                                                   |
| ---------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| REQ-FAV-01 | Your account shows each vessel's gear, species and ports.               | Add and Remove links per list, scoped to that vessel.                                                 |
| REQ-FAV-02 | Favourites belong to the **vessel**, not the user.                      | Users of the same vessel share them, across sign-out and sessions.                                    |
| REQ-FAV-03 | Duplicates are rejected.                                                | Adding an existing gear, species or port shows the "already been added" error; nothing is duplicated. |
| REQ-FAV-04 | Removing a favourite doesn't change catch records.                      | Selected trip items stay visible; no record is modified.                                              |
| REQ-FAV-05 | Adding gear or species inside an open record doesn't change favourites. | Only Account Add/Remove (and the port search rule REQ-PRT-03) change favourites.                      |

Evidence: README "Vessel favourites"; `routes/account`, `add-*`, `remove-*`; `tests/ui/favourites/*`, `tests/ui/account/*`.

## 15. Welsh language (`REQ-I18N`)

| ID          | Requirement                                                  | Acceptance criteria                                                                                           |
| ----------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| REQ-I18N-01 | Users switch language with the **English \| Cymraeg** links. | `?lang=cy` sets the `lang` cookie for 1 year and redirects to the same URL; the choice persists across pages. |
| REQ-I18N-02 | Missing Welsh falls back to English.                         | No raw translation keys are visible.                                                                          |
| REQ-I18N-03 | Reference data, API values and the PDF aren't translated.    | Vessel, port, gear and species names stay as supplied.                                                        |

Evidence: README "Welsh and English (localisation)"; `locales/cy.ts`, `utils/i18n.ts`; `tests/ui/e2e/welshLanguage.spec.ts`.

## 16. Accessibility (`REQ-A11Y`)

| ID          | Requirement                                             | Acceptance criteria                                                                            |
| ----------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| REQ-A11Y-01 | Every page meets **WCAG 2.2 AA** (a legal requirement). | No axe violations (`expectNoAccessibilityViolations()`), including on validation-error states. |
| REQ-A11Y-02 | Errors are summarised and linked.                       | GOV.UK error summary at the top of the page; each summary link points to its field.            |
| REQ-A11Y-03 | The journey works with a keyboard only.                 | Including the map (zoom, select, Other) and search lists.                                      |
| REQ-A11Y-04 | The PDF receipt's accessibility is unresolved.          | **Open** (architecture risk R17): no tagged-PDF target exists yet.                             |

Evidence: `pages/shared/basePage.ts`; `tests/ui/e2e/journeyAccessibility.spec.ts`; DEFRA/GDS accessibility requirement.

## 17. Resilience and non-functional (`REQ-NFR`)

| ID         | Requirement                                                                    | Acceptance criteria                                                                                          |
| ---------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| REQ-NFR-01 | Dependency failures show an error page, never a false success or fixture data. | Catch Recording 5xx or timeout (5 s) → error page; Reference Data failure → 503 page; map → Retry.           |
| REQ-NFR-02 | Section saves are version-checked.                                             | A conflict (for example two tabs) restores the previous answers and asks the user to reopen the record.      |
| REQ-NFR-03 | Health endpoint.                                                               | `GET /health` → 200 (`tests/api/healthCheck.spec.ts`).                                                       |
| REQ-NFR-04 | Tokens stay server-side.                                                       | Browser JavaScript never receives Entra or service tokens (map data goes through the `/map-data/*` proxies). |

Evidence: README "Catch Recording draft creation", "Full catch-record integration"; workspace `docs/architecture/04-qa-guide-and-testing-risks.md` §4.3.

---

## Open questions (known gaps in this baseline)

| ID    | Question                                                                                                                                                                                                                         | Evidence                                                                                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| OQ-1  | Edit reason limit: code allows **1-200** letters, numbers and spaces, but the README says **1-2000** characters and the suite's copy says "2000 characters or fewer". Which is correct?                                          | `routes/edit-catch-record-reason/controller.js` (`EDIT_REASON_MAX_LENGTH = 200`), README, `locales/en.ts` `editReason` |
| OQ-2  | Status labels: the frontend shows **Received** after one submission and **Amended** after two or more; the backend's `displayStatus` returns **Amended** for a `DRAFT` with earlier submissions. Which should tests assert?      | `common/helpers/records/status-display.js`; Catch Recording `src/catch-recording/domain/display-status.js`             |
| OQ-3  | Late records: the frontend has a **Late** label but the backend derives no Late status, and the 24-hour warning (UAT-17/18) isn't implemented. What's the rule, and where is it shown?                                           | `tests/ui/e2e/lateCatchRecord.spec.ts` (`test.fixme`)                                                                  |
| OQ-4  | Is the launch floor `2025-07-24` final or provisional?                                                                                                                                                                           | `common/helpers/journey/trip-date-rules.js` ("Provisional service launch floor")                                       |
| OQ-5  | The vessel list isn't filtered to the user's fleet. What should a user see when they pick a vessel they don't own?                                                                                                               | README "Reference Data Service"; architecture risk R10                                                                 |
| OQ-6  | Weight upper cap: frontend `main` rejects weights over 10,000 kg ("…must be 10,000kg or less"), but `tests/ui/species/catchWeightEntry.spec.ts` expects 10001 to be valid ("10,000kg upper cap removed"). Which rule is current? | `common/helpers/species/weight-validation.js` (`MAX_WEIGHT = 10000`); `catchWeightEntry.spec.ts`                       |
| OQ-G5 | One-time code (REQ-AUTH-10) and forgotten-password E flows need a way to get the code or reset link in the test env (inbox or API). Until then the E cases are blocked.                                                          | `tests/ui/sign-in`; `tests/ui/forgotten-password`                                                                      |
| OQ-G6 | Sign-out and 401 sign-out (REQ-AUTH-05, REQ-AUTH-06) have no E case: the test env cannot force an expired token.                                                                                                                 | `accountAccess.spec.ts`; FE `entra.test.js` (401 case)                                                                 |
| OQ-G7 | Lockout (REQ-AUTH-09): what is the lockout copy and how long does it last? Not verified against the test env.                                                                                                                    | FE `entra.test.js` lockout case                                                                                        |
| OQ-G8 | Send a new code (REQ-PWD-04): should it show the success banner on the same page (current FE and REQ-PWD-04), or return to a blank Reset your password page (the `test.fixme` in `forgottenPassword.spec.ts`)?                   | FE `controller.test.js:169`, `entra.test.js:230`; spec fixme                                                           |

## Change log

| Date       | Change                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-20 | v1.0 baseline created from the external frontend `main` branch and this suite.                                                                                                  |
| 2026-12-22 | Added REQ-AUTH-09 to 11 (proposed) and OQ-G5 to G7 from the sign-in layer review. REQ-AUTH-06 notes the blocked 401 E case (OQ-G6).                                             |
| 2026-12-22 | Forgotten-password layer review: added OQ-G8 (send-new-code behaviour conflict between REQ-PWD-04 and the `test.fixme`). Plan in `test-cases/forgotten-password_2026-12-22.md`. |
