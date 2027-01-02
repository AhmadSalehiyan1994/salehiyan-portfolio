# Website maintenance

The site uses Next.js 16, React 19, and Node.js 24. The Node version is recorded in `.nvmrc`, `package.json`, and the GitHub workflows. Vercel reads the Node version from `package.json`.

Before publishing:

```sh
npm ci
npm run check
npm audit
npm run build
npm run seo:audit
npm run ui:audit
npm run lighthouse:ci
```

The SEO audit checks every public sitemap page, metadata, structured data, internal links, social images, redirects, draft exclusions, and crawler access. The interaction audit checks all public pages at five widths, automated WCAG A/AA rules, navigation, and simulated contact-form outcomes. Formspree requests are intercepted by the interaction audit; it sends no real messages. A passing simulation does not establish real inbox delivery.

Keep the asynchronous request APIs in route handlers and session/CSRF helpers awaited. Regression tests cover missing and mismatched CSRF tokens, invalid and revoked sessions, role preservation, and disabled routes. The proxy keeps the unfinished polls, admin, and newsletter sections unavailable.

Keep the portrait's existing attribution, license, AI-edit disclosure, and stable image-sitemap URL. See `PORTRAIT.md` for those details.

Update academic facts only after owner confirmation. In particular, the expected Applied Statistics graduation date, manuscript statuses, and unpublished industry resume need owner confirmation before changing their status. Automated checks cannot validate these claims or guarantee search rankings.

After publishing, confirm both GitHub workflows and the Vercel deployment succeed, then run the audits against the production domain using `-- --url https://www.salehiyan.com`. Preserve the older working copy and its uncommitted changes; use the current GitHub source for future releases.
