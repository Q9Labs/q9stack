# Philosophy

Replace this file with what your product is, how it should feel, and the bar every product decision is held to.

## Defaults

- Simplicity beats indirection: delete dead code and unused layers before adding new ones.
- Enforce invariants mechanically (types, lint, architecture rules, style checks, tests) instead of repeating prose.
- Every UI surface composes `@q9stack/design-system` primitives; styles and tokens live in one place.
- Transport and auth default to post-quantum safety: TLS 1.3 minimum with hybrid key exchange, opaque server-side sessions, and session cookies signed with a 256-bit secret.
