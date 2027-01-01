# Parcel Pals

[Live demo](https://m1rariel.github.io/parcel-pals/)

A fictional same-day courier in a hand-built miniature neighborhood. Follow the yellow van from Market Street Post to a doorstep, price a delivery and print a sample label.

![Parcel Pals landing page with its miniature 3D city](docs/preview.jpg)

## Explore

- Drag horizontally or use **Give it a spin!** to turn the town. Scroll or use the route links to follow pickup, transit and drop-off.
- Choose **Get an estimate** to switch districts, box sizes and service speed. A large Rush parcel to Harbor End costs $22 in this model.
- Choose **Create label** and use the fictional example or enter your own sample details. Preview, edit, print or save as PDF. The barcode is decorative.
- This demo has no booking, payment, analytics or address API. Form state lives in the tab and is discarded on reload. All rates and travel times are illustrative.

## Local development

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

`npm run build` runs the strict Vue TypeScript check and produces a static site in `dist/`. Run `npm run preview` to serve it locally. Vite uses a relative base so the same output works in a subdirectory on GitHub Pages.

## Implementation

- Vue 3 manages navigation, native dialog focus, the quote and the print view in `src/App.vue`.
- `src/model.ts` builds the city, trees, characters, vehicle, signs and parcel with Three.js primitives and procedural canvas textures. Static colored geometry is merged separately from moving pieces.
- `src/scene.ts` interpolates an orthographic camera and vehicle between section positions. Frames are requested on input and stop once the view settles. Reduced motion skips camera interpolation and pointer parallax.
- Without WebGL 2 the scene uses a local still. Navigation, quotes, label generation and printing work independently of the renderer.

## Artwork and fonts

The city, van, parcel mascot, logo, favicon and line drawings were made for this project. `public/city.webp` is a transparent render of the same scene. The README preview is a Chromium screenshot. No external 3D models or photo assets are used.

Local Latin WOFF2 files from Fontsource, distributed under the SIL Open Font License 1.1:

- [Fredoka](https://fontsource.org/fonts/fredoka) · [license](public/fonts/fredoka-OFL.txt)
- [DM Sans](https://fontsource.org/fonts/dm-sans) · [license](public/fonts/dmsans-OFL.txt)
- [Caveat](https://fontsource.org/fonts/caveat) · [license](public/fonts/caveat-OFL.txt)
