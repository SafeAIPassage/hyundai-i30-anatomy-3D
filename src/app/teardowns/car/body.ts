import type { MaterialName, Point, Shape, Vec3 } from '../../teardown/model/teardown';

// The outer surface of the car, in metres. Every painted panel, lamp and window is cut out of it,
// so neighbours always line up. x = 0 is the middle between the axles, +X the front, z = 0 the centre.

/** A place on a surface: two coordinates in, a point in space out. */
export type Surface = (u: number, v: number) => Vec3;

export const FRONT = 1.325; // axles: wheelbase 2.65
export const REAR = -1.325;
export const HUB = 0.317; // wheel radius of a 195/65 R15 or 205/55 R16 tyre

/** A soft curve through points sorted by their first value. It never swings past them. */
export const soft = (points: readonly Point[]): ((t: number) => number) => {
  const last = points.length - 1;
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const m = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === last) return slope[last - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    if (t <= points[0][0]) return points[0][1] + m[0] * (t - points[0][0]);
    if (t >= points[last][0]) return points[last][1] + m[last] * (t - points[last][0]);
    const i = points.findIndex(([x]) => x > t) - 1;
    const h = points[i + 1][0] - points[i][0];
    const s = (t - points[i][0]) / h;
    return (
      points[i][1] * (1 + 2 * s) * (1 - s) ** 2 +
      h * m[i] * s * (1 - s) ** 2 +
      points[i + 1][1] * s * s * (3 - 2 * s) +
      h * m[i + 1] * s * s * (s - 1)
    );
  };
};
const ease = (from: number, to: number, t: number): number => {
  const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return s * s * (3 - 2 * s);
};

// ---- Seen from above: the right half, from the middle of the tail to the middle of the nose
const PLAN: Point[] = [
  [-2.095, 0],
  [-2.09, 0.22],
  [-2.072, 0.42],
  [-2.035, 0.59],
  [-1.965, 0.725],
  [-1.85, 0.81],
  [-1.7, 0.85],
  [-1.5, 0.87],
  [-1.1, 0.884],
  [-0.5, 0.89],
  [0.2, 0.89],
  [0.8, 0.886],
  [1.2, 0.878],
  [1.5, 0.864],
  [1.7, 0.838],
  [1.87, 0.785],
  [2.0, 0.7],
  [2.095, 0.57],
  [2.155, 0.4],
  [2.197, 0.2],
  [2.208, 0],
];
/** Finely divided, with the length walked so far, counted so that beside the doors it equals x. */
const WALK: readonly (readonly [u: number, x: number, z: number])[] = (() => {
  // One more point beyond each end, from the left half
  const flip = ([x, z]: Point): Point => [x, -z];
  const line = [flip(PLAN[1]), ...PLAN, flip(PLAN[PLAN.length - 2])];
  const list: [number, number, number][] = [];
  let u = 0;
  for (let i = 0; i < PLAN.length - 1; i++) {
    const [a, b, c, d] = line.slice(i, i + 4);
    // Even speed between points that are unevenly spaced
    const k = [a, b, c].map(
      (p, n) => Math.hypot([b, c, d][n][0] - p[0], [b, c, d][n][1] - p[1]) ** 0.5,
    );
    const [t1, t2, t3] = [k[0], k[0] + k[1], k[0] + k[1] + k[2]];
    for (let n = 0; n < 12; n++) {
      const t = t1 + ((t2 - t1) * n) / 12;
      const mix = (p: Point, q: Point, from: number, to: number): Point => {
        const s = (t - from) / (to - from);
        return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
      };
      const [ab, bc, cd] = [mix(a, b, 0, t1), mix(b, c, t1, t2), mix(c, d, t2, t3)];
      const [x, z] = mix(mix(ab, bc, 0, t2), mix(bc, cd, t1, t3), t1, t2);
      const before = list[list.length - 1];
      if (before) u += Math.hypot(x - before[1], z - before[2]);
      list.push([u, x, z]);
    }
  }
  const end = PLAN[PLAN.length - 1];
  const before = list[list.length - 1];
  list.push([u + Math.hypot(end[0] - before[1], end[1] - before[2]), ...end]);
  const middle = list.findIndex(([, x]) => x >= 0);
  const shift = list[middle][0] - list[middle][1];
  return list.map(([a, x, z]) => [a - shift, x, z] as const);
})();
/** Middle of the tail and of the nose. Beyond them the line goes on along the left side. */
export const TAIL_END = WALK[0][0];
export const NOSE_END = WALK[WALK.length - 1][0];
const walkX = soft(WALK.map(([u, x]) => [u, x]));
const walkZ = soft(WALK.map(([u, , z]) => [u, z]));
/** The same place on the right half, and 1 or -1 for the side it was on. */
const fold = (u: number): readonly [number, 1 | -1] =>
  u > NOSE_END ? [2 * NOSE_END - u, -1] : u < TAIL_END ? [2 * TAIL_END - u, -1] : [u, 1];
const plan = (u: number): Point => {
  const [a, s] = fold(u);
  return [walkX(a), s * walkZ(a)];
};
/** How far along the line a place on the front (`x` > 0) or tail is, given its distance from the centre. */
export const atZ = (end: 1 | -1, z: number): number => {
  const list = end > 0 ? [...WALK].reverse() : WALK;
  const i = list.findIndex((w) => w[2] >= Math.abs(z));
  const [a, b] = [list[i - 1] ?? list[0], list[i]];
  const u = b[2] === a[2] ? b[0] : a[0] + ((b[0] - a[0]) * (Math.abs(z) - a[2])) / (b[2] - a[2]);
  return z >= 0 ? u : 2 * (end > 0 ? NOSE_END : TAIL_END) - u;
};

// ---- Heights along the car
const BONNET = soft([
  [0.95, 1.0],
  [1.3, 0.965],
  [1.6, 0.915],
  [1.85, 0.855],
  [2.0, 0.806],
  [2.1, 0.762],
  [2.2, 0.7],
]);
const DROP = soft([
  [0.95, 0.03],
  [1.4, 0.045],
  [1.8, 0.05],
  [2.1, 0.05],
]);
/** Two pressed creases run from the windscreen towards the grille and come closer on the way. */
export const BONNET_CREASE = 0.47;
const narrowing = (x: number): number => 1 - 0.24 * (x - 0.97);
const PRESSED = soft([
  [0.32, 0],
  [0.4, 0.003],
  [0.466, 0.0175],
  [BONNET_CREASE, 0.019],
  [0.474, 0.0182],
  [0.52, 0.0085],
  [0.6, 0.001],
  [0.66, 0],
]);
/** The bonnet, seen from above. */
const bonnetTop: Surface = (z, x) => {
  const across = Math.min(0.66, Math.max(0.32, Math.abs(z) / narrowing(x)));
  const lift = PRESSED(across) * ease(0.95, 1.2, x) * ease(2.12, 1.9, x);
  return [x, BONNET(x) - DROP(x) * (Math.abs(z) / 0.8) ** 2.6 + lift, z];
};
/** The same with the creases straight ahead: the first value is `z` at the windscreen. */
export const bonnetAlong: Surface = (q, x) => bonnetTop(q * narrowing(x), x);
export const toBonnet = ([z, x]: Point): Point => [z / narrowing(x), x];
/** Upper edge of the body below the windows and behind the bonnet. */
const BELT = soft([
  [-1.95, 1.066],
  [-1.6, 1.066],
  [-1.1, 1.044],
  [-0.4, 1.01],
  [0.3, 0.984],
  [0.95, 0.968],
]);
export const beltY = BELT;
const ROLL = 0.03; // radius of that edge

// ---- Sections: how far out the surface is, by height
// Pressed lines are drawn as two steep slopes that meet within a few millimetres.
/** Creases of the sides climb towards the tail by this much for each metre. */
export const CLIMB = 0.045;
/** Heights of the creases beside the front seats: shoulder line and the lower edge of the doors. */
export const SHOULDER = 0.85;
export const HOLLOW = 0.468;
const SIDE = soft([
  [0.16, -0.06],
  [0.2, -0.034],
  [0.25, -0.016],
  [0.31, -0.009],
  [0.4, -0.012],
  [0.5, -0.015],
  [0.62, -0.021],
  [0.72, -0.028],
  [0.785, -0.029],
  [0.82, -0.0205],
  [SHOULDER - 0.004, -0.0035],
  [SHOULDER, 0],
  [SHOULDER + 0.004, -0.001],
  [0.9, -0.018],
  [1.0, -0.055],
  [1.1, -0.092],
]);
/** Only between the wheels: out to a sharp edge, then in below it. */
const DOOR_FOOT = soft([
  [0.3, 0],
  [0.34, -0.009],
  [0.385, -0.016],
  [0.43, -0.008],
  [HOLLOW - 0.004, 0.0095],
  [HOLLOW, 0.012],
  [HOLLOW + 0.004, 0.0115],
  [0.53, 0.006],
  [0.62, 0],
]);
/** Upper edge of the front bumper: a crisp step below lamps and grille. */
export const NOSE_CREASES = [0.262, 0.625];
const NOSE = soft([
  [0.14, -0.1],
  [0.19, -0.05],
  [0.24, -0.018],
  [0.258, -0.0025],
  [0.262, 0],
  [0.27, 0.0005],
  [0.33, 0],
  [0.45, 0],
  [0.55, -0.003],
  [0.615, -0.0035],
  [0.625, -0.006],
  [0.631, -0.0115],
  [0.645, -0.03],
  [0.68, -0.05],
  [0.75, -0.09],
  [0.82, -0.14],
]);
/** The step above the rear bumper, and the edge that joins the rear lamps. */
export const TAIL_CREASES = [0.63, 0.852];
const TAIL = soft([
  [0.16, -0.09],
  [0.22, -0.045],
  [0.3, -0.015],
  [0.4, 0],
  [0.52, 0.002],
  [0.62, 0.001],
  [0.63, -0.001],
  [0.636, -0.007],
  [0.655, -0.026],
  [0.72, -0.046],
  [0.8, -0.05],
  [0.83, -0.042],
  [0.848, -0.0305],
  [0.852, -0.029],
  [0.856, -0.0305],
  [0.9, -0.047],
  [0.98, -0.078],
  [1.05, -0.11],
]);
/** The plan line at `a` on the right half, and the direction that points out of the car. */
const wall = (a: number): readonly [place: Point, out: Point] => {
  const e = 1e-3;
  const [p, q] = [plan(a - e), plan(a + e)];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [plan(a), [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]];
};
/** How far out the surface is there. Nose and tail have their own sections and blend into the side. */
const reachAt = (a: number, y: number): number => {
  const [x] = plan(a);
  const nose = ease(1.55, 2.25, a);
  const tail = ease(-1.6, -2.3, a);
  const line = y + CLIMB * a;
  const foot = 1 - ease(1.0, 1.35, Math.abs(a));
  const side = SIDE(line) + DOOR_FOOT(Math.min(0.62, Math.max(0.3, line))) * foot;
  const arch = Math.min(...[FRONT, REAR].map((axle) => Math.hypot(x - axle, y - HUB)));
  const flare = 0.007 * Math.exp(-(((arch - 0.36) / 0.075) ** 2)) * ease(0.24, 0.4, y);
  return (side + flare) * (1 - nose - tail) + NOSE(y) * nose + TAIL(y) * tail;
};
/** Height of the upper edge: the belt beside the cabin, and in front of it where the bonnet meets the side. */
const TOP = soft(
  Array.from({ length: 121 }, (_, i): Point => {
    const u = TAIL_END + ((NOSE_END - TAIL_END) * i) / 120;
    const [[x, z], out] = wall(u);
    if (x < 0.95) return [u, BELT(Math.max(x, -1.95)) - 0.03 * ease(-1.9, -2.1, x)];
    let y = BONNET(x);
    for (let n = 0; n < 6; n++) {
      const reach = reachAt(u, y - ROLL / 2) - ROLL;
      y = bonnetTop(z + out[1] * reach, x + out[0] * reach)[1];
    }
    return [u, y - 0.002 * ease(0.95, 1.1, x)];
  }),
);
const topOf = (u: number): number => TOP(fold(u)[0]);

/** The whole body below the windows. `u` runs around the car, `v` is the height; past the upper edge it turns inwards. */
export const body: Surface = (u, v) => {
  const [a, s] = fold(u);
  const [[x, z], out] = wall(a);
  const top = topOf(a);
  const past = Math.max(0, v - (top - ROLL));
  const turn = Math.min(past / ROLL, Math.PI / 2);
  const y = past ? top - ROLL + ROLL * Math.sin(turn) : v;
  const inwards = ROLL * (1 - Math.cos(turn)) + Math.max(0, past - (ROLL * Math.PI) / 2);
  const reach = reachAt(a, y) - inwards;
  return [x + out[0] * reach, y, s * (z + out[1] * reach)];
};

// ---- Above the belt
const ROOF = soft([
  [-1.8, 1.272],
  [-1.6, 1.332],
  [-1.3, 1.392],
  [-0.9, 1.44],
  [-0.45, 1.466],
  [-0.15, 1.467],
  [0.1, 1.436],
  [0.2, 1.411],
  [0.3, 1.378],
]);
/** Upper edge of the side windows' frame, and the line of the windscreen pillar in front of it. */
const RAIL = soft([
  [-1.8, 1.215],
  [-1.6, 1.277],
  [-1.3, 1.339],
  [-0.9, 1.39],
  [-0.45, 1.415],
  [-0.15, 1.416],
  [0.1, 1.383],
  [0.3, 1.322],
  [0.5, 1.235],
  [0.7, 1.13],
  [0.85, 1.042],
  [0.96, 0.975],
]);
export const railY = RAIL;
const BASE_Z = soft([
  [-1.95, 0.665],
  [-1.7, 0.722],
  [-1.4, 0.758],
  [-0.9, 0.785],
  [-0.2, 0.797],
  [0.4, 0.794],
  [0.8, 0.782],
  [1.0, 0.77],
]);
const lean = (x: number, y: number): number => {
  const t = y - 0.98;
  return BASE_Z(x) - 0.33 * t - 0.36 * Math.max(0, t) ** 2;
};
/** Windows and pillars of the right side, seen from the side. They turn in towards roof and windscreen. */
export const cabin: Surface = (x, y) => {
  const steep = (RAIL(x + 0.01) - RAIL(x - 0.01)) / 0.02;
  const near = Math.max(0, (RAIL(x) - y) / Math.hypot(1, steep));
  const r = 0.05;
  const curl = near < r ? r * 0.55 * (1 - near / r) ** 2 : 0;
  return [x, y, lean(x, y) - curl];
};
/** Roof from above. */
export const roofTop: Surface = (z, x) => {
  const half = lean(x, RAIL(x)) - 0.0275;
  const share = Math.abs(z) / half;
  return [x, ROOF(x) - (ROOF(x) - RAIL(x) - 0.002) * (0.35 * share ** 2 + 0.65 * share ** 5), z];
};
/** A window across the car between two pillars, whose edge is `edge(t)` on the right. Its middle bulges out. */
const screen =
  (edge: (t: number) => Vec3, bulge: Point, face: 1 | -1): Surface =>
  (u, t) => {
    const [x, y, half] = edge(t);
    const round = 1 - Math.min(1.1, Math.abs(u) / half) ** 2.3;
    return [
      x + face * bulge[0] * (1 - 0.45 * t) * round,
      y + bulge[1] * (1 + 0.5 * t) * round,
      -face * u,
    ];
  };
/** The right edge of windscreen and rear window, from bottom (0) to top (1). */
export const windscreenEdge = (t: number): Vec3 => {
  const x = 0.905 - 0.73 * t;
  return [x, RAIL(x) - 0.004, cabin(x, RAIL(x))[2] - 0.004];
};
export const rearWindowEdge = (t: number): Vec3 => {
  const [x, y] = [-1.905 + 0.3 * t, 1.045 + 0.225 * t + 0.03 * t * (1 - t)];
  return [x, y, cabin(x, y)[2] - 0.004];
};
export const windscreen = screen(windscreenEdge, [0.08, 0.03], 1);
export const rearWindow = screen(rearWindowEdge, [0.06, 0.012], -1);

/** Moves a surface along its own normal: outwards, or inwards when `out` is below zero. */
export const offset =
  (surface: Surface, out: number): Surface =>
  (u, v) => {
    const p = surface(u, v);
    if (!out) return p;
    const e = 2e-3;
    const [p1, p2, p3, p4] = [
      surface(u - e, v),
      surface(u + e, v),
      surface(u, v - e),
      surface(u, v + e),
    ];
    const [du, dv] = [
      [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]],
      [p4[0] - p3[0], p4[1] - p3[1], p4[2] - p3[2]],
    ];
    const n = [
      du[1] * dv[2] - du[2] * dv[1],
      du[2] * dv[0] - du[0] * dv[2],
      du[0] * dv[1] - du[1] * dv[0],
    ];
    const l = Math.hypot(...n) || 1;
    return [p[0] + (n[0] / l) * out, p[1] + (n[1] / l) * out, p[2] + (n[2] / l) * out];
  };

/**
 * Lines at an even distance, with extra ones close to both sides of every crease. Their places do
 * not depend on where a panel starts, and neither do those that phones keep.
 */
const linesFor = (
  values: readonly number[],
  step: number,
  creases: readonly number[],
  [from, to]: Point,
  keep = false,
) => {
  const first = Math.floor(Math.min(...values) / step - 1.01);
  const count = Math.ceil(Math.max(...values) / step + 1.01) - first + 1;
  const even = Array.from({ length: count }, (_, i) => (first + i) * step);
  const [low, high] = [even[1], even[even.length - 2]];
  const near = creases.filter((c) => c > low && c < high);
  const tight = 0.014;
  const dense = Array.from(
    { length: Math.max(0, Math.round((to - from) / tight)) },
    (_, i) => (Math.round(from / tight) + i) * tight,
  ).filter((x) => x > low && x < high);
  const creased = near.flatMap((c) => [c - 0.016, c - 0.004, c + 0.004, c + 0.016]);
  const extra = [...creased, ...dense];
  const between = even.filter(
    (x, i) =>
      !i || i === count - 1 || extra.every((c) => Math.abs(x - c) > Math.min(0.008, step * 0.3)),
  );
  const everyOther = (lines: readonly number[], size: number): number[] =>
    lines.filter((x) => Math.round(x / size) % 2 === 0);
  const sorted = (lines: readonly number[]): number[] => [...lines].sort((a, b) => a - b);
  return {
    all: sorted([...between, ...extra]),
    coarse: sorted([
      ...(keep ? between : everyOther(between, step)),
      ...creased,
      ...everyOther(dense, tight),
    ]),
  };
};

/**
 * A panel of a surface. `out` moves it off the surface, `grid` is the size of its cells:
 * smaller for tight bends. `creases` are the sharp lines it carries, across and along; they may
 * climb by `climb` for each metre. `dense` is a range along with many lines, for a tight bend.
 */
export const panel = (
  surface: Surface,
  material: MaterialName,
  outline: readonly Point[],
  {
    holes,
    out = 0,
    depth = 0.018,
    grid = [0.06, 0.03],
    creases = [[], []],
    climb = 0,
    dense = [0, 0],
  }: {
    readonly holes?: readonly (readonly Point[])[];
    readonly out?: number;
    readonly depth?: number;
    readonly grid?: Point;
    readonly creases?: readonly [readonly number[], readonly number[]];
    readonly climb?: number;
    readonly dense?: Point;
  } = {},
): Shape => {
  const straight = (points: readonly Point[]): Point[] =>
    points.map(([u, v]) => [u, v + climb * u]);
  const edge = straight(outline);
  const [us, vs] = ([0, 1] as const).map((axis) =>
    linesFor(
      edge.map((p) => p[axis]),
      grid[axis],
      creases[axis],
      axis ? dense : [0, 0],
      axis === 1 && climb > 0, // seals lie so close behind the sides that both need every height
    ),
  );
  const at = offset(surface, out);
  const round = (x: number): number => Math.round(x * 1e5) / 1e5;
  return {
    kind: 'skin',
    material,
    outline: edge,
    ...(holes && { holes: holes.map(straight) }),
    depth,
    net: {
      lines: [us.all, vs.all],
      coarse: [us.coarse, vs.coarse],
      rows: us.all.map((u) =>
        vs.all.map((v): Vec3 => {
          const [x, y, z] = at(u, v - climb * u);
          return [round(x), round(y), round(z)];
        }),
      ),
    },
  };
};
/** Upper edge of the body at `u`, with the turned-in lip. */
export const edgeOf = (u: number, past = 0): number =>
  topOf(u) - ROLL + (ROLL * Math.PI) / 2 + past;
