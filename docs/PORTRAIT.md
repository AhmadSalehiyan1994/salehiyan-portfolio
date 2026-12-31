# Portrait source and reuse

The homepage portrait is `public/images/ahmad-salehiyan-portrait.jpg`.

- Subject: Ahmad Salehiyan.
- Photographer and requested attribution: Sina Aghakhani.
- Source: [File:Ahmad Salehiyan.jpg on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ahmad_Salehiyan.jpg).
- License: [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/).
- Original download: https://upload.wikimedia.org/wikipedia/commons/0/0f/Ahmad_Salehiyan.jpg
- Original dimensions: 1348 × 1819 pixels; 424333 bytes.
- Original SHA-1: `117186f2092204aa5a77e59e595c5283bb19be4d`.
- Commons records an AI modification and VRT permission ticket `2026112910004328`.

The JPEG was copied unchanged from Commons. The original photographic date was not supplied; the upload date is not treated as the photographic date. Responsive image delivery may resize or re-encode it. The source portrait and adapted image versions remain subject to CC BY-SA 4.0; this image license does not change the license of the website code.

Visible credit, the Commons source link, the license link, and the AI-edit disclosure appear immediately beneath the homepage image. `lib/content.ts` is the single source for these values. `portraitJsonLd()` in `lib/seo.ts` emits matching ImageObject metadata, including creator, credit, license, source, dimensions, and the depicted person's identity.

The image's HTML `src` and structured-data `contentUrl` both reference the stable local JPEG; Next Image still supplies optimized responsive `srcset` alternatives. The supplementary `/image-sitemap.xml` identifies the homepage as the image landing page and references the full-size local JPEG. `/robots.txt` advertises both this sitemap and the existing public-page sitemap. Next.js 14.2.5's built-in metadata sitemap does not support image entries, so the image sitemap has its own static route.

When changing the photo, update its source and license information together with the visible credit and metadata. Check the new image at mobile and desktop sizes and verify the image sitemap. Image discoverability and licensable metadata eligibility do not guarantee search ranking or a Google badge.
