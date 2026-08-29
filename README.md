# Toll

Landing page and waitlist for Toll, which counts how far you scroll and makes you
cover the same distance in real life before your apps open again.

## Stack

Static HTML, CSS and JavaScript. No build step, no dependencies, no runtime requests to
any third party. Deploys to Vercel with no configuration.

```
index.html            markup
styles.css            tokens, layout, components, embedded type
app.js                the scroll counter and the waitlist forms
og.png                1200x630 social card
apple-touch-icon.png  180x180 iOS home screen icon
```

Serve over HTTP to work on it locally. Opening `index.html` from the filesystem will not
resolve the root-relative asset paths.

```
python3 -m http.server 8000
```

## Waitlist

Submissions post to Formspree. The endpoint appears in three places and must be changed
together: the `action` on both forms in `index.html`, and `ENDPOINT` in `app.js`.

Both forms share one state. A successful submit on either replaces both with the
confirmation, so someone who signs up in the hero is not asked again at the bottom.

Without `fetch` or `AbortController` the handler stands aside and the browser posts the
form natively, so an address is never lost.

## The counter

`PX_PER_MILE` in `app.js` is a declared rate, not a physical measurement. One pixel of
screen is roughly four ten-thousandths of an inch, so an honest mile counter would read
zero for the life of the page. A scrolled mile is defined here as 1,200 px of scroll
travel, which puts a full read of this page at about one mile. Travel accumulates in
both directions, so scrolling back up adds to it.

## Before deploying

The `<head>` carries no canonical or social image URLs, because those have to be
absolute and the deploy URL was not known when this was written. Once it is, add these
four lines and `og.png` will start showing up in link previews:

```html
<link rel="canonical" href="https://YOURDOMAIN/">
<meta property="og:url" content="https://YOURDOMAIN/">
<meta property="og:image" content="https://YOURDOMAIN/og.png">
<meta name="twitter:image" content="https://YOURDOMAIN/og.png">
```

Change `twitter:card` from `summary` to `summary_large_image` at the same time.

## Design

Warm off-white paper, `#FAFAF8`. Ink is `#1A1A1A`, never true black. Secondary text is
`#6B6B6B`. One accent, a printed ink blue, used only on the live counter number and the
submit button.

One typeface. Archivo at 400 and 600, subset to Basic Latin plus the punctuation the
copy actually uses, and embedded so there is no second request and no flash of fallback
type. Tabular lining figures on the counter so the number does not change width as it
climbs.

The content column is 680 px and sits left of centre in a wider page. Hierarchy comes
from size, weight and vertical space. No cards, borders, icons, gradients or shadows.

The counter is the only thing on the page that moves.
