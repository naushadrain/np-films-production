# Studio authentication and account management

## First deployment

1. Install the lockfile with `npm ci`. Keep the site's existing database and inquiry settings. Merge auth settings from `.env.example` into the hosting secret store.
2. Set `BETTER_AUTH_URL` to the exact public origin without a trailing slash. Production requires HTTPS. Set `BETTER_AUTH_SECRET` to at least 32 high-entropy characters, shared by all instances. Use a password manager or secret generator. Back up this key securely because it protects encrypted authenticator material and provider credentials.
3. Verify a sender domain in Resend. Set `AUTH_EMAIL_FROM` to a sender address on that domain and `RESEND_API_KEY` to a sending key. Run `npm run auth:validate`. Test delivery, spam handling and bounce monitoring with a studio-controlled mailbox before inviting staff.
4. Review the SQL under `db/migrations`. Use `DATABASE_URL_UNPOOLED` and the migration role to run `npm run db:migrate` on a disposable branch first. Approve the deployment migration separately. The runtime uses `DATABASE_URL` and needs DML access to the auth tables. Allow outbound PostgreSQL traffic from each Node deployment. The dedicated auth pool allows four connections per instance. Account for instance count when sizing the Neon pooled endpoint.
5. Provide `NP_SEED_EMAIL` and `NP_SEED_PASSWORD` in the bootstrap process's secret environment. Run `npm run auth:seed` once against the approved target, then remove the seed password from that environment. The script initializes the role catalog and calls Better Auth's password signup API. Rerunning with the same administrator preserves their credential and grants. A matching ordinary account requires operator review. Only the seed can create a root administrator.
6. Verify the seed mailbox, sign in at `/admin/login`, and enroll an authenticator. Store the backup codes in a password manager. The first successful code unlocks staff functions. Visit **Users & Roles → Manage users and access** to invite additional users.
7. For Google, set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, register `https://YOUR-DOMAIN/api/auth/callback/google` at Google and rebuild the sign-in page. Google sign-in is restricted to provisioned identities. OAuth alone does not confer second-factor proof for an enrolled account. Verify the real consent and callback flow with your own Google project.

The previous environment-account hashes and signed admin cookie are retired. Provision existing staff through invitations. Existing draft history uses its original private storage directory.

## Account lifecycle

| Page | Behavior |
| --- | --- |
| `/admin/login` | Email/password sign-in and optional Google sign-in |
| `/admin/invitation` | The invited mailbox chooses its display name and password. A 24-hour invitation is redeemed once, and a new invitation supersedes the old one |
| `/admin/verify-email`, `/admin/resend-verification` | Verification requires an explicit confirmation. A digest makes each signed verification link single-use. Links expire after 30 minutes |
| `/admin/forgot-password`, `/admin/reset-password` | Generic email response, 20-minute single-use link, password replacement and session revocation |
| `/admin/two-factor` | Six-digit authenticator code or single-use backup code, with optional trusted device |
| `/admin/account` | Profile, password, authenticator enrollment/disable, backup-code regeneration, active sessions and sign-out from all devices |
| `/admin/users` | Granted users can inspect accounts, invite, suspend or restore. Root administrators can edit memberships and role grants. Audit readers can inspect recent events |
| `/admin/dashboard` | Resolves live grants before loading drafts. Every mutation independently checks access. The public preview remains a sample workspace |

Invitations grant CUSTOMER with an empty permission set. The recipient must verify their email. Password recovery preserves enrollment, and a backup code can recover access when an authenticator is unavailable. A user who loses both factors requires an identity-verified operator recovery process. Staff may suspend the account while investigating. Reissuing an invitation recovers a failed acceptance before the account exists. For an existing unverified account, resend verification.

## Sessions and sensitive operations

Better Auth signs the HttpOnly cookie and stores sessions in PostgreSQL. Secure cookies are enabled on HTTPS and SameSite is Lax for the OAuth callback. Session lifetime is eight hours, with rolling renewal eligible after 30 minutes. The private workspace renews on activity. Authorization reads the current session and user from PostgreSQL. The browser receives opaque device IDs for revocation and only the required QR and recovery codes during setup. Mobile JWTs and refresh tokens are outside the current interface.

The browser handler admits an explicit endpoint list, validates JSON and the configured Origin on POST, and returns a minimal response. Verification, reset and invitation emails put their secrets in URL fragments. The form removes the fragment after opening. Authenticator QR encoding runs locally. Better Auth handles password hashing, encrypted authenticator and backup-code storage, encrypted OAuth tokens, signed state and CSRF validation.

The two-factor plugin verifies challenges and handles signed trusted-device credentials. Staff capabilities require both enrollment and session proof. Account security changes require confirmation of the current password. Revocation of all devices clears outstanding trust records and sessions. Suspension invalidates sessions and recovery challenges. User and policy mutations require live grants; edits to root accounts and self-assigned privileges are blocked. The project has one authorization system, with no separately exposed administrator plugin.

Better Auth's PostgreSQL rate-limit table is shared across instances. Account sign-in and sensitive password confirmations also use atomic PostgreSQL counters keyed by an HMAC. Configure `AUTH_TRUSTED_IP_HEADER` only if the ingress overwrites that header with one validated IP and prevents direct connections to the origin. The fallback shares one network quota. Limit request body sizes at the ingress. Set retention for expired sessions, verifications, invites, proofs and rate counters, and retain security audit events according to studio policy.

## Data model and code map

| Files | Responsibility |
| --- | --- |
| `scripts/auth-schema.ts`, `scripts/generate-auth-schema.mjs`, `lib/auth/options.ts` | Pinned Better Auth CLI input and PostgreSQL post-processing. Run `npm run auth:schema` and review its diff before generating a migration |
| `db/schema/{users,sessions,accounts,verifications,two-factor,rate-limit}.ts` | Generated library fields split by entity. Dates use timestamptz. Provider identities and per-user second-factor configuration are unique |
| `db/schema/access.ts`, `db/schema/index.ts`, `db/migrations/` | Role, permission, membership, grants, security audit, invitation, verification proof and attempt state; schema registry and migration history |
| `config/auth-env.ts`, `db/auth-client.ts`, `lib/auth/server.ts` | Validated server settings, lazy transactional pool and configured authentication instance |
| `lib/auth/{access,policy,store,provision,mail}.ts` | Session and permission guards, role policy, shared counters, role initialization and Resend templates |
| `app/api/auth/[...all]/route.ts` | Browser protocol, trusted-origin boundary, MFA and cookie forwarding |
| `app/(dashboard)/admin/{login,[flow],account,users,dashboard}/` | Login, recovery and enrollment flows, profile/security, staff directory and protected workspace |
| `app/(dashboard)/admin/{actions,account-actions}.ts` | Protected draft mutations, logout, invitations, verified registration and account administration |
| `components/auth/{Forms,SessionRenewal}.tsx`, `components/admin/Workspace.tsx`, `lib/admin-records.ts` | Accessible account forms, private-session renewal, permission-aware navigation and filtered draft reads |
| `scripts/{validate-auth,seed-admin}.ts` | Operator validation and explicit idempotent bootstrap |
| `tests/unit/auth.test.ts`, `tests/integration/auth.test.ts` | Policy/HTTP boundary contracts and real PostgreSQL credential, MFA and administration flows |

Users have many accounts, sessions and memberships, and one authenticator enrollment. Membership links users to roles, and role grants link roles to permissions. Composite primary keys prevent duplicate grants. Authentication identities use Better Auth text IDs. Custom entities use UUIDs, and audit subject/actor references survive user deletion through nullable foreign keys. Ephemeral throttle rows use a keyed digest. Audit events store event type, actor, subject and timestamp. Passwords, bearer credentials, backup codes and email-link secrets are excluded from logs.

Run `npm run test:unit`, `npm run typecheck`, `npm run lint` and `npm run build`. For integration testing, supply a dedicated PostgreSQL/Neon branch as `TEST_DATABASE_URL`. The auth suite creates a randomly named schema, applies the reviewed SQL there, captures emails in memory, and drops only its own schema. The separate existing connectivity test uses Neon HTTP and requires a Neon endpoint. Real sender delivery and OAuth consent must be checked with deployment credentials.

References: [Better Auth CLI](https://better-auth.com/docs/concepts/cli), [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle), [two-factor authentication](https://better-auth.com/docs/plugins/2fa), and [rate limiting](https://better-auth.com/docs/concepts/rate-limit).
