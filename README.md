# NP Films Production

Dallas photography and cinematography studio website built with Next.js App Router. The shared header, footer, logo, typography, homepage photography, and film player carry through the public site.

## Run the site

Install dependencies with `npm ci`. Use `npm run dev` for development, `npm run lint` for lint checks, and `npm run build` followed by `npm start` to serve a production build.

## Implementation report

### Database foundation

Merge the database settings from `.env.example` into your local configuration. Run `npm run env:validate` and `npm run db:test` to validate settings and check the Neon connection. Use `/api/health` for application liveness and `/api/health/ready` for database readiness. For setup, tests and migrations, see [Database operations](docs/DATABASE.md), [CMS architecture](docs/ARCHITECTURE.md) and [Troubleshooting](docs/TROUBLESHOOTING.md).

| Area | Enabled routes and functionality |
| --- | --- |
| Studio | `/`, `/services`, `/about`, `/experience`, `/packages`, `/faq`. The homepage links into the collections, service detail pages, searchable FAQ, and consultation flow. Packages use quote requests. |
| Services | Under `/services/`: `wedding-photography`, `engagement-photography`, `portrait-photography`, `event-photography`, `wedding-cinematography`. Pages include preparation and coverage information, related work, FAQs, and service-specific consultation links. |
| Photography | `/portfolio`; categories `weddings`, `engagements`, `portraits`, `events`; individual editorial studies `the-last-light`, `just-the-two-of-us`, `an-open-smile`, `a-place-at-the-table`, and `at-your-side`. Detail pages include keyboard-operable, full-screen image viewing and project navigation. |
| Films | `/films`, `/films/wedding-films`, `/films/a-closer-look`, `/films/into-the-evening`. Playback uses local media, posters, native controls, and silent audio. |
| Journal | `/journal`, `/journal/building-a-wedding-photo-timeline`, `/journal/preparing-for-a-portrait-session`. Includes search, category selection, article sharing, and related reading. |
| Inquiries | `/contact`, `/booking`, `/booking/confirmation`; same-origin POST to `/api/inquiry`. Five-step bookings support service/package preselection, review, correction, consent, reference generation, and a browser-private receipt. |
| Policies | `/privacy-policy`, `/terms-and-conditions`, `/cancellation-policy`. Drafts are identified on the page and excluded from the sitemap. |
| Discovery and errors | Custom photographic 404, `/robots.txt`, `/sitemap.xml`, page-specific search/social metadata, business and service structured data. Unknown and unavailable routes return HTTP 404. |

### Content and availability

`config/editorial.ts` contains the active services, photography and film studies, articles, packages, and FAQ. `config/pages.ts` defines the public page registry used for static generation, routing, metadata, and the sitemap. Update confirmed public contact details, social profiles, and hours in `config/site.ts`.

The existing Pexels photography and silent motion studies remain identified as editorial samples. Supply publication-approved projects, project-specific images and films, any permitted credits or locations, the founder portrait and personal message, and verified testimonials before presenting commissioned work. Family and commercial services, additional film categories, and private galleries are closed. No private photographs belong in `public/`. Gallery launch requires authenticated or securely invited access, private storage, expiration, favorites, and permission-controlled downloads.

### Deployment configuration

Set the following values in the deployment environment before building. Keep server keys in the hosting platform’s secret store. Rebuild after changing configuration. No credentials are included in the repository.

| Setting | Purpose |
| --- | --- |
| `SITE_URL` | Confirmed public HTTPS origin for canonical URLs, social images, sitemap, and form origin checks. Without an origin the site requests no indexing. Loopback HTTP is supported for local tests. |
| `RESEND_API_KEY` | Server-only transactional email credential. |
| `INQUIRY_FROM` | Verified sender address at the studio’s email provider. |
| `STUDIO_INBOX` | Approved, monitored recipient for inquiries. This address is also the reply-to address on customer acknowledgments. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public widget key for the website hostname. |
| `TURNSTILE_SECRET` | Server-side spam-check credential. |
| `RECEIPT_KEY` | A 32-byte key encoded as 64 hexadecimal characters. When omitted, the app derives a dedicated receipt key from `BETTER_AUTH_SECRET`. Rotating the active key invalidates existing receipts. |

Apply migration `0005_client_requests` with `npm run db:migrate` before serving the forms. Valid submissions are saved to PostgreSQL. Retrying the same submission preserves its reference. Booking confirmations use an encrypted, HTTP-only cookie scoped to the confirmation page for 30 minutes. Bookings start pending studio review.

The forms use `SITE_URL` or the configured `BETTER_AUTH_URL` for same-origin checks. Deployed forms require both Turnstile keys and HTTPS. Local development on a loopback origin also supports database-only submissions when both keys are absent. Configure all three inquiry email settings (`RESEND_API_KEY`, `INQUIRY_FROM`, `STUDIO_INBOX`) to enable the studio notification and customer acknowledgment.

### Verification and launch

#### Studio administration

Open `/admin/preview` for a sample workspace. Catalog totals come from the existing public content registry. Sample client records and analytics are confined to the preview. Preview drafts survive refreshes in the same tab. Imported media previews last for the current view.

The private workspace is at `/admin/dashboard` with sign-in at `/admin/login`. Configure the following on the server before using it:

- Configure Better Auth, Neon and the verified Resend sender, review the authentication migration, and bootstrap the first administrator. See [Authentication operations](docs/AUTHENTICATION.md).
- Set `NP_ADMIN_DATA_DIR` to a private durable directory outside the public web root for existing studio drafts and their activity history. Use a shared persistent volume for multiple instances.

Client Inquiries lists the booking and contact requests the staff member can access. Bookings includes a Dallas consultation calendar. Clients groups request history by normalized email address, and Contact Messages shows contact submissions. Staff can inspect submitted details and change statuses. Booking access uses `bookings.manage` and contact access uses `customers.manage`. Earlier email-only inquiries stay in the original mailbox.

The configured local production build was exercised using synthetic input and mocked spam-check and mail responses. Browser checks covered the 33 public content routes at 390, 768, and 1440 pixels, including canonical URLs, social images, page titles, internal destinations, and horizontal overflow. Interaction checks covered mobile navigation, the image viewer, film playback, FAQ and journal search, form validation, booking review/edit, both email batch recipients, and private confirmation access. Automated WCAG A/AA checks ran on representative templates. Live delivery and deployment configuration still require testing on the studio’s final domain.

Before launch, approve business contact details, package specifications and payment terms, legal text and retention practices, permissions for commissioned media, and the final domain. Configure the verified sender, inbox, spam protection and receipt key, then run a real contact and booking smoke test with a studio-controlled recipient. Private galleries remain a separate gated rollout.
