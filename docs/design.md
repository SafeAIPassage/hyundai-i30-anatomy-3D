# Car Anatomy 3D: design

**Status:** direction approved on 24 December 2026 for a prototype, see [prd.md](../prd.md). The prototype is built, with the Car, Engine and Gearbox pages in English and Polish. How to run it, and what was not tested, is in the [README](../README.md).

How to read the labels:

- **[You]** you asked for this
- **[Proposal]** my suggestion, change it freely
- **[Open]** we still need to decide or check

Proposals about how the pages work are built as described, unless the text says "not built".

---

## 1. The idea in short

A Hyundai i30 slowly comes apart as you scroll. **[You]**

- The **main page** takes the car apart into its biggest, most important parts. **[You]**
- **Tabs** go further into selected parts, such as the engine and gearbox. **[You]**
- **Hovering** over a part shows a small popup with a short description. **[You]**
- The look is high-end and elegant, and it needs no instructions to use. **[You]**
- The i30 is the first car, and others may follow. **[You]**

**Who it is for [You]:** curious people first, but good enough that mechanics find it interesting too.

What that means **[Proposal]**:

- Plain language comes first, and technical detail is one step further for those who want it.
- Parts come off in a believable order and sit where they do on the real car.
- Every technical fact is checked against a reliable source. If we can't confirm it, we leave it out.

## 2. The car

| | |
|---|---|
| Model | Hyundai i30 1.4, model year 2013, Euro 5 **[You]** |
| Engine | 1396 cm³, 74 kW (100 PS) **[You]**, four-cylinder petrol, 137 Nm |
| Gearbox | 6-speed manual, as listed for this version |
| Body | Five-door hatchback **[Open: confirm]** |
| Colour | White **[You]** |
| Rear suspension | Torsion beam or multi-link **[Open: check]** |

## 3. Site map

```
Car (main page)
 ├── Engine                    launch
 ├── Gearbox                   launch
 ├── Brakes                    later
 ├── Suspension and steering   later
 └── Door                      later
```

Tab choice and order are a **[Proposal]**. Only finished tabs are shown, with no "coming soon" pages.

## 4. Main page

### Layout [Proposal]

```
┌──────────────────────────────────────────────────────────┐
│ Car Anatomy                                     (EN  PL) │
│                                                          │
│                  [door]                                │ │
│                        ╲                               ┃ │
│        [bonnet]    ┌─────────────┐    [tailgate]       ┃ │
│                    │     i30     │                     │ │
│                    └─────────────┘                     │ │
│  Body panels                                           │ │
│  The outer skin of the car.                  progress ─┘ │
│                                                          │
│          ╭────────────────────────────────────╮          │
│          │ (● Car)     Engine      Gearbox    │          │
│          ╰────────────────────────────────────╯          │
└──────────────────────────────────────────────────────────┘
```

### Scroll sequence

| Step | What happens | Parts with a popup |
|---|---|---|
| 0. Whole car | The i30 turns slightly, with a title and a scroll hint | None |
| 1. Body | Doors, bonnet, tailgate and bumpers drift outwards | Body shell, doors, bonnet, tailgate, bumpers, headlights |
| 2. Interior | Seats and dashboard lift out | Seats, dashboard, steering wheel |
| 3. Engine | Rises out of the front | Engine, radiator, cooling fan, battery |
| 4. Gearbox | Slides away from the engine | Gearbox, clutch, driveshafts, their joints |
| 5. Suspension | Stays below while the car rises | Struts, springs, control arms, steering rack |
| 6. Exhaust | Drops below the car | Catalytic converter, exhaust |
| 7. Wheels and brakes | Slide outwards | Wheels, discs, pads, calipers, hubs |
| 8. Finale | Every part floats around the bare shell | All of the above |

The finale offers two choices: open a tab, or reassemble the car. The two cards come first, Reassemble stands below them.

The exhaust route is general. The type of rear suspension is not shown.

## 5. Detail tabs

Every tab works like the main page: the part starts whole, then comes apart on scroll.

| Tab | Comes apart into |
|---|---|
| **Engine** | Cover, front cover, water pump, timing chain, spark plugs, camshafts, cylinder head, head gasket, valves, springs and tappets, oil pump, sump, pistons, connecting rods, piston rings, piston pin, bearing shells, flywheel, crankshaft, block |
| **Gearbox** | Clutch, release bearing, casing, differential, selector forks, reverse gear, input and output shafts, gear pairs, synchronisers, shaft bearings |
| **Brakes** (not built) | Wheel, caliper, piston, pads, disc, hub, bearing |
| **Suspension and steering** (not built) | Strut, spring, shock absorber, lower arm, steering rack, driveshaft |
| **Door** (not built) | Outer panel, window, window motor, lock, handle, speaker, inner trim |

The engine comes apart in ten steps: whole engine, timing chain, camshafts, cylinder head, valves and springs, sump, pistons and rods, inside a piston, crankshaft and block, finale. The ladder frame between block and sump belongs to the block. Its shapes are simplified, and only bore and stroke are published sizes.

The gearbox comes apart in eight steps: whole gearbox, clutch, casing, differential, choosing a gear, two shafts, gears, finale. Its sizes and tooth counts are our own, no gear is engaged, and the linkage to the gear lever is left out.

These lists are typical for this kind of car and must be checked against the i30. **[Open]**

**Finishing touch [Proposal], not built:** once apart, the engine and gearbox show how they work, with moving pistons and turning gears.

### Tab design

**Tabs must be much bigger, clearly visible and easy to click, while staying elegant. [You]**

For comparison, the tabs on Apple's Watch Ultra 4 page have 12px text and links 22px tall. Its "Take a closer look" buttons are 56px tall with 17px text, which is the better model for us.

| Option | For | Against |
|---|---|---|
| **A. Floating dock at the bottom: chosen [You]** | Always in view, close to the thumb on phones, leaves the top free for big headlines | Covers a strip of the scene |
| **B. Large bar at the top** | Most familiar | Takes a full-width strip, looks more like an ordinary website |
| **C. Pills down the side** | Room for long names | Pushes the car off centre, poor fit on phones |

Details for option A **[Proposal]**:

- Each tab is at least 56px tall, with 17px text and an icon. The whole tab is clickable.
- The active tab is a solid off-white pill, the others are light text on dark grey.
- The dock stays visible while scrolling and never shrinks to icons only.
- On phones, icons sit above the names. Once there are six tabs, the row scrolls sideways.
- The finale also shows the tabs as large picture cards, as a second and even bigger way in.

## 6. How it behaves

- **Scroll** controls the teardown directly. Stopping pauses it, scrolling up reassembles. **[Proposal]**
- **Pace:** each step separates, holds still for exploring, then moves on. **[Proposal]**
- **Focus:** the current parts keep full colour while the rest fade back. **[Proposal]**
- **Clicking** a part pins its popup open, so its buttons can be reached. "Look inside" then flies the camera to the part and opens its tab. **[Proposal]**
- **Free rotation** by dragging is left out at launch, because it competes with scrolling. **[Proposal]**
- **Reduced motion:** visitors who ask for less motion get still steps. **[Proposal]**
- **Language:** Polish or English, switched at the top right at any moment without losing your place. The first visit is in Polish, and the choice is remembered. **[You]**
- **Keyboard:** every part can be reached without a mouse. **[Proposal]**

### Popup [Proposal]

```
  ┌───────────────────────────────┐
  │ Engine                        │
  │ Turns petrol into motion.     │
  │ 1.4 litres · 100 PS           │
  │                               │
  │ + Technical     Look inside → │
  └───────────────────────────────┘
```

- **For everyone:** a name, one sentence and one fact.
- **For mechanics:** "Technical" opens a few more lines, such as the engine code, material, how the part connects to its neighbours, or typical signs of wear.
- "Look inside" appears only when the part has a tab.

### Phones [Approved]

There is no hover on a touchscreen, so visitors tap a part to open its popup. Phones load a lighter model.

## 7. Look and feel

**Reference: [Apple Watch Ultra 4](https://www.apple.com/apple-watch-ultra-4/). [You]** What we take from it **[Proposal]**: a near-black stage, one large object, short bold headlines, plenty of empty space and a single accent colour. We take the approach, not Apple's fonts, images or text.

**A dark studio with the white i30 in the foreground. [You]** The car is the brightest thing on the screen, so the eye goes straight to it.

How to make that work **[Proposal]**:

- Near-black charcoal background with a soft pool of light under the car, not pure black
- Large soft lights that draw the lines of the white body. It has real pressed lines: a sharp shoulder line through the door handles, a lower crease along the doors, two bonnet creases, wheel arch lips and a crease across the tailgate. **[You]** One neutral white everywhere, with even dark gaps between the panels.
- **Inner parts need care:** engine, gearbox and tyres are dark by nature and could vanish into the background. They get edge lighting and slightly lighter metal tones.
- One accent colour, used only for the active part and the progress line **[Approved: warm amber]**. A highlighted part keeps its own colour and gains an amber edge glow, weaker on white and glass. **[You]** Parts that look tiny are tinted more, so they are still found on a phone.
- Off-white text in Inter throughout, large and bold for headlines. This suits the Apple reference better than the serif titles suggested earlier.
- Slow, smooth movement with no bouncing, neon or sound

## 8. The 3D model

This is the biggest risk. I found no ready-made i30 of this generation that comes apart.

| Route | For | Against |
|---|---|---|
| **A. Combine models [Proposal]** | Looks like a real i30 at a reasonable cost | Blender work, and every licence needs checking |
| **B. Simple shapes** | No licences, small files | Stylised, not a real i30 |
| **C. Commission one** | Most accurate | Most expensive and slowest |

For now the car follows route B: smooth panels cut out of our own curved surfaces, in the published size of the five-door i30. No logo and no copied details.

Whichever route we take:

- Every moving part must be a separate, named object.
- Parts that aren't genuine i30 parts are described as representative.
- Mechanics will notice a wrong engine. If we buy a generic four-cylinder, its visible features should be adapted to match the i30's G4FA as closely as we can. **[Proposal]**
- The licence must allow use on a public website.

## 9. Technical direction

- Angular 21, already set up
- Three.js for the 3D scene
- GSAP ScrollTrigger to connect scrolling to the movement
- Shapes written in code, with each tab loading its own only when opened. Compressed glTF models are an option for a later version **[Proposal]**
- Part names, texts and movements kept as data, so another car can be added later
- Hash links, such as `/#/engine`, as in Visit Niedzica, so subpages work on GitHub Pages
- Published at https://safeaipassage.github.io/hyundai-i30-anatomy-3D/ (GitHub Pages) by a GitHub Actions workflow on every push to `main`, see the [README](../README.md#publishing)

## 10. Launch scope [Proposal]

1. **Prototype (built):** Car, Engine and Gearbox with simplified shapes, to test the scroll and popups
2. **Launch:** the same three pages, after your judgement of the prototype
3. **Later:** Brakes, then Suspension and steering, then Door
4. **Someday:** a second car

Not planned: a configurator, a shop, user accounts or repair instructions.

## 11. Where we need to align

| # | Question | My suggestion | Your decision |
|---|---|---|---|
| 1 | Bright or dark studio? | Bright | **Dark, with a white car in the foreground** |
| 2 | Which 3D model route? | A, combine models | **Approved** |
| 3 | Are these the right tabs? | Yes, launching with three | **Approved: Car, Engine, Gearbox** |
| 4 | Realistic or stylised car? | Realistic | **Approved** (the prototype uses simplified shapes) |
| 5 | Phones: full or lighter version? | Lighter | **Approved: tap instead of hover, lighter model** |
| 6 | Language? | English, Polish later | **Polish by default, English with a switch** |
| 7 | Who is it for? | Curious people, not mechanics | **Curious people, and interesting for mechanics too** |
| 8 | Portfolio or commercial? | Not assumed, it affects licences | Open, settle before buying any model |
| 9 | Accent colour? | Warm amber, like a workshop lamp; an edge glow on the active part, not paint | **Approved** |
| 10 | Tab style? | A, floating dock | **Floating dock, much bigger than Apple's tabs** |
