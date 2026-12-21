# Code Matrixz website

This Site retains the captured frontend, including its layout, stylesheets, responsive behavior and motion. The existing page templates display Code Matrixz's services, published case studies, FAQs, testimonials, vacancies and contact information.

- `dist/` contains the site frontend and local route data.
- `src/business.json` contains verified business settings and application options.
- `worker/` contains the intake APIs, the restricted inbox and asset serving.
- `drizzle/` contains the schema for enquiries, applications and PDF résumé parts.
- `scripts/package-site.py` builds the upload archive from the existing frontend and the Worker.

The source for business claims and contact details is https://www.codematrixz.com/. The contact page and navigation publish +91 7200006850. A different number appears elsewhere on the source site. The published logo was captured from the original asset and fitted to the existing logo dimensions.

## Runtime dependencies

The Worker serves the bundled pages, navigation data, fonts, brand images, and 3D rendering assets. Browser requests for data and resources stay on the Site origin. The business website and social profiles are visitor links or metadata.

The production manifest binds the Site's D1 database as `DB`. There are no storage bucket bindings. Sites supplies sign-in and private access, and the Worker uses `ADMIN_EMAIL` to authorize inbox access separately. The Worker can call Resend for notifications when the sender and API key are configured.

## Intake and access

Submissions go to the same-origin endpoints `/api/contact` and `/api/careers`. The Site stores submissions and résumé parts in D1. Visitors see confirmation only after the database accepts a submission.

The Site preserves its private audience. Set `ADMIN_EMAIL` to the comma-separated ChatGPT email addresses allowed to open `/admin/`. The Worker checks the identity supplied by Sites before displaying or updating records.

Optional email notifications use Resend. Configure `RESEND_API_KEY` and a verified `EMAIL_FROM` through Site secrets. `INTAKE_NOTIFICATION_EMAIL` can override the published consultation address. The notification contains a reference ID and inbox link. Submission records remain in D1 when email is unconfigured or delivery fails.

Build for Sites with `python scripts/package-site.py /absolute/path/site.tar.gz`.
