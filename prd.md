# Car Anatomy 3D: prototype plan

Status: **approved on 24 December 2026, start signal given.** **All tasks are built.** What was not tested is listed under T10.

Vision and reasoning: [docs/design.md](docs/design.md).
If this file and the design document disagree, this file wins.

## Goal

Find out whether the idea feels right before any money is spent on a 3D model. A white car made of simplified shapes comes apart on scroll, its parts explain themselves on hover, and a large floating dock opens the Engine and Gearbox tabs.

The prototype tests **movement, pace, popups and navigation**. The car has the size and general shape of the i30, but it is not an exact copy.

## Agreed decisions

- Car: Hyundai i30 1.4 petrol, 2013, in white, in the foreground of a dark studio.
- Audience: curious people first, and interesting for mechanics too.
- Tabs: Car, Engine, Gearbox. No other tabs and no "coming soon" pages.
- Tab style: a floating dock at the bottom, much bigger than Apple's tabs.
- Visual reference: Apple Watch Ultra 4 page. Borrow the approach only, never Apple's fonts, images, texts or code.
- Accent colour: warm amber, as an edge glow on the highlighted part.
- Languages: Polish and English, with a switch at the top right. The first visit is always in Polish, and the choice is remembered on the device.
- Phones: tap instead of hover, with a lighter scene.

## Out of scope

- Buying, downloading or commissioning 3D models. All shapes are built in code.
- Hyundai logos or badges.
- Brakes, Suspension and steering, and Door tabs.
- Moving pistons and turning gears.
- Dragging to rotate the car.
- Analytics and contact forms.

## How the work runs

`CLAUDE.md` applies: work through subagents, and return one-line summaries only.

- If the planner, code-developer, code-reviewer and unit-tester agents are not defined on this machine, use general-purpose agents and give each its role in the prompt.
- The unit-tester does **not** write unit or e2e tests. It runs the build, opens the pages in a browser and checks the task's "Done when" list.
- Do tasks in order, one at a time. Commit locally after each approved task. Push only when the user asks: a push to `main` publishes the site on GitHub Pages.
- If a task still fails after two review rounds, stop and tell the user.
- New libraries: only `three`, its type definitions and `gsap`. Ask before adding any other.

## Design rules

| Token | Starting value | Use |
|---|---|---|
| stage | `#0b0b0d` | Page background |
| surface | `#2c2c2e` | Dock and popups |
| text | `#f5f5f7` | Main text, active tab background |
| text-muted | `#b3b3b8` | Supporting text |
| accent | `#ef9f27` | Active part and progress line only |
| car-white | `#e3e5e8` | Body panels |

- Inter for all text. Headlines are short, large and bold.
- Plenty of empty space. Slow, smooth movement with no bouncing, neon or sound.
- Dark inner parts always stay readable against the background, using edge light and lighter metal tones.
- Text contrast meets WCAG AA. Everything clickable is at least 44px in both directions.

## Tasks

### T01. Foundation
- Add the design rules above as shared CSS variables, plus the basic page styles.
- Create the Car, Engine and Gearbox pages. Use hash links, such as `/#/engine`, so they work on GitHub Pages.
- Each page opens at the top, and unknown addresses lead to Car.
- Remove the Source Serif 4 font, which the approved look no longer uses.
- **Done when:** all three addresses open directly and after a refresh, and the build passes without warnings.

### T02. Floating dock
- Three tabs with an icon and a name, centred at the bottom and visible at all times.
- Tabs are at least 56px tall with 17px text, and the whole tab is clickable. The active tab is a solid off-white pill.
- On phones, icons sit above the names, and the dock respects the iPhone's bottom edge.
- **Done when:** the dock works by mouse, touch and keyboard, the current tab is announced to screen readers, and nothing is cut off at 360px width.

### T03. Studio scene
- One shared 3D scene component: dark stage, soft pool of light, large soft lights and edge light.
- Load the 3D code separately, so the first page load stays within the existing size limits.
- Draw only when something changes. Release graphics memory when leaving a page.
- Show a calm still message if the device cannot display 3D.
- **Done when:** a white test shape and a dark metal one are both clearly readable, and ten visits in and out cause no graphics errors.

### T04. Parts as data
- Describe each teardown as typed data: part name, texts, shape, start position, end position, step, and the tab it opens, if any.
- Keep texts separate from layout, so every text can exist in more than one language.
- Nothing in the scene, scroll or popup code may be specific to the i30.
- **Done when:** adding or moving a part only requires changing data.

### T05. The car
- Build a five-door hatchback from simple shapes, recognisable as a compact white car from the front, side and three-quarter view.
- 28 parts: body shell, doors, bonnet, tailgate, bumpers, headlights, seats, dashboard, steering wheel, engine, radiator, cooling fan, battery, gearbox, clutch, driveshafts, driveshaft joints, struts, springs, lower arms, steering rack, catalytic converter, exhaust, wheels, discs, pads, calipers and hubs. Matching left and right parts count as one.
- Inner parts sit in believable places: engine sideways at the front, gearbox at its end, driveshafts to the front wheels.
- Do not show a specific type of rear suspension, because the i30's is unconfirmed.
- **Done when:** the whole car looks solid, with no inner part showing through the body.

### T06. Scroll teardown
- Follow the nine steps in section 4 of the design document: whole car, body, interior, engine, gearbox, suspension, exhaust, wheels and brakes, finale.
- Each step separates, holds still for exploring, then moves on. Scrolling up reassembles the car.
- The current parts keep full colour while the rest fade back. A short title and one sentence describe each step.
- A thin amber progress line shows how far the teardown has gone. It must not look like a tab.
- The finale offers "Reassemble" and two large picture cards for Engine and Gearbox.
- Visitors who prefer reduced motion get still steps instead of continuous movement.
- **Done when:** scrolling fast, slowly and backwards always gives the same position for the same scroll point, and parts never cross through each other noticeably.

### T07. Popups
- Hovering gives a part an amber edge glow and shows its name, one sentence and one fact. The part keeps its own colour. Clicking or tapping pins the popup open.
- "Technical" opens a few more lines for mechanics. "Look inside" appears only on the engine and gearbox.
- Close with the close button, Escape or a click elsewhere. Scrolling on also closes it.
- Popups never leave the screen or cover the dock.
- Parts can be reached by keyboard through a matching list of buttons.
- Technical facts need a reliable source, recorded next to the text. Confirmed so far: 1396 cm³, 74 kW (100 PS), 137 Nm, engine code G4FA, 6-speed manual. Leave out anything unconfirmed.
- **Done when:** every part's popup opens by mouse, touch and keyboard, and every technical fact has a source.

### T08. Engine and Gearbox tabs
- Reuse the same scene, scroll and popups, with new data only.
- Engine, 20 parts: cover, front cover, water pump, timing chain, spark plugs, camshafts, cylinder head, head gasket, valves, springs and tappets, oil pump, sump, pistons, connecting rods, piston rings, piston pin, bearing shells, flywheel, crankshaft, block.
- Engine, 10 steps: whole engine, timing chain, camshafts, cylinder head, valves and springs, sump, pistons and rods, inside a piston, crankshaft and block, finale.
- Mechanics should find the engine plausible: chain on its sprockets, oil pump in the front cover, separate bearing caps, variable timing on the inlet camshaft only.
- Gearbox, 10 parts: clutch, release bearing, casing, differential, selector forks, reverse gear, input and output shafts, gear pairs, synchronisers, shaft bearings.
- Gearbox, 8 steps: whole gearbox, clutch, casing, differential, choosing a gear, two shafts, gears, finale.
- Mechanics should find the gearbox plausible: slanted teeth of opposite hand in each pair, dog teeth facing their synchroniser, forks in the sleeve grooves, straight teeth for reverse, bevel gears in the differential. No ratios, tooth counts or number of output shafts in any text.
- State clearly that the shapes are simplified.
- "Look inside" moves the camera towards the part, then opens its tab. Browser Back returns to the same scroll position.
- **Done when:** both tabs come apart and reassemble like the main page, without changes to the shared code.

### T09. Phones and performance
- Use a lighter scene on phones: fewer details, simpler shadows and limited resolution.
- Make sure the page scrolls freely, and that tapping a part never blocks scrolling.
- **Done when:** movement looks smooth on a normal laptop and at phone size, no console errors appear, and the measured results are reported honestly, including that simulated phones are not real ones.

### T11. English and Polish
- A switch at the top right, `PL` and `EN`, always in view and at least 44px in both directions.
- Switching changes only the words: same scroll position, same step, same open popup, same 3D picture, no reload.
- Page title, description, screen reader texts, messages and number formats follow the language. The name "Car Anatomy" stays.
- The choice is remembered. If the browser blocks storage, it lasts until the page is closed.
- **Done when:** every visible and announced text exists in both languages, the switch works by mouse, touch and keyboard on all three pages, nothing is cut off at 360px width, and a missing Polish text breaks the build.

### T10. Final check
- Go through every "Done when" list again on all three pages and in both languages, at phone, tablet and desktop size.
- Update the README and the design document with what changed.
- Not tested: real phones and tablets, smoothness on weaker devices, browsers other than Chrome, real screen readers.
- **Done when:** the production build passes and the user has a short list of what to try.

## For the user to judge afterwards

1. Does the pace feel right, or is it too slow or too fast?
2. Do you notice the popups without being told about them?
3. Are the dock tabs big enough, and still elegant?
4. Is anything important missing from the teardown?

## Before the real version

- Portfolio or commercial use, because it decides which 3D model licences are allowed
- The 3D models themselves: i30 body, engine and gearbox
- The i30's rear suspension type and body version
- Part lists checked against the real i30
