# Toll

Landing page and waitlist for Toll, a screen-time blocker that turns the distance you
scroll into a debt you clear by covering that distance for real.

## Stack

Static HTML, CSS and JavaScript. No build step, no dependencies, no runtime requests to
any third party. Deploys to Vercel with no configuration.

```
index.html            markup
styles.css            design tokens, layout, components, embedded display face
app.js                scroll instrument, demo, waitlist forms
og.png                1200x630 social card
apple-touch-icon.png  180x180 iOS home screen icon
```

Serve the folder over HTTP to work on it locally. Opening `index.html` from the
filesystem will not resolve the root-relative asset paths.

```
python3 -m http.server 8000
```

## Waitlist

Submissions post to Formspree. The endpoint appears in three places and must be changed
together: the `action` on both forms in `index.html`, and `ENDPOINT` in `app.js`.

Without `fetch` or `AbortController` the handler stands aside and the browser posts the
form natively, so an address is never lost.

## Before deploying

Replace `yourdomain.com` in the four tags marked in the `<head>` of `index.html`
(`canonical`, `og:url`, `og:image`, `twitter:image`). Social previews stay broken until
this is done. A contact address in the footer is commented out and optional.

## Design system

All values come from custom properties in `:root`. Type runs on one eight-step scale,
spacing on one eight-step scale, and there are three easing curves and three durations.
Colour is near-monochrome: one rust, meaning a balance you owe, and one green, meaning
settled. Neither is used for anything else.

## Motion

One `requestAnimationFrame` loop reads scroll position once per frame and writes to
custom properties. Reveals run on `IntersectionObserver` and CSS transitions. Under
`prefers-reduced-motion` the barrier section becomes static, the scroll instrument stops
translating, and every reveal is already in place.

## Typography

Newsreader (SIL Open Font License 1.1), subset to Basic Latin with weight and optical
size pinned, embedded in `styles.css`. Embedding costs about 11 KB and buys identical
rendering everywhere with no flash of unstyled text and no font CDN.
