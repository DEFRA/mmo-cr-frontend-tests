---
name: shift-left-testing
description: Rules for shift-left testing on Record Your Catch - assigning each test scenario to the lowest test layer that can prove it (unit, component integration, contract, system API, E2E UI, non-functional), mapping each layer to the repo that owns it, detecting overlap between layers, and producing a layered test plan with a pyramid summary. Use when asked to shift tests left, decide whether a scenario belongs in this Playwright suite, assign scenarios to test layers, review tests/ui or tests/api for the test pyramid, or find duplicated tests across layers.
---

# Shift-left testing: layer assignment rules (Record Your Catch)

Your job: take a list of test scenarios (from Jira AC, BDD, the `record-your-catch-requirements` skill, or
existing specs) and place each one in the **lowest, cheapest test layer that can still catch the defect**,
then flag duplication across layers.

Core principle: **the lowest layer that can prove a rule owns the full matrix of cases for it. Higher
layers only run a representative case that proves wiring or what the fisher sees.**

This Playwright suite owns layers **S** (`tests/api`) and **E** (`tests/ui`). Scenarios assigned to U, I or
C are **recommendations for the owning app repo**, recorded in the test plan. Don't write them here.

## The layers (lowest → highest)

| Code  | Layer                 | Exercises                                                    | Real dependencies                                                                                      | Where it lives                                                                              | Use for                                                                                                        |
| ----- | --------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **U** | Unit                  | One function or module in memory                             | None (stubs for any I/O)                                                                               | App repo Vitest, e.g. frontend `common/helpers/**`, backend `src/catch-recording/domain/**` | Validation, calculations, date rules, mapping, status derivation, formatting, branch order                     |
| **I** | Component integration | One service through its routes                               | That service's **own** state, real (Redis session / MongoDB / in-memory store). Other services stubbed | Frontend Vitest `server.inject` + cheerio; backend `server.inject` + `vitest-mongodb`       | Route validation and error rendering, journey redirects, session state, versioning, idempotency, owner scoping |
| **C** | Contract              | The request/response agreement between consumer and provider | None (OpenAPI / contract files, provider verification)                                                 | Not covered today (architecture §4.4); recommend per consumer                               | Field names, types, status codes, error shapes between frontend ↔ Catch Recording / Reference Data             |
| **S** | System API            | Several real services, no browser                            | Whole stack (deployed env, or the Docker integration stack)                                            | This repo `tests/api` (`services/*.api.ts`); integration stack where present                | Cross-service flows, persistence after submit, artifacts, dependency outages, reference-data lifecycle         |
| **E** | E2E UI                | Real browser on the real frontend                            | Whole stack + browser                                                                                  | This repo `tests/ui` (Playwright, page objects, flows)                                      | Critical fisher journeys and what the fisher **sees or does**; one representative error per page; a11y; Welsh  |
| **N** | Non-functional        | Load, performance, resilience at scale                       | Whole stack (perf env)                                                                                 | `perf-test` environment                                                                     | Latency and error rate under load; timeout cascades (risk R16)                                                 |

## Decision procedure

For each scenario, ask these questions **in order** and stop at the first "yes":

1. **Pure logic?** Can the expected result be computed by calling one function with inputs, with any I/O stubbed
   without hiding the rule? (weight limits, trip-date windows, status label, pagination clamp, area-code format) → **U**
2. **One service + its own state?** Does the rule depend on a route's validation/rendering, the session journey,
   stored state from earlier calls, a version check, an idempotency key, or owner scoping, **all inside one
   service**? → **I**
3. **Interface between two services?** Is the risk that one service changes a field, type, status code or error
   shape another relies on? → **C**
4. **Several services must cooperate?** Does it need two or more real services, a failure _between_ them
   (timeout, 401/503, service down), or data checked after the round trip (MongoDB, S3 artifact, PDF)? → **S**
5. **The browser is part of the requirement?** Is a message, page state, focus, navigation, map interaction,
   language, accessibility, or the whole fisher journey the thing being verified? → **E**
6. **Volume or timing at scale?** → **N**

### Hard rules

- **R1. Don't mock what you're testing.** If the rule lives in the version check, the idempotency claim or the
  owner filter, a unit test with that store mocked proves nothing. Go to **I**.
- **R2. Business rules never get their full matrix in E.** A UI test shows _one_ invalid weight, _one_ invalid
  date, _one_ missing selection per page. All other values go down to U/I. Use a `for ... of` table in E only
  for genuinely different **page states**, not for a validation matrix.
- **R3. Boundary and equivalence cases go to the lowest layer.** 0 / 0.1 / 10000 / 10000.1 kg, 30 vs 31 trip
  days, 365 vs 366 days back, 1 vs 2 decimal places, empty, whitespace, format variants → **U** (or **I** when
  the route maps them to a rendered error).
- **R4. Concurrency needs real state.** "One draft per journey", "one submission number on double submit",
  "two tabs → reopen record" → at least **I**. Promote to **S/E** only when the race spans services or the
  fisher-visible recovery is the requirement.
- **R5. Distributed failures are S.** Reference Data 503, Catch Recording timeout, token rejected (401),
  S3 unavailable at submit → **S** (fault injection), not E, unless the page the fisher sees is the requirement
  (then **one** E case).
- **R6. "End-to-end" means scope, not clicking.** Prefer **S** over **E** when the browser adds nothing to the
  assertion (e.g. "submitted record has a PDF artifact" → `tests/api`, not a UI download).
- **R7. Keep E small.** Only business-critical journeys (create → submit → confirmation, amend → resubmit,
  sign-in, one per-gear multi-gear journey), the main failure the fisher feels, a11y and Welsh smoke. Aim for
  single digits per feature area.
- **R8. Authorisation:** capability checks on one endpoint → **I** (service repo). "User A can't see or use
  user B's vessel/records through the frontend" → **S**, plus one **E** case if the visible message is in the AC.
- **R9. Async and eventual consistency:** reference-data refresh (risk R8) and backend persistence after a save
  → **S**, asserted with `expect.poll`, never a fixed sleep.
- **R10. When unsure between two layers, pick the lower one** and note what the higher layer would add.
- **R11. Environment limits are not a reason to go up.** If a rule can't be tested on `dev`/`test` (e.g. time,
  `page.clock` can't move the server's day), record the gap and recommend the lower layer that can control it.

## Overlap rules

A rule may legitimately appear in several layers. Classify every multi-layer rule:

| Verdict                  | Meaning                                                                                                | Action                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| ✅ **Complementary**     | Each layer proves something different (e.g. U = weight maths, E = error linked to the field on screen) | Keep both. The higher layer keeps **one** representative case.                                       |
| ⚠️ **Partial duplicate** | The higher layer repeats some of the lower layer's matrix                                              | Trim the higher layer to one case, or re-aim it at what only it can prove (e.g. "no draft created"). |
| ❌ **Pure duplicate**    | The higher layer asserts exactly what a lower layer already proves, with no extra wiring or UI value   | Remove from the higher layer.                                                                        |

Also flag the **opposite** gap: a rule that only exists in `tests/ui` or `tests/api` but whose logic could be
tested lower. That's a **shift-left opportunity**. To check what exists lower, search the owning app repo's
`*.test.js` files (e.g. `weight-validation.test.js`, `trip-date-rules.test.js`) before claiming a gap.

## Output format

Produce these sections, in this order.

### 1. Layer assignment table

| Scenario ID | Scenario | Req ID | Layer | Rule used | Why this layer | Why not lower | Owner (repo / path) |
| ----------- | -------- | ------ | ----- | --------- | -------------- | ------------- | ------------------- |

- `Layer` is one of `U`, `I`, `C`, `S`, `E`, `N`.
- `Rule used` cites the decision question (Q1-Q6) and/or hard rule (R1-R11).
- `Why not lower` must be filled for every I/C/S/E/N row. If you can't justify it, move the scenario down.
- `Owner` is this repo's `tests/ui/<feature>/` or `tests/api/` for S/E, otherwise the app repo and folder.
- If a scenario bundles several rules (e.g. "valid and invalid weights"), **split it** into rows first.

### 2. Overlap analysis

| Rule / requirement | Layers where it appears | What each layer proves | Verdict (✅/⚠️/❌) | Action |
| ------------------ | ----------------------- | ---------------------- | ------------------ | ------ |

### 3. Shift-left opportunities

Scenarios or existing specs that sit in a higher layer than needed: current layer → recommended layer, owner,
and a one-line reason.

### 4. Pyramid summary

Count of scenarios per layer, plus a text pyramid:

```
E  ███           3
S  ████          4
C  ██            2
I  ██████        6
U  ████████████ 12
```

Comment on the shape: is it a pyramid, or an ice-cream cone (more E/S than U/I)? Say what to change.

### 5. Open questions

Anything where the requirement didn't give enough detail to choose a layer, plus any `OQ-*` from the
requirements baseline that affects the scenarios.

## Worked examples (Record Your Catch)

| Scenario                                                                             | Layer            | Reasoning                                                                                               |
| ------------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------- |
| Weight 0, 0.1, 10000, 10.55, "abc" (REQ-SPC-04)                                      | **U**            | Q1 + R3: `validateWeight()` in the frontend's `weight-validation.js`                                    |
| Trip of 30 days accepted, 31 rejected; departure 365 vs 366 days ago (REQ-TRP-05/06) | **U**            | Q1 + R3: `trip-date-rules.js` / `date-input.js`. Also R11: E can't move the server's clock              |
| Status label Draft / Received / Amended from submission count (REQ-REC-03)           | **U**            | Q1: `status-display.js`. Branch logic, no state                                                         |
| Out-of-range `page=99` clamps to last page (REQ-REC-02)                              | **U**            | Q1: `pagination.js`                                                                                     |
| Area code "38E84" format vs "ABC" (REQ-ARE-04)                                       | **U**            | Q1 + R3: format check. Unknown-but-well-formed code needs Reference Data → **I** with RDS stubbed       |
| Missing departure date renders error summary + field error (REQ-TRP-02)              | **I**            | Q2: frontend route `server.inject` + cheerio proves the rendered error for every missing-part variant   |
| Reposting the same vessel doesn't create a second draft (REQ-VES-03)                 | **I**            | Q2 + R1 + R4: idempotency key in the session and claims in Catch Recording; mocking the store hides it  |
| Section save with stale version → reopen-record error (REQ-NFR-02)                   | **I**            | Q2 + R4: `If-Match` version check inside one service                                                    |
| Frontend reads `id`, `reference`, `version` from create-draft response               | **C**            | Q3: consumer ↔ Catch Recording OpenAPI agreement (not covered today)                                    |
| Submitted record has `snapshot.json` + `receipt.pdf`; submission number = 1          | **S**            | Q4 + R6: `tests/api` or integration stack asserts persistence across services; the browser adds nothing |
| Reference Data down → species page shows 503 page, journey not advanced              | **S** (+1 **E**) | R5: outage across services. One E case only if the AC names what the fisher sees                        |
| Fisher creates, completes and submits a two-gear record and sees confirmation        | **E**            | Q5 + R7: critical journey, per-gear loop and confirmation reference                                     |
| One invalid weight shows the error linked to its field                               | **E** (one case) | Q5: what the fisher sees. All other weight values are U (R2)                                            |
| Journey pages have no axe violations in English and Welsh                            | **E**            | Q5: accessibility and language are browser-level requirements                                           |
| Submit 50 concurrent records, p95 under target                                       | **N**            | Q6 + risk R16                                                                                           |

### Overlap example

| Rule                 | Layers                                                                                                           | What each proves                                                    | Verdict | Action                                                                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Weight validation    | U (`weight-validation.test.js`, full matrix), E (`tests/ui/species/catchWeightEntry.spec.ts`, 9+ values)         | U: every boundary. E: the same values again, plus message on screen | ⚠️      | Keep the U matrix. Trim E to one invalid value + one valid value showing the message and its link. The two layers also disagree on the 10,000 kg cap (OQ-6): resolve before trimming |
| Trip date validation | U (`date-input.test.js`), I (`routes/trip-*-date/controller.test.js`), E (`tripDateValidation.spec.ts` outlines) | U: windows. I: each rendered message. E: one message on screen      | ✅ / ⚠️ | Keep E to one past/future case per page; move remaining E outline rows to I                                                                                                          |

## Workflow when invoked

1. If you were given requirements or AC but no scenarios, generate scenarios first with the
   `record-your-catch-requirements` skill and its scenario conventions.
2. Split bundled scenarios so each row tests one rule.
3. Assign each row using the decision procedure and hard rules. Fill `Why not lower` and `Owner`.
4. Group rows by requirement ID and run the overlap analysis. Check the existing `tests/ui` and `tests/api`
   specs, and the owning app repo's tests, for each rule.
5. List shift-left opportunities for existing specs.
6. Produce the pyramid summary and open questions.
7. Don't write test code unless asked. This skill produces the **test plan input**. When used by the
   **Playwright BDD Test Planner**, only S/E rows become scenarios in the `test-cases/` plan; U/I/C/N rows go
   to the plan's **Out of scope** list with their recommended owner.
