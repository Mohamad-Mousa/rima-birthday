# Our Story - a scroll-driven 3D birthday site (React + Vite + three.js)

A tap-the-door intro, a 3D journey with six chapters, floating photo polaroids, and a
birthday party with a cake, fireworks, a music-box "Happy Birthday" and a wish.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs the finished site to /dist
npm run preview    # test the built site locally
```

Needs Node 18 or newer.

## Make it yours

Everything personal is in `src/config.js`: names, the day you got together (drives the
counter), her age, the six chapters (title, text, hidden message, 3D shape), the photo
captions and the birthday message.

Photos live in `src/assets/photos/`. Replace a file with another JPG of the same name
(square-ish, around 800 px, under 150 KB works best) or add imports in `config.js`.

## Deploy

The build is a plain static site (`base: './'`), so it works on any host.

- **Netlify (easiest, no account tools needed):** run `npm run build`, then drag the
  `dist` folder onto https://app.netlify.com/drop. Or connect the repo; `netlify.toml`
  already sets the build command and publish folder.
- **Vercel:** import the repo. It detects Vite automatically (build `npm run build`, output `dist`).
- **Cloudflare Pages:** build command `npm run build`, output directory `dist`.
- **GitHub Pages:** push the repo, build, and publish the contents of `dist`
  (for example with the `gh-pages` branch or the Pages "GitHub Actions" Vite template).

## Notes

- The birthday song is generated in the browser (no audio file). Browsers only allow
  sound after a tap, so the tap on the door unlocks it. On iPhones the ring/silent
  switch also silences web audio.
- Fonts (Playfair Display, DM Sans) load from Google Fonts. Without internet the page
  falls back to Georgia / system fonts.
- three.js is pinned to 0.128.0 so the lighting looks exactly like the prototype.
- If a device has no WebGL, the page shows a simple readable version instead.

## Project layout

```
src/
  config.js            all your content
  App.jsx              page + popups + door timing
  components/          Door, Hero, Cards, Finale, Popups
  scene/createScene.js the 3D world (camera path, objects, party, fireworks)
  scene/song.js        the synthesised birthday song
  styles.css
```
