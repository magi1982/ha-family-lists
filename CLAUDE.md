# Family Lists – working notes for Claude

Home Assistant custom integration (`family_lists`): smart to-do lists with categories, a side panel, a dashboard card and an optional web sync through a Cloudflare worker (`worker/`).

## Working rules (from the maintainer)
- Answer in **German** (Swiss spelling: "ss"). Changelog in English; README in English **and** German.
- Ideas go to `NEXT.md` first; write code only after the maintainer says "mach es".
- UI texts in English **and** German. New logic needs tests.
- **Privacy:** this repo is public. Use example data only (no real names, family data, addresses, IPs, tokens). Private context belongs in `CLAUDE.local.md` (git-ignored). Worker secrets stay in `worker/.dev.vars` (git-ignored).
- Ask before every push or release.

## Commands
```bash
pytest -q tests
ruff check . && ruff format --check .
node --test tests/js/*.test.mjs                 # frontend tests
node tools/bundle.mjs && git diff --exit-code worker/dist   # worker bundle up to date
(cd worker && node --test test/*.test.js)       # worker tests
```
No own server: the integration runs inside Home Assistant (no demo port).

## Version
`custom_components/family_lists/manifest.json` (the code reads it from there), plus a `CHANGELOG.md` entry.

## Structure
- `custom_components/family_lists/` – the integration and its frontend.
- `worker/` – Cloudflare worker and mobile page for the web sync (`src/`, built into `dist/`).
- `tests/` – Python and JS tests; `tests_ha/` – tests in Home Assistant.

## Agent team (plugin `agenten-team`)
- General rules, UX and security come from the plugin `agenten-team` (repo `magi1982/claude-agents`).
- German answers use Swiss spelling: always "ss", never the Eszett.
- When the maintainer says "**mach es**": run the skill `agenten-team:mach-es` (plan → build on a `claude/…` branch → UX → tester → security → review → reflect → report). Ask before every push.
- If the plugin is not loaded: follow the same steps with built-in subagents and say in the report that the plugin was missing.
- UI work follows the shared design system (skill `agenten-team:design-system`).
