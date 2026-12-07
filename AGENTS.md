# ShopSense AI frontend: agent facts

- Purpose: shopper product discovery. A local ranking provider is the default; a remote AI provider is optional.
  When v2 offers answer 501, the UI falls back to v1. A read-only `/staff` page has no sign-in (loopback only).
- Stack: Next.js 16, React 19, TypeScript (strict), Vitest, Playwright. Node 24.15.0; use `npm.cmd` in PowerShell.
- Backend: the sibling `shopsense-backend` repository (native Node ESM, SQLite by default, no build step).
- Ports: the owner's live app uses 5801 (UI) and 5802 (API). Tests use 5881 and 5882. Probe before launching, with
  `node scripts/check-ports.mjs` from the workspace root. Never stop a process you did not start.
- Mock mode: `NEXT_PUBLIC_IS_MOCK` defaults to true. A build needs `SHOPSENSE_MOCK_API_URL`
  (or `SHOPSENSE_REAL_API_URL` when mock is false).
- Content model: `public/shopsense-ai-model.json` is the active contract (schema-validated, bundled fallback).
  The backend keeps a snapshot; run `node scripts/sync-content-model.mjs` there after changing it.
- Commands: `npm.cmd run format:check`, `lint`, `typecheck`, `test:cov`, `build`, `test:e2e`, `npm.cmd audit`.
  Run `test:e2e` once with `NEXT_PUBLIC_IS_MOCK=true` and once with `false`.
- CI clones the backend at the same branch name (falls back to main). Use one branch name in both repositories.
- DANGER: the backend's `.env.local` and other `.env*.local` files hold a live remote-AI key and a hosted database URL.
  Never open, print, copy or commit any `.env*` file except `.env.example`. Never run the backend's `npm start`,
  `npm run dev`, `check:ai` or `catalog:seed:postgres`; they load those files. Run tests with
  `SHOPSENSE_STORAGE=sqlite`, `SHOPSENSE_AI_PROVIDER=local`, `SHOPSENSE_AI_FALLBACK_PROVIDER=none` and the private
  variables set to empty strings, through a small Node wrapper.
- Read [README.md](README.md) and [docs/architecture.md](docs/architecture.md). The original blueprint is archived in
  [docs/history/agents-blueprint.md](docs/history/agents-blueprint.md) and is not normative.
