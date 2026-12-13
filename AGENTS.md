<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Post 237 website: working rules

- **Board:** GitHub Project #10 (https://github.com/users/cyaxsoftware/projects/10), issues in `cyaxsoftware/post237`. Work only the card in **In progress**; move a card there before starting. Work found along the way becomes its own card (Purpose / Description / Success criteria). Commit per card with `Refs #n`.
- **Branches:** work and push on `develop`. Merge to `main` (which deploys the live site) only when the owner has confirmed the work on develop.
- **Scope:** finish a card to its success criteria and stop. Suggest extras as cards.
- **Checks:** `npm run check` (lint, typecheck, unit tests) before committing. Do not run browser/e2e suites without asking the owner.
- **UI:** the owner reviews UI locally (`npm run dev`) before anything is pushed or a PR is opened.
- **Content:** pages read data only through `src/lib/content`; content files are the interim source until Supabase (#16). Record unverified facts and conflicts in issue #15, never silently pick one.
- **Design inputs:** `docs/START_HERE.md`, `docs/POST237_STYLE_GUIDE.md`, `docs/reference/`. Image masters in `assets/`.
- **Links:** use `A` (`src/components/A.tsx`) or `ButtonLink` for every link, never a raw `<a>`; external http(s) links open in a new tab. A test enforces this.
- **Forms:** public forms must never request service documents or payment details (FR-11). Post forms only to this site's own endpoints.
