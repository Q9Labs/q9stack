# q9stack

A minimal, zero-weeds foundation for modern TypeScript applications. Point an agent at this repository or clone it directly to start a new product.

## First run

```sh
git clone https://github.com/realhasanshoaib/q9stack.git my-product
cd my-product
bun install
bun run dev
```

The app opens on http://localhost:3000 without any accounts or secrets. `bun install` also sets up the git hooks. Starting from a zip instead of a clone? It skips them, so run `git init` and `bun install` again when you want them.

**Name the product.** Set `name` in the root `package.json` (lowercase letters, numbers, hyphens). Every deployed resource, the health report, and the release workflows derive from it. Then change `appTitle` in `apps/web/src/copy/catalogs.ts`.

**Connect Convex** to turn on accounts and workspaces.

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

| Kind     | Name                                                | Needed for                                                               |
| -------- | --------------------------------------------------- | ------------------------------------------------------------------------ |
| Secret   | `CLOUDFLARE_API_TOKEN`                              | Every deploy. Needs Workers Scripts: Edit and Secrets Store: Edit        |
| Variable | `CLOUDFLARE_ACCOUNT_ID`                             | Every deploy                                                             |
| Secret   | `CONVEX_DEPLOY_KEY`                                 | Convex deploys. Use a separate Convex project for nightly                |
| Variable | `CONVEX_URL`, `CONVEX_SITE_URL`                     | Connecting the web app to that Convex deployment                         |
| Variable | `CLOUDFLARE_DOMAIN`                                 | Optional production domain. The token also needs access to its zone      |
| Variable | `MANAGE_CLOUDFLARE_ZONE=true`, `CLOUDFLARE_ZONE_ID` | Optional zone hardening. Opt in from exactly one project per shared zone |

Before the first deploy, set `SITE_URL` and `BETTER_AUTH_SECRET` on each Convex deployment, because Convex rejects the push without them. `SITE_URL` is the address people open, such as `https://my-product-web-nightly.<account>.workers.dev` for nightly. Then run **Nightly Release**, check the result, and run **Promote to Production**.

Promotion stops when a Convex value is missing. Tick `skip_convex` to ship the web app alone. The first deploy creates an `alchemy-state-store` Worker in the Cloudflare account, where Alchemy keeps its state for every project.

## Commands

```sh
bun run dev           # web app
bun run dev:convex    # Convex backend, pushing changes as you save
bun run ci            # every check CI runs
bun run e2e           # browser journeys against the running app
```

## Stack

- **Runtime & packages:** Bun (`workspaces`, `catalog:`, 24h supply-chain release age gate)
- **Toolchain:** Vite+ (`vp check` for Oxfmt + Oxlint + custom rules + Rust TS 7 typecheck, `vp test`, `vp build`, `vp dev`)
- **Web:** TanStack Start + TanStack Router + React 19 + RTL-first logical CSS + typed copy catalog (`apps/web`)
- **Backend & auth:** Convex + Better Auth with opaque sessions stored in Convex, `HttpOnly` + `SameSite=Lax` + `Secure` cookies signed with a 256-bit secret, and 5-minute OIDC/JWKS tokens for Convex (`packages/convex`)
- **Pure domain:** Effect 4 (`Schema`, `Option`, `Struct`) with zero I/O enforced by architecture rules (`packages/domain`)
- **Design system:** Single CSS home with OKLCH light/dark tokens, motion/shape/space/type scales, and accessible UI SDK primitives (`packages/design-system`)
- **Infrastructure:** Alchemy v2 on Cloudflare, with an opt-in zone policy of TLS 1.3 minimum (hybrid PQ `X25519MLKEM768`), 0-RTT off, HTTP/3 off, and ECH off for PTCL and corporate firewall reliability (`infra`)
- **Verification:** `vp check`, Fallow (`dead-code`, `dupes`, `health`, `architecture`), `check-styles`, `check-suppressions`, `check-text`, `vp test`, and TesterArmy `e2e` (`apps/e2e`)

## License

Apache-2.0. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
