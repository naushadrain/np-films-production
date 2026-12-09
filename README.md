# NP Films Production

Dallas photography and cinematography studio website built with Next.js App Router. The shared header, footer, logo, typography, homepage photography, and film player carry through the public site.

## Run the site

Install dependencies with `npm ci`. Use `npm run dev` for development, `npm run lint` for lint checks, and `npm run build` followed by `npm start` to serve a production build.

## Implementation report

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
| `RECEIPT_KEY` | A cryptographically random 32-byte key encoded as 64 hexadecimal characters, shared by all production instances. Rotating it invalidates existing receipts. |

When configured, the server validates the consent, field values, origin, request size, and spam-check result before submitting two messages as an idempotent email batch. The studio inbox receives the inquiry and acts as the business record. The customer receives an acknowledgment. Provider acceptance triggers success; monitor actual delivery, bounces, and replies in the email provider. Booking confirmation reads an authenticated, encrypted, HTTP-only cookie scoped to the confirmation page with a 30-minute lifetime. A reference alone cannot retrieve it. A request leaves the date pending studio approval.

### Verification and launch

#### Studio administration

Open `/admin/preview` for a sample workspace. Catalog totals come from the existing public content registry. Sample client records and analytics are confined to the preview. Preview drafts survive refreshes in the same tab. Imported media previews last for the current view.

The private workspace is at `/admin/dashboard` with sign-in at `/admin/login`. Configure the following on the server before using it:

- Generate each account with `node scripts/create-admin-account.mjs admin@example.com "Super Admin"`. The supported roles are Super Admin, Content Manager and Booking Manager. Set `NP_ADMIN_ACCOUNTS` to a JSON array of the generated account records. Deliver the generated password privately.
- Set `NP_ADMIN_SECRET` to a random signing secret, for example the output of `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Rotating it invalidates existing sessions. Production cookies require HTTPS.
- Set `NP_ADMIN_DATA_DIR` to a private, durable directory outside the public web root. The server process needs read/write access. Draft changes and their audit entries are stored together there. Use a shared persistent volume for multiple instances. Login throttling is per process, so configure shared rate limiting for a multi-instance deployment.

The current release supports authenticated draft editing and deletion. Publishing changes to public routes, permanent media storage, inbox/calendar synchronization and visitor tracking are separate integrations. Public inquiries continue through the existing email flow.

The configured local production build was exercised using synthetic input and mocked spam-check and mail responses. Browser checks covered the 33 public content routes at 390, 768, and 1440 pixels, including canonical URLs, social images, page titles, internal destinations, and horizontal overflow. Interaction checks covered mobile navigation, the image viewer, film playback, FAQ and journal search, form validation, booking review/edit, both email batch recipients, and private confirmation access. Automated WCAG A/AA checks ran on representative templates. Live delivery and deployment configuration still require testing on the studio’s final domain.

Before launch, approve business contact details, package specifications and payment terms, legal text and retention practices, permissions for commissioned media, and the final domain. Configure the verified sender, inbox, spam protection and receipt key, then run a real contact and booking smoke test with a studio-controlled recipient. Private galleries remain a separate gated rollout.
