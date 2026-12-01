# Maya's Kitchen Notes

A food blog built with Next.js 16 App Router, React 19, Tailwind CSS v4,
and JavaScript. Recipes and photography are stored locally.

## Development

Use Node.js 24 and install the locked dependencies:

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Project structure

- `app/page.js`: editorial homepage.
- `app/posts/page.js`: archive containing all recipes.
- `app/posts/[slug]/page.js`: individual Markdown recipe pages.
- `app/contact/page.js`: contact form.
- `app/api/contact/route.js`: contact API route handler.
- `components/`: homepage sections, recipe cards, shared navigation, and footer.
- `lib/posts-util.js`: server-side Markdown file access.
- `lib/recipe-summary.mjs`: recipe metadata normalization without Markdown bodies.
- `lib/homepage-content.mjs`: deterministic editorial selection and category filtering.
- `lib/utils.js`: `cn()` for conditional classes and Tailwind class merging.
- `posts/`: recipe Markdown and frontmatter.
- `public/images/`: local recipe photography and publication assets.
- `public/fonts/`: self-hosted Roboto with its font license notice.
- `styles/globals.css`: Tailwind theme and base styles.

The homepage selects its lead and editor's picks from featured recipes, using
optional editorial priority before publication date and slug. With no featured
recipes, the newest recipe leads. Latest recipes exclude the curated selections.
Discovery includes the full archive, displays up to four matching recipes, and
derives Quick & Easy from valid durations of 30 minutes or less.

Filesystem content access stays on the server. The client-side discovery receives
only normalized recipe summaries. The shared mobile navigation is a disclosure
with keyboard controls and active-route styling.

## Verification

```bash
npm run test:unit
npm test
npm run build
```

Node's test runner discovers `unit-tests/*.test.mjs`. Playwright discovers browser
tests under `tests/` and uses installed Google Chrome. It starts the development
server automatically, or reuses a running server outside CI.

Roboto is served locally with system fallbacks, so page loading and
browser tests do not require access to Google Fonts.

### Newsletter subscriptions

The footer form submits to `POST /api/newsletter/subscribe` using JSON:

```json
{ "email": "reader@example.com", "consent": true }
```

Use Node.js 24 (validated with 24.22.3), which provides native `node:sqlite`.
This endpoint requires the Node runtime and a writable persistent filesystem.
The database defaults to `data/newsletter.sqlite`, relative to the server's
working directory. Set `NEWSLETTER_DB_PATH` to override it with a controlled
server path. The directory and schema are initialized on the first valid
request, never during the build. Keep databases and their sidecars out of Git
and source exports; preserve the database separately when updating the app.

Strict Zod validation accepts only `email` and explicit boolean `consent: true`.
Email addresses are trimmed and lowercased before common-address validation:
raw input is limited to 512 characters, normalized email to 254, local parts to
64 and domain labels to 63. Trailing domain-label hyphens are rejected. No
provider-specific address transformations or ownership verification occur.

Parameterized SQLite inserts and a unique canonical email constraint prevent
duplicates atomically. Each row stores `id`, `email`, `status`, `created_at`,
`consented_at` and `consent_version`. Consent version `v1` identifies the wording
“I agree to receive recipes and kitchen notes by email from Maya.” Duplicate
requests preserve every original row value, including both timestamps.
The stored `subscribed` status represents a signup request, not verified
ownership of the email address. New and duplicate signups return the same
HTTP 200 message and expose no subscriber records. GET returns 405.

All POST responses use `Cache-Control: no-store`. The handler counts actual
streamed UTF-8 bytes with a 4096-byte maximum; it does not trust Content-Length.
Malformed JSON or UTF-8 returns 400, oversized requests 413, unsupported media
types 415, and invalid payloads 422. A shared fixed-window bucket permits five
POST attempts per 60 seconds across the server process, including invalid
requests. The sixth returns 429 with `Retry-After` in seconds. Forwarded IP
headers do not create separate buckets. Restarting the process resets the
bucket; multiple processes do not share it. Storage operational failures return
a generic 503; unexpected or connection-close failures return a generic 500.
Public responses do not expose database or filesystem details.

The form requires email and consent, disables controls while pending, guards
against repeated submission, resets on success and preserves values on error.
Status and error live regions remain mounted. Its availability notice is:
“Register your interest in receiving recipes and kitchen notes. Email delivery
is not yet available.”

Run focused tests and then all unit tests from PowerShell:

```powershell
node --test unit-tests/newsletter-subscribers.test.mjs unit-tests/newsletter-validation.test.mjs unit-tests/newsletter-rate-limit.test.mjs unit-tests/newsletter-subscribe.test.mjs
npm.cmd run test:unit
```

The isolated browser suite uses port 3108, one worker, its own development
server (never reused) and `test-temp/newsletter-browser.sqlite`. It is excluded
from the default browser regression suite. Stop task-owned servers and ensure
port 3108 is free first. Run this entire block once per isolated run:

```powershell
$newsletterBrowserFiles = @(
  'test-temp/newsletter-browser.sqlite',
  'test-temp/newsletter-browser.sqlite-wal',
  'test-temp/newsletter-browser.sqlite-shm',
  'test-temp/newsletter-browser.sqlite-journal'
)
foreach ($file in $newsletterBrowserFiles) {
  if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -ErrorAction Stop }
}
$newsletterBrowserExitCode = 1
try {
  npx.cmd playwright test --config=playwright.newsletter.config.js
  $newsletterBrowserExitCode = $LASTEXITCODE
} finally {
  foreach ($file in $newsletterBrowserFiles) {
    if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -ErrorAction Stop }
  }
}
if ($newsletterBrowserExitCode -ne 0) { throw 'Newsletter browser checks failed' }
```

Cleanup must follow server teardown, including after failure. If teardown
stalls, identify and stop only the server started for that run before removing
the four exact synthetic files. Never delete the development database.
The first scenario exercises real browser submission, HTTP failures and a
read-only SQLite assertion. Only the dedicated network-failure scenario mocks
the endpoint. Unit tests use synthetic fixtures, temporary directories with
cleanup after connection closure, and controllable clocks for expiry tests.

Run existing browser regressions with `npm.cmd test -- --reporter=list` and
production compilation with `npm.cmd run build`, after development servers stop.
The current CI test job runs the existing browser suite; unit and isolated
newsletter suites require separate CI steps.

The synchronous SQLite connection has a one-second busy timeout and is closed
after each accepted request. This is a single-host persistence foundation:
schema migrations, multi-instance coordination, retention controls and
deployment-appropriate abuse protection need further work. Shared throttling
can affect unrelated visitors and allows bursts around window boundaries;
request timeouts belong at the hosting boundary. Email delivery, ownership
confirmation and unsubscribe functionality remain future work. No email is sent.

## Production

```bash
npm run build
npm start
```

Set `NEXT_PUBLIC_SITE_URL` to the publication's URL when hosting to configure
absolute metadata URLs. The contact API validates input and stores messages in
process memory; messages are lost when the server restarts. It does not send email.
