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
const ENGINELABS = {
  title: 'EngineLabs, Cross-plane crankshafts',
  where: 'https://www.enginelabs.com/?p=6142',
} as const;
const INLINE_FOUR = {
  title: 'Wikipedia, Inline-four engine',
  where: 'https://en.wikipedia.org/wiki/Inline-four_engine',
} as const;
const NASA = {
  title: 'NASA Glenn, Engine timing',
  where: 'https://www.grc.nasa.gov/www/K-12/airplane/timing.html',
} as const;
const CON_ROD = {
  title: 'Wikipedia, Connecting rod',
  where: 'https://en.wikipedia.org/wiki/Connecting_rod',
} as const;
const COOLING = {
  title: 'How a Car Works, Cooling system',
  where: 'https://www.howacarworks.com/basics/how-an-engine-cooling-system-works',
} as const;
const MY_MOTOR_LIST = {
  title: 'MyMotorList, Hyundai G4FA',
  where: 'https://mymotorlist.com/engines/hyundai/g4fa/',
} as const;
const HOW_VALVES = {
  title: 'How a Car Works, Valves',
  where: 'https://www.howacarworks.com/basics/the-engine-how-the-valves-open-and-close',
} as const;
const SPARK_PLUG = {
  title: 'Wikipedia, Spark plug',
  where: 'https://en.wikipedia.org/wiki/Spark_plug',
} as const;
const KIA = {
  title: 'Kia, What is a head gasket?',
  where: 'https://www.kia.com/om/en/discover-kia/ask/what-is-a-head-gasket-in-a-car.html',
} as const;
const VICTOR_REINZ = {
  title: 'Victor Reinz, Cylinder head bolts',
  where:
    'https://www.victorreinz.com/EN/Service-Downloads/Practical-Information/Cylinder-head-Bolts-and-Cylinder-Head-Installation.aspx',
} as const;
const OIL_PUMP = {
  title: 'Wikipedia, Oil pump',
  where: 'https://en.wikipedia.org/wiki/Oil_pump_(internal_combustion_engine)',
} as const;
const PISTON_RING = {
  title: 'Wikipedia, Piston ring',
  where: 'https://en.wikipedia.org/wiki/Piston_ring',
} as const;
const GUDGEON_PIN = {
  title: 'Wikipedia, Gudgeon pin',
  where: 'https://en.wikipedia.org/wiki/Gudgeon_pin',
} as const;
const PIN_BOSSES = {
  title: 'Motorservice, Piston pin bosses',
  where: 'https://www.ms-motorservice.com/en/technipedia/post/seizure-in-the-piston-pin-bosses/',
} as const;
const ENGINE_BEARINGS = {
  title: 'Motorservice, Installing engine bearings',
  where:
    'https://www.ms-motorservice.com/en/technipedia/post/how-to-correctly-install-engine-bearings/',
} as const;
const STARTER_RING = {
  title: 'Wikipedia, Starter ring gear',
  where: 'https://en.wikipedia.org/wiki/Starter_ring_gear',
} as const;

export const textsEn = {
  sceneLabel: 'A simplified four-cylinder petrol engine in a dark studio',
  steps: {
    'whole-engine': {
      title: 'Inside the engine',
      sentence:
        'Scroll to take a four-cylinder petrol engine apart. Its shapes are simplified and do not copy the i30 part for part.',
    },
    timing: {
      title: 'Timing chain',
      sentence:
        'A chain links the crankshaft to the camshafts, so the valves open at the right moment.',
    },
    camshafts: {
      title: 'Camshafts',
      sentence: 'Two shafts decide when the engine breathes. The spark plugs stand between them.',
    },
    'cylinder-head': {
      title: 'Cylinder head',
      sentence: 'The head lifts off, and the four cylinders come into view.',
    },
    valves: {
      title: 'Valves and springs',
      sentence: 'The valves leave the head downwards. Springs and tappets come off above.',
    },
    sump: { title: 'Sump', sentence: 'The engine rises and leaves its oil tray behind.' },
    pistons: {
      title: 'Pistons and rods',
      sentence: 'Each piston comes out through the top of its cylinder, together with its rod.',
    },
    'piston-parts': {
      title: 'Inside a piston',
      sentence: 'Rings and a pin: one piston, taken apart.',
    },
    crankshaft: {
      title: 'Crankshaft and block',
      sentence: 'The flywheel comes off, and the crankshaft drops out from below.',
    },
    finale: {
      title: 'From petrol to motion',
      sentence: 'A simplified engine: manifolds, pipes, wiring and many small parts are left out.',
    },
  },
  parts: {
    cover: {
      name: 'Cover',
      sentence: 'It keeps the oil in and the dirt out at the top of the engine.',
      fact: 'Oil is topped up through the round cap.',
    },
    'front-cover': {
      name: 'Front cover',
      sentence: 'It closes the end of the engine where the chain runs.',
      fact: 'The large pulley in front of it drives belt-powered parts.',
    },
    'water-pump': {
      name: 'Water pump',
      sentence: 'It keeps the coolant moving through engine and radiator.',
      fact: 'A belt driven by the crankshaft turns it.',
      factSource: COOLING,
    },
    'timing-chain': {
      name: 'Timing chain',
      sentence: 'It keeps the camshafts in step with the crankshaft.',
      fact: 'A tensioner keeps it tight, and a guide keeps it steady.',
      technical: [
        { text: 'Engines with the code G4FA use a chain.', source: MY_MOTOR_LIST },
        {
          text: 'The camshaft wheels have twice as many teeth as the crankshaft wheel.',
          source: HOW_VALVES,
        },
        { text: 'Variable valve timing on the inlet camshaft (CVVT).', source: BROCHURE },
      ],
    },
    'spark-plugs': {
      name: 'Spark plugs',
      sentence: 'Each one lights the mixture of air and fuel in its cylinder.',
      fact: 'The white part is ceramic and keeps the current inside.',
      factSource: SPARK_PLUG,
    },
    camshafts: {
      name: 'Camshafts',
      sentence: 'Their egg-shaped lobes push the valves open at the right moment.',
      fact: 'One works the inlet valves, the other the exhaust valves.',
      technical: [
        {
          text: 'In a four-stroke engine, a camshaft turns at half the speed of the crankshaft.',
          source: NASA,
        },
      ],
    },
    'cylinder-head': {
      name: 'Cylinder head',
      sentence: 'It closes the cylinders at the top and carries the valves and camshafts.',
      fact: 'Air and fuel come in on one side, and exhaust gas leaves on the other.',
      technical: [
        { text: 'Compression ratio 10.5 to 1.', source: BROCHURE },
        { text: 'Multi-point injection into the intake ports.', source: AUTO_DATA },
      ],
    },
    'head-gasket': {
      name: 'Head gasket',
      sentence: 'A thin seal between the block and the cylinder head.',
      fact: 'It keeps gas, coolant and oil apart.',
      factSource: KIA,
      technical: [
        {
          text: 'Bolts tightened past their yield point should be used only once.',
          source: VICTOR_REINZ,
        },
      ],
    },
    valves: {
      name: 'Valves',
      sentence: 'They let air and fuel in, and exhaust gas out.',
      fact: '16 valves, four for each cylinder.',
      factSource: BROCHURE,
    },
    'valve-springs': {
      name: 'Springs, tappets',
      sentence: 'Springs close the valves, tappets pass on the push of the camshaft.',
      fact: 'Each valve has a spring and a tappet of its own.',
      technical: [
        {
          text: 'With overhead camshafts, the tappet is often a small cup between cam and valve.',
          source: HOW_VALVES,
        },
      ],
    },
    'oil-pump': {
      name: 'Oil pump',
      sentence: 'It sends oil to the moving parts of the engine.',
      fact: 'It draws oil from the sump through a strainer.',
      factSource: OIL_PUMP,
    },
    sump: {
      name: 'Sump',
      sentence: 'The tray at the bottom that collects the engine oil.',
      fact: 'Old oil is drained here through a plug.',
    },
    pistons: {
      name: 'Pistons',
      sentence: 'Burning fuel pushes them down, and that push moves the car.',
      fact: 'They move in pairs: while two go up, the other two go down.',
      factSource: INLINE_FOUR,
      technical: [{ text: 'Bore 77.0 mm, stroke 74.99 mm.', source: BROCHURE }],
    },
    'connecting-rods': {
      name: 'Connecting rods',
      sentence: 'They link each piston to the crankshaft.',
      fact: 'They help turn up-and-down movement into rotation.',
      technical: [
        {
          text: 'The small end holds the piston pin. The big end runs on the crankpin, usually in a plain bearing.',
          source: CON_ROD,
        },
      ],
    },
    'piston-rings': {
      name: 'Piston rings',
      sentence: 'They seal the gap between piston and cylinder.',
      fact: 'Each has a small gap and springs outwards against the cylinder.',
      factSource: PISTON_RING,
      technical: [
        {
          text: 'Usually the upper two seal the gas and the lowest controls the oil.',
          source: PISTON_RING,
        },
      ],
    },
    'piston-pin': {
      name: 'Piston pin',
      sentence: 'It joins the piston to its rod and lets the rod swing.',
      fact: 'It is a short, hollow tube, which keeps it light.',
      factSource: GUDGEON_PIN,
      technical: [
        {
          text: 'Depending on the engine, the pin is pressed into the rod or floats in a bush.',
          source: PIN_BOSSES,
        },
      ],
    },
    bearings: {
      name: 'Bearing shells',
      sentence: 'Thin, smooth shells in which the crankshaft turns.',
      fact: 'A film of oil keeps the metal surfaces apart.',
      technical: [{ text: 'Holes in the shells let the oil through.', source: ENGINE_BEARINGS }],
    },
    flywheel: {
      name: 'Flywheel',
      sentence: 'Its weight evens out the turning of the crankshaft.',
      fact: 'The starter motor turns the engine through the teeth on its rim.',
      factSource: STARTER_RING,
    },
    crankshaft: {
      name: 'Crankshaft',
      sentence: 'It turns the push of all four pistons into rotation.',
      fact: 'The heavy lobes opposite the crankpins help it run smoothly.',
      technical: [
        {
          text: 'In almost all inline four-cylinder engines, the crank throws are 180° apart.',
          source: ENGINELABS,
        },
        { text: 'Peak torque 137 Nm at 4200 rpm.', source: BROCHURE },
      ],
    },
    block: {
      name: 'Engine block',
      sentence: 'The solid heart of the engine, with four cylinders in a row.',
      fact: '1.4 litres, shared between four cylinders.',
      factSource: BROCHURE,
      technical: [
        { text: 'Displacement 1396 cm³.', source: BROCHURE },
        { text: 'Engine code G4FA, mounted sideways at the front.', source: AUTO_DATA },
      ],
    },
  },
} as const satisfies TextsFor<typeof layout>;
