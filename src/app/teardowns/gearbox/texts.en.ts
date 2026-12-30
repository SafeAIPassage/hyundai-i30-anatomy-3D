import type { TextsFor } from '../../teardown/model/teardown';
import type { layout } from './layout';

/**
 * Hyundai's own brochure with the data tables of the five-door 1.4, in a copy that Hyundai does not host.
 * Read 26 Dec 2026.
 */
const BROCHURE = {
  title: 'Hyundai UK brochure, i30 (2012 to 2013)',
  where: 'https://autocatalogarchive.com/wp-content/uploads/2016/10/Hyundai-i30-2013-UK.pdf',
} as const;
/** Secondary source, but its page is about the five-door 1.4 itself. Used where the brochure says nothing. Read 26 Dec 2026. */
const AUTO_DATA = {
  title: 'Auto-Data.net, i30 1.4 (100 PS)',
  where: 'https://www.auto-data.net/en/hyundai-i30-ii-1.4-100hp-18534',
} as const;
/** General workings only, never claims about the i30. Read 26 Dec 2026. */
const GEARBOXES = {
  title: 'How a Car Works, Manual gearboxes',
  where: 'https://www.howacarworks.com/basics/how-manual-gearboxes-work',
} as const;
const CLUTCH = {
  title: 'How a Car Works, Clutch',
  where: 'https://www.howacarworks.com/basics/how-a-car-clutch-works',
} as const;
const TREMEC = {
  title: 'TREMEC, Synchronizers',
  where: 'https://tremec-blog.com/manual-transmission-synchronizers-101/',
} as const;
const EVO = {
  title: 'evo, Differentials',
  where:
    'https://www.evo.co.uk/car-technology/207593/differentials-explained-how-does-a-cars-diff-work',
} as const;
const MANUAL_GEARBOX = {
  title: 'Wikipedia, Manual transmission',
  where: 'https://en.wikipedia.org/wiki/Manual_transmission',
} as const;
const GEAR = {
  title: 'Wikipedia, Gear',
  where: 'https://en.wikipedia.org/wiki/Gear',
} as const;
const BEVEL_GEAR = {
  title: 'Wikipedia, Bevel gear',
  where: 'https://en.wikipedia.org/wiki/Bevel_gear',
} as const;

export const textsEn = {
  sceneLabel: 'A simplified six-speed manual gearbox in a dark studio',
  steps: {
    'whole-gearbox': {
      title: 'Inside the gearbox',
      sentence:
        'Scroll to take a six-speed manual gearbox apart. Its shapes are simplified and do not copy the i30 part for part.',
    },
    clutch: {
      title: 'Clutch',
      sentence: 'The link between engine and gearbox slides off first.',
    },
    casing: {
      title: 'Casing',
      sentence: 'The shell opens in two halves. The gears wait in the dark for their turn.',
    },
    differential: {
      title: 'Differential',
      sentence: 'The last stop before the front wheels moves out from behind the shafts.',
    },
    selectors: {
      title: 'Choosing a gear',
      sentence: 'Three forks follow the gear lever. A small extra gear makes the car go backwards.',
    },
    shafts: {
      title: 'Two shafts',
      sentence: 'One brings power in from the engine, the other passes it on to the wheels.',
    },
    gears: {
      title: 'Gears',
      sentence:
        'Six pairs, one for each forward gear, with synchronisers between them and bearings at the ends.',
    },
    finale: {
      title: 'Six ways to use one engine',
      sentence:
        'A simplified gearbox: the linkage to the gear lever and many small parts are left out.',
    },
  },
  parts: {
    clutch: {
      name: 'Clutch',
      sentence: 'It connects the engine to the gearbox, and separates them while you change gear.',
      fact: 'Your left foot works it through the clutch pedal.',
      technical: [
        {
          text: 'A spring-loaded pressure plate clamps the friction disc against the engine’s flywheel. The pedal releases that grip and stops the flow of power.',
          source: CLUTCH,
        },
      ],
    },
    'release-bearing': {
      name: 'Release bearing',
      sentence: 'It passes the push of the clutch pedal to the turning clutch.',
      fact: 'You use it every time you press the clutch pedal.',
    },
    casing: {
      name: 'Casing',
      sentence: 'It holds the shafts in line and keeps the oil in.',
      fact: 'The wide, round end bolts to the engine and covers the clutch.',
    },
    differential: {
      name: 'Differential',
      sentence: 'It shares the power between the two front wheels.',
      fact: 'In a bend, it lets the outer wheel turn faster than the inner one.',
      technical: [
        { text: 'Front-wheel drive.', source: AUTO_DATA },
        {
          text: 'Needed because the outer wheels travel farther than the inner ones in a bend.',
          source: EVO,
        },
        {
          text: 'Bevel gears inside let the two wheels turn at different speeds.',
          source: BEVEL_GEAR,
        },
      ],
    },
    'selector-forks': {
      name: 'Selector forks',
      sentence: 'They slide the synchronisers sideways to pick a gear.',
      fact: 'Each fork here serves two neighbouring gears.',
      factSource: MANUAL_GEARBOX,
    },
    'reverse-gear': {
      name: 'Reverse gear',
      sentence: 'An extra gear between the shafts turns the wheels the other way.',
      fact: 'Straight teeth like these can whine when you reverse.',
      factSource: MANUAL_GEARBOX,
      technical: [{ text: 'Reverse often has no synchroniser.', source: GEARBOXES }],
    },
    shafts: {
      name: 'Input and output shafts',
      sentence: 'Power comes in on one shaft and leaves on the other.',
      fact: 'The small gear at the end of the output shaft drives the differential.',
    },
    gears: {
      name: 'Gear pairs',
      sentence: 'Low gears give strength to pull away, high gears let the engine turn more slowly.',
      fact: 'The lower the gear, the more often the engine turns for each turn of the wheels.',
      technical: [
        { text: '6-speed manual, offered with this engine.', source: BROCHURE },
        {
          text: 'The forward gears stay in mesh all the time. Changing gear locks one of them to its shaft.',
          source: GEARBOXES,
        },
        {
          text: 'Slanted teeth meet gradually and run more quietly than straight ones.',
          source: GEAR,
        },
      ],
    },
    synchronisers: {
      name: 'Synchronisers',
      sentence: 'They match the speeds of shaft and gear, so that a gear goes in smoothly.',
      fact: 'Without them, changing gear would often grind.',
      technical: [
        {
          text: 'Cone-shaped rings use friction to even out the speeds before the gear locks.',
          source: TREMEC,
        },
      ],
    },
    bearings: {
      name: 'Shaft bearings',
      sentence: 'They let the shafts turn easily and hold them in place.',
      fact: 'In a ball bearing, balls roll between two rings, so there is little friction.',
    },
  },
} as const satisfies TextsFor<typeof layout>;
