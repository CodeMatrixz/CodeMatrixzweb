# Code Matrixz for Vercel

This independent export uses the public pages and assets from Code Matrixz version 40. The desktop and mobile frontend is prebuilt. Vercel serves the contents of dist and runs the four functions in api. No Next.js build, Cloudflare account or Sites login is needed.

## Deploy

1. Extract the ZIP. Put the contents of Code-Matrixz in a private Git repository. Include dist, api, lib, src, package.json and vercel.json. Keep credentials out of Git.
2. Create an empty PostgreSQL database, for example in Neon. Run the contents of drizzle/0001_business_intake.sql once in its SQL editor. The two tables store submissions and PDF chunks. Use a dedicated database user with SELECT and INSERT on both tables and UPDATE on the business_intake status column.
3. Import the repository into Vercel. Set the root to the directory containing vercel.json. Select Other as the framework, Node.js 24, default npm installation, no build command and dist as the output directory. Leave the functions at the project root. Uploading dist alone omits the APIs.
4. Before deploying, add the environment variables below to the intended deployment environment. Use a separate database for previews. Redeploy after changing settings.
5. Deploy and test the generated HTTPS URL. Under Project Settings → Domains add your domain, then apply the DNS records Vercel displays at your DNS provider. Keep the existing domain settings until you have checked the new deployment. This archive makes no changes to your DNS or original site.

## Environment variables

| Name | Value |
| --- | --- |
| DATABASE_URL | Provider-issued pooled PostgreSQL URL with TLS enabled and certificate verification, ideally sslmode=verify-full. Forms need this to save submissions. |
| ADMIN_EMAIL | One email address used as the inbox username. |
| ADMIN_PASSWORD | Unique random password of 24 or more characters. Generate one locally with the command below. |
| RESEND_API_KEY | Optional Resend secret for email alerts. |
| EMAIL_FROM | Optional verified sender address. Both Resend settings are needed to send alerts. |
| INTAKE_NOTIFICATION_EMAIL | Optional notification recipient. Defaults to the consultation address in src/business.json. |

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Open /admin over HTTPS. Enter the administrator email and password in the browser prompt. This is single-account HTTP Basic authentication. Use a private browser window and close it after reviewing the inbox. Missing or short credentials disable access. Configure Vercel rate limits for /admin, /admin/* and /api/* before public launch. Keep the deployment private during testing. Importing into Vercel does not transfer the original site's access restrictions, inbox data, domain or secrets.

## Verify

Run `npm test` with Node.js 24. This checks form validation, PDF storage, admin access, all 30 pages and internal references using an in-memory database. Run `npm start` to preview at http://127.0.0.1:8787. The preview uses temporary data, sends no emails and ignores production secrets. To test the local inbox set LOCAL_ADMIN_EMAIL and LOCAL_ADMIN_PASSWORD before starting it.

On Vercel, use fictional details to submit a contact enquiry and a careers application with a test PDF up to 3 MiB. Open /admin, download the PDF and mark a submission reviewed. Check /api/business, /about, /services/ai-automation, /blog and /contact. Confirm the menu, book, reviews and scrolling on a phone and a desktop. Test email alerts separately. Database writes are committed before notifications. A notification failure does not undo a submission.

## Editing and launch notes

- dist/_preview contains active styles, animations, routing data and controls. dist/_next contains compiled browser code. The original React component sources were unavailable. Some text occurs in both HTML and JavaScript.
- src/business.json supplies contact, service and position settings. src/journal holds blog content. scripts includes the existing Python generators. No regeneration is required to deploy.
- api contains Vercel handlers. lib contains the form, inbox and PostgreSQL logic. The database connection uses the pg package installed during deployment.
- The original robots.txt and noindex tags are preserved. Review these and the existing codematrixz.com metadata before enabling search indexing on a public domain.
- Documentation is available at https://vercel.com/docs/functions/runtimes/node-js and https://vercel.com/docs/project-configuration/vercel-json.
