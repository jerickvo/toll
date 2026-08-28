# Furlong

Landing page and waitlist for Furlong, a screen-time blocker that counts the distance
you scroll and charges it back in distance you move.

The repo and the Vercel project are still named `toll`, an earlier working name. Only
the product name changed; renaming the repo and the deploy URL is a separate job.

## Stack

Static HTML, CSS and JavaScript. No build step, no dependencies, no runtime requests to
any third party. Deploys to Vercel with no configuration.

```
index.html            markup
styles.css            tokens, layout, components, embedded type
app.js                the ledger, the accordion, the waitlist forms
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

Without `fetch` or `AbortController` the handler stands aside and the browser posts the
form natively, so an address is never lost.

## Before deploying

Replace `yourdomain.com` in the four tags in the `<head>` of `index.html` (`canonical`,
`og:url`, `og:image`, `twitter:image`). Social previews stay broken until this is done.

## The idea

The page is a receipt. Line items post as you scroll, the figure climbs, and the total
at the bottom is what this visit cost you. Signing up zeroes it.

`PX_PER_FURLONG` in `app.js` is a declared rate, printed in the footer, not a physical
measurement. A furlong is 220 yards; 1,200 px of scrolling is billed as one. A full read
of the page comes to roughly 2.2 fur.

## Design

Thermal receipt stock, which is a cool grey-green rather than warm cream. Ink is a soft
charcoal, never true black, because thermal print never is. One accent, a desaturated
plum, used only on the total and the strike rule.

One typeface. Archivo at 400 and 600, with tabular figures everywhere so columns align
without needing a monospace. Both weights subset to Basic Latin and embedded.

The only motion is a line item printing, a rule drawing under the one large statement,
and the total counting down when you settle. Nothing fades in.
