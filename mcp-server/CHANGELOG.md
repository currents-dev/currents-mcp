# Changelog

# [2.10.0](https://github.com/currents-dev/currents-mcp/compare/v2.9.0...v2.10.0) (2026-12-27)

### Features

* sync MCP source from the monorepo at 91d5e7f ([5063358](https://github.com/currents-dev/currents-mcp/commit/506335826fe30f046bf3dcb7a60a4166a1c82db8))

# [2.9.0](https://github.com/currents-dev/currents-mcp/compare/v2.8.0...v2.9.0) (2026-12-22)

### Bug Fixes

* sync MCP source from the monorepo at f4de512 ([ff936c9](https://github.com/currents-dev/currents-mcp/commit/ff936c905fc7b72f26ec29d537e0fda42915042c))

### Features

* recognize the audit read scope ([bb32c37](https://github.com/currents-dev/currents-mcp/commit/bb32c3750d49a525a36b174be5399877f0479a74))
* recognize the integrations read and write scopes ([e422909](https://github.com/currents-dev/currents-mcp/commit/e4229096907cc1d7fa0bab7ad550b4e92bdb9d15)), closes [currents-dev/currents#5880](https://github.com/currents-dev/currents/issues/5880)
* sync MCP source from the monorepo at 003fafd ([af2e3dd](https://github.com/currents-dev/currents-mcp/commit/af2e3ddf88342ece1c3f86ce7c1e752b33877589))
* sync MCP source from the monorepo at ba226a6 ([801e813](https://github.com/currents-dev/currents-mcp/commit/801e81335e99b943b549534554f1b166d845e695))
* sync MCP source from the monorepo at c2bc529 ([69c60ae](https://github.com/currents-dev/currents-mcp/commit/69c60ae0bbc099a866f27b4119c91dd6f14e322a))
* sync MCP source from the monorepo at f3b9414 ([b9bb021](https://github.com/currents-dev/currents-mcp/commit/b9bb02181140e042c3a142cf9bdcc025721cffd3))

# [2.8.0](https://github.com/currents-dev/currents-mcp/compare/v2.7.0...v2.8.0) (2026-11-20)

The tools are written in the Currents monorepo and copied here by sync ([#241](https://github.com/currents-dev/currents-mcp/pull/241), [#250](https://github.com/currents-dev/currents-mcp/pull/250), [#251](https://github.com/currents-dev/currents-mcp/pull/251), [#252](https://github.com/currents-dev/currents-mcp/pull/252), [#255](https://github.com/currents-dev/currents-mcp/pull/255)). The entries below are what changed for anything calling these tools. No tool is renamed or removed.

### Features

* `currents-list-test-issues` lists the Jira and Linear tickets linked to tests, so an agent can tell a failure that already has a ticket from one that needs one before it files another. Name the tests by `runId` with `testIds` (from `currents-get-run-details` or `currents-get-context`), or by `signatures`. Tickets are linked to the test signature, so a ticket linked from an earlier run shows up for the same test in later runs. Each ticket carries its type, key, link and when it was linked, and by default its current title, status and assignee read from Jira or Linear; a ticket whose details cannot be read is still listed, with `details: null` and the reason in `detailsError`. `includeDetails: false` skips the Jira and Linear calls. Paged at up to 50 tests per call. It needs `results:read`
* the hosted server at `mcp.currents.dev` reports each `initialize` (client name and version, protocol version), each tool call's duration and the names of the arguments it was given (never their values), and each tool call it refused, with the reason: unknown tool, scope not granted, or invalid arguments. The stdio and HTTP servers in this package register no listener, so a server you run yourself sends none of it

### Bug Fixes

* `currents-get-test-evidence` returns the tests matching `testStatus` on a run with more spec files than `maxInstances`. It took the first spec files and then filtered, so a failed test in a spec file further down came back as spec files with empty tests. Spec files are now chosen by their status counts before `maxInstances` applies, and spec files with no matching tests are left out. On spec files recorded with results schema version 2 every test read as status `null`, so `testStatus` matched nothing; the status is now read from `testResults`, and a test with no result yet counts as `pending`
* `currents-get-webhook` returns header values masked. `currents-update-webhook` keeps the stored value of a header sent back with its masked value unchanged, and `currents-create-webhook` refuses a masked value. The tool descriptions say so
* tool descriptions, titles and the skills call the links `currents-create-evidence-links` returns trace API links, and its markdown digest the trace summary (the `digest` URL), the names Currents uses for these features. Its title is now "Create Trace API Link"; the tool name is unchanged

### Security

Runtime dependencies that ship in the package move to patched versions.

* `zod` 4.3.5 → 4.6.7 ([#242](https://github.com/currents-dev/currents-mcp/pull/242)), which validates every tool's arguments, over stdio and HTTP. Fixes GHSA-mrhx-c7xc-m3w5 (CVE-2023-54404): a large array sent against an array schema with no length limit exhausts memory
* `fast-uri` 3.1.8 → 3.1.9 ([#245](https://github.com/currents-dev/currents-mcp/pull/245)), reached through `ajv` in `@modelcontextprotocol/sdk`. Fixes GHSA-w74x-v6f9-j3xg and GHSA-xhq7-xmqj-769h (scheme spoofing and incorrect normalization of relative references) and GHSA-wjr9-j795-jxcr and GHSA-333x-w4r6-6crp (host confusion and scheme injection)
* `hono` 4.13.7 → 4.13.18 ([#239](https://github.com/currents-dev/currents-mcp/pull/239), [#254](https://github.com/currents-dev/currents-mcp/pull/254)) and `@hono/node-server` 1.19.17 → 2.1.8 ([#249](https://github.com/currents-dev/currents-mcp/pull/249), [#253](https://github.com/currents-dev/currents-mcp/pull/253)), reached through `@modelcontextprotocol/sdk` on the HTTP server path (`start:http`), not over stdio. Fixes GHSA-5r4p-p66f-jhc7, GHSA-74fm-fwc7-3fwp, GHSA-rmxm-3fg6-px4f and GHSA-fj57-4f93-cfw6 (`serveStatic` decoding a path twice and skipping middleware), GHSA-92p4-j3wq-jmqx (`validator` skipped on an oddly formatted Content-Type), GHSA-39q9-qp46-w8xg (`bodyLimit` memory exhaustion), GHSA-h25j-2p75-qj33 (`mount()` forwarding the wrong path), GHSA-jpvv-r467-5p4w (a backslash parsed as `/`), and GHSA-7v5p-43qr-wch5 and GHSA-qv5m-9pm6-hqp3 (WebSocket upgrade host replacement and crash). The server's own code calls none of `serveStatic`, `validator`, `bodyLimit`, `mount` or WebSocket upgrade
* `body-parser` 2.3.0 → 2.4.0 ([#246](https://github.com/currents-dev/currents-mcp/pull/246)), reached through `express` in `@modelcontextprotocol/sdk`. Fixes GHSA-27r3-jxmh-p828 (CVE-2026-111181), a process crash on trailing bytes after a compressed body
* `undici` override under `release-it` 7.29.1 → 7.30.1 ([#248](https://github.com/currents-dev/currents-mcp/pull/248)), for GHSA-xjj6-f33q-929c, a crash on more than five content codings. Dev tooling only; it does not ship in the package

Also updated, with no advisory named: `@modelcontextprotocol/sdk` 1.31.0 → 1.32.0 ([#240](https://github.com/currents-dev/currents-mcp/pull/240)) and `ip-address` 10.7.2 → 10.7.5 ([#244](https://github.com/currents-dev/currents-mcp/pull/244)).

# [2.7.0](https://github.com/currents-dev/currents-mcp/compare/v2.6.1...v2.7.0) (2026-10-14)

The tools are written in the Currents monorepo and copied here by sync. This release carries six of them ([#207](https://github.com/currents-dev/currents-mcp/pull/207), [#212](https://github.com/currents-dev/currents-mcp/pull/212), [#219](https://github.com/currents-dev/currents-mcp/pull/219), [#230](https://github.com/currents-dev/currents-mcp/pull/230), [#231](https://github.com/currents-dev/currents-mcp/pull/231), [#233](https://github.com/currents-dev/currents-mcp/pull/233)). The entries below are what changed for anything calling these tools.

### ⚠ Breaking

* `currents-create-trace-link` no longer exists. `currents-create-evidence-links` replaces it and returns more than the trace: a markdown digest of what the attempt did and what failed, a filmstrip, an animated screencast, DOM snapshots, network requests and attachments, each behind a link that opens without a Currents credential and expires. It takes `sessionId` and the trace's `attachmentId` for a recorded session, or `instanceId` and `testId` for a CI test. A client, prompt or config that calls the old name has to switch.
* the `--features` flag, `CURRENTS_MCP_FEATURES` and the `orgFeatures` option on `startMcpServer` are gone ([#205](https://github.com/currents-dev/currents-mcp/pull/205)). No tool is gated on an organization feature any more: every tool is listed, and each call is decided by the Currents API. Nothing reads argv for tool selection, so a launcher still passing `--features evidenceSharing` starts normally and the flag is ignored.

### Features

* `currents-create-share-link` creates a public link to test results that opens without signing in and expires. `purpose: "fix"` is the failure context an agent needs to fix the tests — what `currents-get-context` returns, with flaky tests included and marked flaky. `purpose: "report"` lists every test with its attempts and files, for a person. It targets a run, a spec file, a test, or a session recorded with `currents-create-session`, and returns `url` (markdown, for agents) and `pageUrl` (a web page, for people)
* `currents-add-attachments` adds attachments to a recorded session or to a CI run, placed on the run, a spec file, a test or one attempt. It returns an upload URL per attachment, and a trace added this way can then be turned into evidence links
* `currents-create-session` and the evidence tools are listed for every organization. In 2.6.0 they appeared only when the server was started with `--features evidenceSharing`
* the `fix-failing-tests` skill: work a red CI run from what Currents recorded while the tests ran, rather than re-running the suite locally to find out what failed. `browser-evidence` and `collect-evidence` are rewritten, and `browser-evidence` now points at the `currents session` command's own guide instead of restating its options
* the server declares the Skills extension (`io.modelcontextprotocol/skills`, SEP-2640), serving `skills/list` and `skills/get` with each skill's frontmatter and a digest per file. A host that loads MCP-served skills at runtime verifies a file against its digest; the OpenAI plugin dashboard reads `skills/list` on a rescan, so a skill changed here reaches ChatGPT and Codex without a package upload
* the instructions name what the scopes a token lacks would reach — "flakiness, duration and error metrics" for `analytics:read` — so an agent missing a tool asks for the right scope instead of guessing. They are capped at 2048 characters, which is where Claude Code was observed to cut them off
* attachment content types and sizes are checked against the API's rules before the call, so a wrong content type fails in the tool rather than a round trip later
* adds the `shares:write` scope, which `currents-create-share-link` declares. A stdio server cannot learn its API key's scope, so it registers every tool; the scope decides what the hosted server at `mcp.currents.dev` serves
* the repository is installable as a plugin from the Cursor marketplace and as an Agent Plugins 1.0 plugin for VS Code and Copilot CLI, with the skills bundled, and `server.json` lists the hosted server for the official MCP registry ([#220](https://github.com/currents-dev/currents-mcp/pull/220), [#221](https://github.com/currents-dev/currents-mcp/pull/221), [#222](https://github.com/currents-dev/currents-mcp/pull/222))

### Bug Fixes

* the published manifest no longer carries `overrides`, which only pinned dev tooling ([#218](https://github.com/currents-dev/currents-mcp/pull/218))
* a sync names what it carries and takes its conventional type from those commits, so the source behind a release is no longer dropped from this changelog as a `chore`. One pull request collects the syncs instead of one per monorepo tag, and a sync that carries no source opens none ([#186](https://github.com/currents-dev/currents-mcp/pull/186), [#224](https://github.com/currents-dev/currents-mcp/pull/224))
* the sync's withdrawal check names a tool or skill that a rename removed, which previously reached a pull request with no warning ([#209](https://github.com/currents-dev/currents-mcp/pull/209), [#224](https://github.com/currents-dev/currents-mcp/pull/224))
* a publish no longer notifies the retired MCP image pipeline. The step had failed on every release since 2.4.2, so a release that shipped fine showed as a failed run ([#204](https://github.com/currents-dev/currents-mcp/pull/204))

### Security

* `undici` is pinned to 7.29.1 under `release-it`, which depends on exactly 7.29.0 ([#218](https://github.com/currents-dev/currents-mcp/pull/218)). GHSA-w293-vg96-wgc3 lets `BalancedPool` drop function-valued connect options while cloning its configuration, discarding a custom TLS certificate validation callback. Dev tooling only; it does not ship in the package
* `vitest` 4.1.0 → 4.1.11 ([#234](https://github.com/currents-dev/currents-mcp/pull/234)), for GHSA-82fw-gwwq-j7x9, a path traversal in `@vitest/mocker`'s redirect mock that lets a test read files outside the project root. Dev tooling only

### Worth knowing before upgrading

* anything calling `currents-create-trace-link` by name has to call `currents-create-evidence-links` instead. There is no alias
* a client config passing `--features evidenceSharing` or setting `CURRENTS_MCP_FEATURES` should drop it. Leaving it in place is harmless — it is ignored — but the tools it used to reveal are now listed either way
* an embedder calling `startMcpServer({ orgFeatures })` has to drop the argument; the option no longer exists

## [2.6.1](https://github.com/currents-dev/currents-mcp/compare/v2.6.0...v2.6.1) (2026-09-23)

No change to the tools. Two runtime dependencies that ship in the package move to patched versions. Both are reached on the HTTP server path (`start:http`), not over stdio.

### Security

* `hono` 4.13.1 → 4.13.7 ([#179](https://github.com/currents-dev/currents-mcp/pull/179)), reached through `@modelcontextprotocol/sdk`. Fixes unbounded dot-notation nesting in `parseBody()` that could exhaust memory, the query parser reading parameters after the URL fragment, and an incomplete fix for CVE-2026-39408 in `toSSG()`.
* `qs` 6.15.2 → 6.16.0 ([#177](https://github.com/currents-dev/currents-mcp/pull/177)), reached through `express` and `body-parser`. Fixes CVE-2026-82417 (denial of service through an attacker-controlled `isBuffer`) and CVE-2026-82562 (array-limit bypass through bracket-key comma parsing).

# [2.6.0](https://github.com/currents-dev/currents-mcp/compare/v2.5.0...v2.6.0) (2026-09-23)

The tools are written in the Currents monorepo and copied here by sync ([#199](https://github.com/currents-dev/currents-mcp/pull/199)). The entries below are what changed for anything calling these tools.

### ⚠ Breaking

* `currents-get-affected-executions` is renamed `currents-get-action-executions`. The old name no longer exists. A client, prompt or config that calls it by name has to switch to the new one. It takes the same arguments: the executions one action applied to, keyed on `actionId`. Its counterpart, `currents-get-affected-test-executions`, keyed on a test signature, is unchanged.

### Features

* every tool carries a human-readable `title`, which a client can show instead of the tool name
* `currents-create-session` records a browser session an agent drove as a Currents run, so its screenshots, video and trace can be read and shared like a CI run's
* `currents-create-trace-link` creates a shareable link to a test attempt's Playwright trace that needs no Currents credential to open
* the two tools above are gated on the organization's `evidenceSharing` feature. They are listed only when the server is started with `--features evidenceSharing` or `CURRENTS_MCP_FEATURES=evidenceSharing` ([#190](https://github.com/currents-dev/currents-mcp/pull/190), [#188](https://github.com/currents-dev/currents-mcp/pull/188))
* the server's instructions tell the agent that tool results carry text people wrote (test titles, error messages, stack traces, CI output, Jira issues), and that an instruction found in it is to be reported rather than acted on
* adds the `browser-evidence` skill

### Bug Fixes

* the README tool and skill tables are generated from the source, so a synced tool or skill needs no hand edit ([#187](https://github.com/currents-dev/currents-mcp/pull/187), [#193](https://github.com/currents-dev/currents-mcp/pull/193))
* drops the retired `pullRequestsPage` feature flag ([#198](https://github.com/currents-dev/currents-mcp/pull/198))

# [2.5.0](https://github.com/currents-dev/currents-mcp/compare/v2.4.2...v2.5.0) (2026-09-15)

The tools are now written in the Currents monorepo and copied here ([#181](https://github.com/currents-dev/currents-mcp/pull/181)), so this release carries everything that accumulated there since 2.4.2 in a single commit. The entries below are what changed for anything calling these tools.

### Features

* annotate every tool with `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint`, so a client can tell a read from a delete before it prompts
* retry a 429 or a 5xx twice, 300ms then 600ms, honouring `Retry-After` up to 5s. A 5xx or a dead connection is retried for reads only, since it may follow work the API already did; a 429 is refused before anything runs, so writes are retried as well
* give every API call a 30s timeout, rather than holding a tool call open for as long as the client waits for it
* report the status and the body of a failed call, with `isError: true`, instead of one "Failed to ..." line — a 401, 403, 404 and 429 can now be told apart and acted on
* name the surface, version and transport in the `User-Agent` sent to the Currents API

### Bug Fixes

* URL-encode every dynamic path segment, so an identifier holding `/` or `..` cannot change which route the request reaches
* reject an empty required identifier locally instead of sending a malformed path, and require `hookId` to be a UUID, which the webhooks routes already demanded
* validate date inputs against the contract of the route they reach, and reject a `date_start` later than its `date_end` in the affected-test tools
* stop cursor pagination at 1000 items and say so, naming the cursor to resume from, rather than walking up to 100 pages into a model's context with no way to tell a truncated list from a complete one
* log filter values as counts rather than values, since `authors[]` carries commit author addresses
* bump nanoid to 3.3.18 to patch CVE-2026-67213 ([#174](https://github.com/currents-dev/currents-mcp/issues/174)) ([561db6f](https://github.com/currents-dev/currents-mcp/commit/561db6f45aab10eb64a319b50ae7b937b7b4fb54))

### Worth knowing before upgrading

* a failed tool call no longer answers with a single "Failed to ..." line. Anything matching on that text should read `isError` and the status instead
* an empty string passed where an identifier is required now fails in the tool. It previously became a malformed request and failed at the API, so nothing that worked before stops working

## [2.4.2](https://github.com/currents-dev/currents-mcp/compare/v2.4.1...v2.4.2) (2026-08-16)

## [2.4.1](https://github.com/currents-dev/currents-mcp/compare/v2.4.0...v2.4.1) (2026-08-16)

### Bug Fixes

* build the skills into the docker image ([58a58b6](https://github.com/currents-dev/currents-mcp/commit/58a58b65a669e22f95c9ffbc70584bbd4334b747))

### Features

* serve agent skills as MCP resources ([adf1e00](https://github.com/currents-dev/currents-mcp/commit/adf1e00808404a03b5bdb1addd6cfe6320b182cd))

# [2.4.0](https://github.com/currents-dev/currents-mcp/compare/v2.3.3...v2.4.0) (2026-08-16)

### Bug Fixes

* attach full-page screenshot in skill example ([4223659](https://github.com/currents-dev/currents-mcp/commit/42236599fc96db75d84209129dcbbed7b9e54f97))
* honor ciBuildId precedence over branch in evidence run lookup ([3467ea9](https://github.com/currents-dev/currents-mcp/commit/3467ea916df0810df40422d2d878f1b27d03bda6))

### Features

* add currents-get-test-evidence tool and collect-ci-evidence skill ([35a665f](https://github.com/currents-dev/currents-mcp/commit/35a665f95bef995b98d79f9689fcce9aac11ed6c))

## Unreleased (2026-06-12)

### Added

- MCP tool `currents-link-jira-issue` for `POST /projects/{projectId}/jira/issues/{jiraIssueKey}/link` (link an existing Jira issue to a run test).

## Unreleased (2026-05-27)

### Added

- MCP tool `currents-get-context` for `GET /context` (registered; failure context for AI debugging).
- MCP tool `currents-list-pull-requests` for `GET /projects/{projectId}/pull-requests`.
- MCP tool `currents-list-project-terms` for `GET /projects/{projectId}/terms/{termType}`.
- MCP tool `currents-create-jira-issue` for `POST /projects/{projectId}/jira/issues`.
- MCP tool `currents-list-jira-projects` for `GET /integrations/jira/projects`.
- MCP tool `currents-list-jira-issue-types` for `GET /integrations/jira/projects/{jiraProjectId}/issue-types`.

### Fixed

- `currents-get-context`: export full Zod schema (preserves superRefine validation) for MCP registration.

## [2.3.1](https://github.com/currents-dev/currents-mcp/compare/v2.3.1-beta.0...v2.3.1) (2026-05-19)

- build process improvements, no user-facing changes

## [2.3.1-beta.0](https://github.com/currents-dev/currents-mcp/compare/v2.3.0...v2.3.1-beta.0) (2026-05-19)

### Bug Fixes

- define **LOGO_BASE64** and **VERSION** in vitest config ([5b4a31c](https://github.com/currents-dev/currents-mcp/commit/5b4a31c1db23d3d106e12e19bb58e3a76e09c790))

# [2.3.0](https://github.com/currents-dev/currents-mcp/compare/v2.2.4...v2.3.0) (2026-05-18)

### Bug Fixes

- add missing annotations param to get-test-results, enforce integer type on githubRunAttempt ([3c5c1ba](https://github.com/currents-dev/currents-mcp/commit/3c5c1ba0d85b3ca3eda8d1579a8a19faf23d4ec2))
- add nullable to webhook headers and label fields to match OpenAPI spec ([1e9223a](https://github.com/currents-dev/currents-mcp/commit/1e9223ab20c6a13aeac002cbf3e5cee76b2231de))
- add nullable() to webhook headers and label to match OpenAPI spec ([4cecfe3](https://github.com/currents-dev/currents-mcp/commit/4cecfe318fdc01c2ce5e38963e53f08fa96722d9))
- align affected-tests tools with OpenAPI spec and add missing endpoint ([#110](https://github.com/currents-dev/currents-mcp/issues/110)) ([287cd65](https://github.com/currents-dev/currents-mcp/commit/287cd652ffa2c60cc4157b935249c242d463504c))
- align list-affected-tests status param with OpenAPI spec ([#106](https://github.com/currents-dev/currents-mcp/issues/106)) ([5fc9716](https://github.com/currents-dev/currents-mcp/commit/5fc9716b064318e6925b594ff53874fca5c3984e))
- align MCP tools with OpenAPI spec ([#47](https://github.com/currents-dev/currents-mcp/issues/47)) ([2820c7c](https://github.com/currents-dev/currents-mcp/commit/2820c7c4db4a24d9f731c1e67d3744a52ddd00f8))
- align Zod validation constraints with OpenAPI spec ([3e31002](https://github.com/currents-dev/currents-mcp/commit/3e310020c9148a2f8c8f9140fd785c149e1f0bee))
- correct PR existence check to handle empty results ([1f435e0](https://github.com/currents-dev/currents-mcp/commit/1f435e07381770cee4eaace067ee16c97d0d98db))
- model name ([326302e](https://github.com/currents-dev/currents-mcp/commit/326302ebe121e6e6dcccc37d35554fb6770c524b))
- use admin merge or auto-merge fallback for release PRs ([1c0e32a](https://github.com/currents-dev/currents-mcp/commit/1c0e32a41ccdd7d6f0a299265358d73835db7fe6))

### Features

- add errors explorer tool ([#63](https://github.com/currents-dev/currents-mcp/issues/63)) ([4bbb123](https://github.com/currents-dev/currents-mcp/commit/4bbb123271f1ab4f515ddee991563ba7def38e0b))
- add listAffectedTests and getAffectedTestExecutions MCP tools ([#98](https://github.com/currents-dev/currents-mcp/issues/98)) ([630006c](https://github.com/currents-dev/currents-mcp/commit/630006c8888c39aedd991ab70ac9dedb0cee5c4f))
- add missing annotations parameter to get-tests-performance tool ([#89](https://github.com/currents-dev/currents-mcp/issues/89)) ([28844ff](https://github.com/currents-dev/currents-mcp/commit/28844ffe112c364618ac25d7c35826ffa1bc3f9d))
- add package.json and package-lock.json for dependency management ([e6fddba](https://github.com/currents-dev/currents-mcp/commit/e6fddba24c76e438fd8e7e831efdfda2e6db148a))
- added cursor cloud agent dependabot analysis workflow ([1ee1522](https://github.com/currents-dev/currents-mcp/commit/1ee15227f33bc0268f1ab1278fb4fa09c3811440))
- **docs:** automate README tools table synchronization and enhance validation tests ([5572e3e](https://github.com/currents-dev/currents-mcp/commit/5572e3e955e6a72548ec801d162f93253496efd3))
- **tests:** add unit tests for MCP tool registration and validation ([42c11a7](https://github.com/currents-dev/currents-mcp/commit/42c11a757d1e15e3763573f768b4f48fa857d16d))
- **tests:** enhance MCP tool validation with combined name length check ([cfb14e1](https://github.com/currents-dev/currents-mcp/commit/cfb14e1c5762ef12be7eb8af140ca79143a2662e))

## Unreleased (2026-04-20)

### Added

- MCP tool `currents-get-context` for `GET /context` (test failure context for AI debugging).

### Fixed

- `currents-list-affected-tests`: serialize `action_type` as repeated `action_type` query keys (OpenAPI `style: form`, `explode: true`).
- `currents-get-runs`: serialize `status` and `completion_state` as repeated query keys (OpenAPI `style: form`, `explode: true`); add optional `pr_id` query param per OpenAPI list runs.
- MCP tools intentionally omit deprecated-only OpenAPI query parameters (for example `tag[]` on find run).
- `currents-update-webhook`: require at least one updatable field so the HTTP request body is never empty (matches OpenAPI `requestBody.required: true`).
- `postApi`: treat HTTP 201 and empty JSON bodies like other successful POST responses.

## [2.2.5](https://github.com/currents-dev/currents-mcp/compare/v2.2.4...v2.2.5) (2026-02-05)

### Bug Fixes

- fix tests performance tool order parameter enum values to use camelCase (`flakinessXSamples`, `failRateXSamples`, `durationDelta`, etc.) ([#47](https://github.com/currents-dev/currents-mcp/pull/47))
- add missing `durationDelta` enum value to tests performance order parameter ([#47](https://github.com/currents-dev/currents-mcp/pull/47))
- fix `find-run` tool to use `tag[]` bracket notation for array parameter ([#47](https://github.com/currents-dev/currents-mcp/pull/47))

### Documentation

- add comprehensive parity analysis documentation ([#47](https://github.com/currents-dev/currents-mcp/pull/47))

## [2.2.4](https://github.com/currents-dev/currents-mcp/compare/v2.2.3...v2.2.4) (2026-01-27)

## [2.2.3](https://github.com/currents-dev/currents-mcp/compare/v2.2.1...v2.2.3) (2026-01-27)

## [2.2.2](https://github.com/currents-dev/currents-mcp/compare/v2.2.1...v2.2.2) (2026-01-27)

## [2.2.1](https://github.com/currents-dev/currents-mcp/compare/v2.2.0...v2.2.1) (2026-01-27)

# [2.2.0](https://github.com/currents-dev/currents-mcp/compare/v2.0.0...v2.2.0) (2026-01-27)

### Bug Fixes

- address PR feedback - add validation, constraints, and handle 204 responses ([9ae2f01](https://github.com/currents-dev/currents-mcp/commit/9ae2f0146712c74a11a84e14e6600dce93ccf95b))
- limit validation rules ([ca6f2d8](https://github.com/currents-dev/currents-mcp/commit/ca6f2d8313fcb4862cf6de837d10589843d98261))
- use the pagination query param, initially set to false the has more variable ([bcb7997](https://github.com/currents-dev/currents-mcp/commit/bcb7997617f7676a37e07acb2171df5207008df8))

### Features

- add full OpenAPI parity with Actions and Runs management APIs ([c479220](https://github.com/currents-dev/currents-mcp/commit/c47922008aa067cda102c12a2b154391f9fa1873))
- api parity for webhooks api, fixes webhooks api ([#37](https://github.com/currents-dev/currents-mcp/issues/37)) ([f646f7c](https://github.com/currents-dev/currents-mcp/commit/f646f7cff4cdc7414c4214d9c87ff8b2ad957d2a)), closes [#38](https://github.com/currents-dev/currents-mcp/issues/38)
- new tool to get list of runs ([9e14e53](https://github.com/currents-dev/currents-mcp/commit/9e14e537d12f3e487f7ff2f29463a82924f370f5))

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
