# Code Matrixz website files

Published version 40, commit `6aee6731d34dce81aa87eb2ac6b375d3ce3dcaab`. This folder contains the tracked project files plus this guide and a local development helper. Extract the entire ZIP before running any commands.

## Run locally

Use Python 3.11 or later and Node.js 24. Open a terminal in the folder containing this guide. The helper uses only built-in modules.

```sh
node local.mjs
```

Visit http://127.0.0.1:8787 in a browser. Stop with Ctrl+C. Restart after making changes. Set the PYTHON environment variable to the Python executable if needed. To check the build and routes without starting a web server, run `node local.mjs --check`.

The helper packages the site at startup, which regenerates shared footers, the blog and technology pages. It uses a temporary SQLite database for test enquiries and applications. Records disappear when the process exits. Email and authenticated inbox access are disabled locally. Use fictional data for testing.

## Where to edit

| Folder or file | Contents |
| --- | --- |
| dist/ | Served HTML pages, brand artwork and media. Keep the folder when rebuilding. |
| dist/services/ | Five individual service pages. The overview is dist/services.html. |
| dist/_preview/ | Active stylesheets, animations, controls, runtime scripts, local images and navigation data. |
| dist/_next/ | Compiled Next.js browser code, CSS, fonts and media. |
| src/journal/ | Editable article text, headings and sources for all ten posts. |
| src/business.json | Contact details, service options and careers data for scripts and APIs. Some page text also lives in the frontend. |
| scripts/ | Python generators for shared footers, technology pages, blog pages and the deployment bundle. |
| worker/ | Request routing, forms, storage and inbox logic. |
| drizzle/ | Database schema and migration metadata. |
| .openai/ | Original project binding for Sites. |
| dist/licenses/ | Font licences. |

Edit scripts/technologies.py for the five technology pages and scripts/blog.py for the blog templates. The generated HTML in dist/technologies/ and dist/blog/ is replaced on each build. Edit scripts/footer.py for shared footer links. Use dist/_preview/preview.css for active styling. Some files in src/ are earlier reference copies.

The repository includes a captured Next.js frontend. The original React component files and complete Next.js development project were unavailable. Some pages use both server-rendered HTML and bundled browser logic, so HTML-only changes can be overwritten during browser startup. Keep asset paths intact and test changes after navigation. Opening index.html directly will not resolve the root-relative links or APIs.

## Hosting

See README.md for the production package command and configuration. The bundle needs a Worker environment and D1 database. Deployment outside Sites requires a trusted authentication layer for the inbox. Never trust identity headers supplied directly by visitors. The local helper is for development only.

No production credentials, inbox records, applicant files or Git history are included.
