# Car Anatomy 3D

A website that takes a white Hyundai i30 1.4 (2013) apart as you scroll. Point at a part, or tap it on a phone, and a popup says what it does.

It is a prototype. All shapes are built in code and simplified, with no Hyundai logos and no downloaded 3D models. The vision is in [docs/design.md](docs/design.md), the tasks and rules are in [prd.md](prd.md).

## Pages

| Page    | Address      | Steps | Parts |
| ------- | ------------ | ----- | ----- |
| Car     | `/#/`        | 9     | 28    |
| Engine  | `/#/engine`  | 10    | 20    |
| Gearbox | `/#/gearbox` | 8     | 10    |

The first step shows everything assembled, the last one every part at once. Unknown addresses lead to Car.

The site is in Polish and English, with a switch at the top right. The first visit is in Polish, and the choice is remembered on the device.

## Run and build

| Command         | What it does                                                                              |
| --------------- | ----------------------------------------------------------------------------------------- |
| `npm install`   | Install dependencies                                                                      |
| `npm start`     | Dev server on http://localhost:4200, open to the local network                            |
| `npm run build` | Production build into `dist/car-anatomy-3d/browser`                                       |
| `npm run watch` | Development build that rebuilds on change                                                 |
| `npm test`      | Unit tests with Vitest. None are written yet, so it stops with the error "No tests found" |

The build is a set of static files.

Built with Angular 21, three.js for the 3D scene and GSAP for the scrolling.

## Publishing

The site is published on GitHub Pages at https://safeaipassage.github.io/hyundai-i30-anatomy-3D/. Every push to `main` runs [.github/workflows/pages.yml](.github/workflows/pages.yml), which builds the site and publishes it. It can also be started by hand in the Actions tab. No secrets are needed.

Once per repository, set **Settings → Pages → Source** to **GitHub Actions**.

The site lives under the name of the repository, `/hyundai-i30-anatomy-3D/`. Capitals matter. If the repository is renamed, change the path in the workflow too. To make the same build on your own computer:

```bash
npx ng build --base-href /hyundai-i30-anatomy-3D/
```

In Git Bash on Windows, put `MSYS_NO_PATHCONV=1` in front, or the path is rewritten. Keep addresses of fonts, pictures and icons relative, without a leading `/`, or they break under that path.

## Where things are

| Folder                       | What is in it                                                                |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `src/app/teardowns/<page>/`  | Everything about one page: `layout.ts` (parts, steps, camera), shapes, texts |
| `src/app/teardown/`          | The shared scene, scrolling and popups. Knows nothing about the i30          |
| `src/app/dock/`, `language/` | The three tabs, and the language switch                                      |
| `public/cards/`              | The two pictures in the Car finale                                           |

- The Car page reuses engine and gearbox shapes, so a change there shows on both pages. The card pictures are renders and must then be made again.
- The curved body of the car is described in `body.ts` and cut into panels in `panels.ts`.

## Texts

Each text file has an English version (`*.en.ts`) and a Polish one (`*.pl.ts`) beside it. The English one sets the shape: a line missing in Polish breaks the build. Non-breaking spaces in Polish are added by `src/app/language/polish-spacing.ts`. Technical facts carry their source.

## Not tested

- Real phones and tablets: phone sizes were only simulated in desktop Chrome.
- Smoothness (frames per second) on weaker computers and phones.
- Firefox, Safari and Edge.
- Real screen readers.
- The Polish texts have not been proofread by the owner.
