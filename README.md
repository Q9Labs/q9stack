# q9stack

A minimal, zero-weeds foundation for modern TypeScript applications. Point an agent at this repository or clone it directly to start a new product.

## First run

```sh
git clone https://github.com/realhasanshoaib/q9stack.git my-product
cd my-product
bun install
bun run dev
```

The app opens on http://localhost:3000 without any accounts or secrets. `/` is a bare page with a prompt to design your product's own UI, not a demo to restyle. Build it with `@q9stack/design-system`, and use the account, session, and locale helpers kept in `apps/web/src/lib` when you need them. `bun install` also sets up the git hooks. Starting from a zip instead of a clone? It skips them, so run `git init` and `bun install` again when you want them.

**Name the product.** Set `name` in the root `package.json` (lowercase letters, numbers, hyphens). Every deployed resource, the health report, and the release workflows derive from it. Then change `appTitle` in `apps/web/src/copy/catalogs.ts`.

**Connect Convex** when your product needs accounts and workspaces.

1. Run `bun run dev:convex` and follow the prompts. The first push stops with `SITE_URL must be set`, which is expected.
2. In `packages/convex`, set the two values the backend needs:

   ```sh
   bunx convex env set SITE_URL http://localhost:3000
   openssl rand -base64 32 | bunx convex env set BETTER_AUTH_SECRET
   ```

3. Run `cp .env.example .env.local` at the repo root. Fill `CONVEX_URL` and `CONVEX_SITE_URL` from `packages/convex/.env.local`, and set `VITE_CONVEX_URL` to the same value as `CONVEX_URL`.
4. Keep `bun run dev:convex` running and restart `bun run dev`.

## First deploy

Releases run from GitHub Actions. **Nightly Release** deploys `main`, **Promote to Production** ships a nightly, and **Instant Rollback** undoes either one. Create a `nightly` and a `production` environment in the repository settings, and give each its own values:

| Kind     | Name                                                | Needed for                                                                                        |
| -------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`                              | Every deploy. Account permissions: Workers Scripts Edit, Secrets Store Edit                       |
| Variable | `CLOUDFLARE_ACCOUNT_ID`                             | Every deploy                                                                                      |
| Secret   | `CONVEX_DEPLOY_KEY`                                 | Convex deploys. Use a separate Convex project for nightly                                         |
| Variable | `CONVEX_URL`, `CONVEX_SITE_URL`                     | Required with the deploy key. The `.convex.cloud` and `.convex.site` addresses of that deployment |
| Variable | `CLOUDFLARE_DOMAIN`                                 | Optional production domain. The token also needs access to its zone                               |
| Variable | `MANAGE_CLOUDFLARE_ZONE=true`, `CLOUDFLARE_ZONE_ID` | Optional zone hardening. Opt in from exactly one project per shared zone                          |

Convex rejects a push until its deployment has `SITE_URL` and `BETTER_AUTH_SECRET`, so prepare each one before its first deploy. For nightly, from `packages/convex`:

```sh
bunx convex project create my-product-nightly --team my-team
bunx convex deployment create my-team:my-product-nightly:production --type prod --default
bunx convex env set --deployment my-team:my-product-nightly:production SITE_URL https://my-product-web-nightly.my-subdomain.workers.dev
openssl rand -base64 32 | bunx convex env set --deployment my-team:my-product-nightly:production BETTER_AUTH_SECRET
bunx convex deployment token create ci --deployment my-team:my-product-nightly:production
```

The second command prints `CONVEX_URL`, and the last one prints `CONVEX_DEPLOY_KEY`. `SITE_URL` is the exact address people open, known before the Worker exists: `bun scripts/ops/project.ts nightly` prints the Worker name, and Cloudflare shows the account's `workers.dev` subdomain under Workers & Pages, where a new account picks one. Sign-up and sign-in fail with `Invalid origin` when `SITE_URL` does not match. Production uses its own project, the stage name `production`, and `CLOUDFLARE_DOMAIN` as its address when one is set.

Then run **Nightly Release**, check the result, and run **Promote to Production**. Promotion stops when a Convex value is missing. Tick `skip_convex` to ship the web app alone. The first deploy creates an `alchemy-state-store` Worker and two secrets in the Cloudflare account, where Alchemy keeps its state for every project. Leave them in place when you delete one project.

To deploy from a laptop, fill the Cloudflare section of `.env.local` and run `bun run infra:deploy --stage my-name`. It ships your local `CONVEX_URL`, so give it its own stage. Sign-in works there only once that Convex deployment's `SITE_URL` is the new Worker's address.

## Commands

```sh
bun run dev           # web app
bun run dev:convex    # Convex backend, pushing changes as you save
bun run ci            # every check CI runs
bun run e2e           # browser journeys against the running app
```

Start the dev server with `VITE_AGENT_BRIDGE=true bun run dev` before `bun run e2e`. The flag puts `window.__q9Agent` on the page, so journeys can read and operate controls by component and label. Production builds leave it out even when the flag is set.

## Stack

- **Runtime & packages:** Bun (`workspaces`, `catalog:`, 24h supply-chain release age gate)
- **Toolchain:** Vite+ (`vp check` for Oxfmt + Oxlint + custom rules + Rust TS 7 typecheck, `vp test`, `vp build`, `vp dev`)
- **Web:** TanStack Start + TanStack Router + React 19 + RTL-first logical CSS + typed copy catalog (`apps/web`)
- **Backend & auth:** Convex + Better Auth with opaque sessions stored in Convex, `HttpOnly` + `SameSite=Lax` + `Secure` cookies signed with a 256-bit secret, and 5-minute OIDC/JWKS tokens for Convex (`packages/convex`)
- **Pure domain:** Effect 4 (`Schema`, `Option`, `Struct`) with zero I/O enforced by architecture rules (`packages/domain`)
- **Design system:** Single CSS home with OKLCH light/dark tokens, motion/shape/space/type scales, and accessible UI SDK primitives (`packages/design-system`)
- **Infrastructure:** Alchemy v2 on Cloudflare, with an opt-in zone policy of TLS 1.3 minimum (hybrid PQ `X25519MLKEM768`), 0-RTT off, HTTP/3 off, and ECH off for PTCL and corporate firewall reliability (`infra`)
- **Verification:** `vp check`, Fallow (`dead-code`, `dupes`, `health`, `architecture`), `check-styles`, `check-suppressions`, `check-text`, `vp test`, and TesterArmy `e2e` (`apps/e2e`)
- **Observability:** Redacted JSON logs and errors on the console. To add Axiom or Sentry, forward records from `sink` in `apps/web/src/lib/observability.ts`, and ship Convex lines with a Convex log stream

## License

Apache-2.0. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
