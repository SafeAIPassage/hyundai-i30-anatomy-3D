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
const HOW_COOLING = {
  title: 'How a Car Works, Cooling system',
  where: 'https://www.howacarworks.com/basics/how-an-engine-cooling-system-works',
} as const;
const CV_JOINT = {
  title: 'Wikipedia, Constant-velocity joint',
  where: 'https://en.wikipedia.org/wiki/Constant-velocity_joint',
} as const;
const STRUT = {
  title: 'Wikipedia, MacPherson strut',
  where: 'https://en.wikipedia.org/wiki/MacPherson_strut',
} as const;
const CATALYST = {
  title: 'Wikipedia, Catalytic converter',
  where: 'https://en.wikipedia.org/wiki/Catalytic_converter',
} as const;
const HELLA = {
  title: 'HELLA, Caliper guide pins',
  where: 'https://www.hella.com/techworld/us/technical/brakes/floating-caliper-guide-pins/',
} as const;
const PRESS = {
  title: 'Hyundai press release, i30 five-door (2011)',
  where: 'https://www.hyundainews.com/releases/1333',
} as const;

export const textsEn = {
  sceneLabel: 'A white five-door hatchback in a dark studio',
  steps: {
    'whole-car': {
      title: 'Inside the Hyundai i30',
      sentence: 'Scroll to take it apart.',
    },
    body: { title: 'Body panels', sentence: 'The outer skin opens up and lifts away.' },
    interior: {
      title: 'Interior',
      sentence: 'Everything you sit on, hold and look at comes out through the doors.',
    },
    engine: {
      title: 'Engine',
      sentence: 'The engine rises out, with the parts that cool it and start it.',
    },
    gearbox: {
      title: 'Gearbox',
      sentence: 'The gearbox slides away and shows how power reaches the front wheels.',
    },
    suspension: {
      title: 'Suspension and steering',
      sentence: 'The car rises, leaving behind the parts that smooth the road and turn the wheels.',
    },
    exhaust: {
      title: 'Exhaust',
      sentence: 'On its way to the back, the exhaust gas is cleaned and quietened.',
    },
    wheels: {
      title: 'Wheels and brakes',
      sentence: 'The wheels slide out. At the front, the brakes open up too.',
    },
    finale: {
      title: 'All the main parts at once',
      sentence: 'They float around the bare body. Shapes are simplified.',
    },
  },
  parts: {
    shell: {
      name: 'Body shell',
      sentence: 'The frame that holds every other part and protects the people inside.',
      fact: '4.30 metres long and 1.78 metres wide, without mirrors.',
      factSource: PRESS,
      technical: [
        { text: 'Wheelbase 2650 mm, height 1470 mm.', source: BROCHURE },
        { text: 'Overhangs: 880 mm front, 770 mm rear.', source: BROCHURE },
      ],
    },
    doors: {
      name: 'Doors',
      sentence: 'They let you in, keep the weather out and carry the side windows.',
      fact: 'The door mirrors come away with the front doors.',
    },
    bonnet: {
      name: 'Bonnet',
      sentence: 'The lid over the engine, opened for checks and repairs.',
      fact: 'It is hinged at the back, near the windscreen.',
    },
    tailgate: {
      name: 'Tailgate',
      sentence: 'The large rear door that makes this car a hatchback.',
      fact: 'It opens onto 378 litres of luggage space.',
      factSource: BROCHURE,
      technical: [
        {
          text: '378 litres with the rear seats up, 1316 litres with them folded.',
          source: BROCHURE,
        },
      ],
    },
    bumpers: {
      name: 'Bumpers',
      sentence: 'The front and rear covers that take the first knock at low speed.',
      fact: 'The openings at the front let in air to cool the engine.',
    },
    headlights: {
      name: 'Headlights',
      sentence: 'They light the road and help others see you.',
      fact: 'Their beams are aimed slightly down, so they dazzle others less.',
    },
    seats: {
      name: 'Seats',
      sentence: 'They hold you in place and keep you comfortable on the way.',
      fact: 'With the seats out, you can see how much of the car is empty space.',
    },
    dashboard: {
      name: 'Dashboard',
      sentence: 'It brings the dials, screen and air vents within easy view.',
      fact: 'It hides much of the heating and wiring behind it.',
    },
    'steering-wheel': {
      name: 'Steering wheel',
      sentence: 'Turning it points the front wheels where you want to go.',
      fact: 'An electric motor helps, so it feels light when parking.',
      factSource: BROCHURE,
      technical: [{ text: 'Turning circle 10.6 m.', source: AUTO_DATA }],
    },
    engine: {
      name: 'Engine',
      sentence: 'It burns petrol to make the car move.',
      fact: '1.4 litres, 100 PS.',
      factSource: BROCHURE,
      technical: [
        { text: 'Engine code G4FA, mounted sideways at the front.', source: AUTO_DATA },
        { text: '1396 cm³, four cylinders, 16 valves.', source: BROCHURE },
        { text: '100 PS at 5500 rpm, 137 Nm at 4200 rpm.', source: BROCHURE },
        { text: 'Variable valve timing on the inlet camshaft (CVVT).', source: BROCHURE },
        { text: 'Bore 77.0 mm, stroke 74.99 mm, compression ratio 10.5.', source: BROCHURE },
      ],
    },
    radiator: {
      name: 'Radiator',
      sentence: 'Air flowing through it carries heat away from the engine.',
      fact: 'It sits near the front, in the stream of fresh air.',
    },
    'cooling-fan': {
      name: 'Cooling fan',
      sentence: 'It pulls air through the radiator when the car stands still.',
      fact: 'On the move, the wind usually does the job.',
      factSource: HOW_COOLING,
    },
    battery: {
      name: 'Battery',
      sentence: 'It powers the starter motor and the lights when the engine is off.',
      fact: 'The engine recharges it through the alternator.',
    },
    gearbox: {
      name: 'Gearbox',
      sentence: 'It matches the engine’s speed to the speed of the wheels.',
      fact: 'Six forward gears, chosen by hand.',
      factSource: BROCHURE,
      technical: [{ text: '6-speed manual, offered with this engine.', source: BROCHURE }],
    },
    clutch: {
      name: 'Clutch',
      sentence: 'It briefly disconnects the engine so you can change gear.',
      fact: 'Your left foot works it with the clutch pedal.',
    },
    driveshafts: {
      name: 'Driveshafts',
      sentence: 'Two turning rods that carry power from the gearbox to the front wheels.',
      fact: 'Their joints bend, so the wheels can steer and still be driven.',
      technical: [{ text: 'Front-wheel drive.', source: AUTO_DATA }],
    },
    'cv-joints': {
      name: 'Driveshaft joints',
      sentence: 'They keep the wheels turning evenly while they steer and bounce.',
      fact: 'Rubber boots keep the grease in and the dirt out.',
      factSource: CV_JOINT,
      technical: [
        { text: 'A common type uses six balls, each in its own groove.', source: CV_JOINT },
      ],
    },
    struts: {
      name: 'Front struts',
      sentence: 'They calm the bouncing after a bump and hold the front wheels upright.',
      fact: 'Without them, the car would keep bobbing after every bump.',
      technical: [
        { text: 'Independent front suspension with MacPherson struts.', source: BROCHURE },
      ],
    },
    springs: {
      name: 'Front springs',
      sentence: 'They carry the weight of the front and soak up bumps.',
      fact: 'Each one is wrapped around a strut to save space.',
      technical: [{ text: 'Part of the MacPherson front suspension.', source: BROCHURE }],
    },
    'control-arms': {
      name: 'Lower arms',
      sentence: 'They hold the bottom of each front wheel in place.',
      fact: 'A ball joint at the end lets the wheel steer.',
      factSource: STRUT,
    },
    'steering-rack': {
      name: 'Steering rack',
      sentence:
        'It turns the twist of the steering wheel into a sideways push on the front wheels.',
      fact: 'A small gear moves a toothed bar left and right.',
      technical: [{ text: 'Rack and pinion with electric power assistance.', source: AUTO_DATA }],
    },
    'catalytic-converter': {
      name: 'Catalytic converter',
      sentence: 'It turns harmful exhaust gases into less harmful ones.',
      fact: 'It works properly only when hot.',
      factSource: CATALYST,
    },
    exhaust: {
      name: 'Exhaust',
      sentence: 'It leads the gases to the back and makes the engine quieter.',
      fact: 'The round boxes are silencers. The route is simplified.',
    },
    wheels: {
      name: 'Wheels',
      sentence: 'Their tyres are the only parts of the car that touch the road.',
      fact: 'The engine drives only the front two.',
      factSource: AUTO_DATA,
      technical: [
        {
          text: 'Tyre sizes across the i30 range: 195/65 R15, 205/55 R16 and 225/45 R17.',
          source: PRESS,
        },
      ],
    },
    discs: {
      name: 'Brake discs',
      sentence: 'Metal plates that spin with the wheels and are squeezed to slow the car.',
      fact: 'Braking turns movement into heat, so they can get very hot.',
      technical: [
        { text: 'Ventilated discs at the front, solid discs at the rear.', source: PRESS },
      ],
    },
    'brake-pads': {
      name: 'Brake pads',
      sentence: 'They press on the disc from both sides and wear down over time.',
      fact: 'They are made to wear, so they are replaced regularly.',
      technical: [{ text: 'Seized guide pins can make pads wear unevenly.', source: HELLA }],
    },
    hubs: {
      name: 'Wheel hubs',
      sentence: 'The wheel is bolted to the hub, which turns in a bearing.',
      fact: "Its bearing carries part of the car's weight while the wheel spins.",
    },
    calipers: {
      name: 'Brake calipers',
      sentence: 'Clamps that press the brake pads against the discs.',
      fact: 'Pressure in the brake fluid does the squeezing.',
    },
  },
} as const satisfies TextsFor<typeof layout>;
