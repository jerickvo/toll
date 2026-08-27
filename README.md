# Toll

Landing page and waitlist for Toll, a screen-time blocker that turns the distance you
scroll into a debt you clear by covering that distance for real.

## Stack

Static HTML, CSS and JavaScript. No build step, no dependencies, no runtime requests to
any third party. Deploys to Vercel with no configuration.

```
index.html            markup
styles.css            tokens, layout, components, embedded display faces
app.js                scroll instrument, odometer, demo rig, waitlist forms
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
this is done.

## Identity

The mark is a barrier arm resting above a post. It reads as a T at favicon size, carries
an open state (arm rotated up) used on hover, on the accordion, and on waitlist success,
and appears at page scale as the bar that seals the lock section. One geometry, four jobs.

Display type is Archivo at weight 800, width 115, set in caps with tight tracking. A
lighter cut carries labels and numerals. Both are subset to Basic Latin, pinned to a
single instance, and embedded in `styles.css`.

Colour is paper, ink, and one signal. The signal means a balance you owe and nothing
else. It ships in two tints because no single value clears 4.5:1 on both grounds.

## Motion

One `requestAnimationFrame` loop reads scroll position once per frame and drives the
odometer, the nav inversion, the loop track, and the gate. Everything else is CSS
transitions triggered by `IntersectionObserver`.

Under `prefers-reduced-motion` the gate section becomes static, line wipes and reveals
resolve immediately, the odometer snaps instead of rolling, and the demo shows its locked
state without animating into it.
