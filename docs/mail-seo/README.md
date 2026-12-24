# ANSH AFT Mail — production SEO patch

Production origin: `https://ansh-aft-mail.netlify.app/`

The Mail site is a static Netlify site whose source is not part of this
workspace. The files in this folder are the exact patch to apply to that site's
deployment (same folder as `index.html`), followed by a Netlify redeploy.

## Files

| File | Destination on the Mail site |
| --- | --- |
| `head-snippet.html` | Paste the whole block inside `<head>` of `index.html`, after the existing `<meta name="description">` line |
| `founder-section.html` | Replace the existing `<section class="sec" id="founder" ...>...</section>` block |
| `robots.txt` | `/robots.txt` (site root) |
| `sitemap.xml` | `/sitemap.xml` (site root) |
| `og-image.png` | `/og-image.png` (1200×630 social preview) |
| `icon.png` | `/icon.png` (512×512 logo referenced by JSON-LD) |

## Founder section edits

1. Replace the founder section with `founder-section.html`. It removes age,
   real name, location and dark-web claims, keeps only the public professional
   description, and links both official projects plus the GitHub profile.
2. In the FAQ, replace the answer of **Who is the founder?** with:

   > The founder is **Ansh Aft**, a cyber security researcher and bug finder who
   > built **ANSH AFT Mail** and **ANSH AFT API PANNEL**.

3. In the copyright comment at the top of `index.html`, change
   `Founder & Developer: ANSH AFT (Ansh Tiwari)` to
   `Founder & Developer: ANSH AFT`.

4. No other markup, scripts or behaviour should change.

## Head metadata

Paste `head-snippet.html` inside `<head>`. It adds:

- canonical `https://ansh-aft-mail.netlify.app/`
- Open Graph and Twitter `summary_large_image` tags using `/og-image.png`
- JSON-LD `WebSite`, `Organization` (`ANSH AFT Mail`) and `Person` (`Ansh Aft`,
  consistent with `https://anshaft.vercel.app/#founder`)

The existing `<meta name="robots" content="index, follow, max-image-preview:large">`
already keeps the public page indexable; keep it.

## Deploy

1. Add the six files above to the folder that Netlify deploys as `index.html`'s
   root (or upload them to the same directory in the connected Git repo).
2. Redeploy on Netlify.
3. Verify independently:
   - `https://ansh-aft-mail.netlify.app/robots.txt` → 200 text/plain
   - `https://ansh-aft-mail.netlify.app/sitemap.xml` → 200 application/xml
   - `https://ansh-aft-mail.netlify.app/og-image.png` → 200 image/png
   - Homepage source contains canonical, OG/Twitter tags and JSON-LD
4. Google Search Console: add the URL-prefix property
   `https://ansh-aft-mail.netlify.app/`, verify it (HTML tag or DNS), submit
   `https://ansh-aft-mail.netlify.app/sitemap.xml`, then use URL Inspection →
   Request indexing for `/`.

Do not add a fake Google verification code. Only paste the real tag/value issued
by Search Console for this property.
