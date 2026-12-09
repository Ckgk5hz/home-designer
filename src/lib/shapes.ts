"use client";

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Sculpted geometry for furniture: puffy cushions, tufted upholstery, lathe-turned legs and pots,
 * draped bedding, pleated curtains and leafy plants. Every shape is built once per size and
 * shared, so a room full of sofas costs no more memory than one.
 */

type V2 = [number, number];
const cache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) {
    g = make();
    g.computeBoundingSphere();
    cache.set(key, g);
  }
  return g;
}

const f3 = (v: number) => v.toFixed(3);

/** Seeded random, so every plant and wrinkle looks the same on each visit. */
export function rng(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483646 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function hashString(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** Box-projected UVs in metres, so fabric weave and wood grain keep a real-world scale. */
function boxUV(g: THREE.BufferGeometry, scale = 2) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) [u, v] = [p.getX(i), p.getZ(i)];
    else if (ax >= az) [u, v] = [p.getZ(i), p.getY(i)];
    else [u, v] = [p.getX(i), p.getY(i)];
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** Averages the normals of vertices that share a position, which hides parametric seams. */
function weldNormals(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const sums = new Map<string, THREE.Vector3>();
  const keyOf = (i: number) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = keyOf(i);
    const s = sums.get(k) ?? new THREE.Vector3();
    s.x += n.getX(i);
    s.y += n.getY(i);
    s.z += n.getZ(i);
    sums.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const s = sums.get(keyOf(i))!.clone().normalize();
    n.setXYZ(i, s.x, s.y, s.z);
  }
  n.needsUpdate = true;
}

export interface CushionOpts {
  /** Edge radius in metres. Defaults to a soft, stuffed edge. */
  r?: number;
  /** How much the top domes up, as a share of the height. */
  crown?: number;
  /** How much the front and sides bulge out, as a share of the size. */
  puff?: number;
  /** Throw-pillow shape: full in the middle, thin at the corners (0 to 1). */
  pinch?: number;
  /** Buttoned dimples on the +y face (seat) or +z face (backs and headboards). */
  tufts?: { face: "y" | "z"; cols: number; rows: number; depth: number };
  /** Squashes the bottom flat, the way a cushion rests on a seat. */
  flatBottom?: boolean;
  seg?: number;
}

/**
 * A soft, upholstered block: a rounded box (found by marching rays out from its centre), then
 * crowned, puffed, pinched or tufted. This is what makes seats and pillows look stuffed instead of
 * cut from foam.
 */
export function cushion(w: number, h: number, d: number, o: CushionOpts = {}) {
  const { crown = 0, puff = 0, pinch = 0, tufts, flatBottom = false, seg = 48 } = o;
  const r = Math.min(o.r ?? 0.045, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const key = `cushion|${f3(w)}|${f3(h)}|${f3(d)}|${f3(r)}|${crown}|${puff}|${pinch}|${tufts ? `${tufts.face}${tufts.cols}${tufts.rows}${tufts.depth}` : ""}|${flatBottom}|${seg}`;
  return cached(key, () => {
    const a = w / 2;
    const b = h / 2;
    const c = d / 2;
    // A box whose grid is packed tightly into the rounded edge zones and spaced evenly across
    // the faces, then each surface point is pulled onto the rounded box (the RoundedBox trick).
    const step = tufts ? 0.015 : Math.max(0.012, Math.min(0.04, Math.min(w, h, d) / 4, seg > 0 ? 2 / seg : 0.04));
    const stops = (half: number) => {
      const m = 4;
      const inner = Math.max(0, 2 * (half - r));
      const n = Math.max(1, Math.ceil(inner / step));
      const out: number[] = [];
      for (let k = 0; k < m; k++) out.push(-half + (r * k) / m);
      for (let k = 0; k <= n; k++) out.push(-half + r + (inner * k) / n);
      for (let k = m - 1; k >= 0; k--) out.push(half - (r * k) / m);
      return out;
    };
    const SX = stops(a);
    const SY = stops(b);
    const SZ = stops(c);
    const g = new THREE.BoxGeometry(w, h, d, SX.length - 1, SY.length - 1, SZ.length - 1);
    const p = g.attributes.position;
    const ix = a - r;
    const iy = b - r;
    const iz = c - r;
    const v = new THREE.Vector3();
    const q = new THREE.Vector3();
    const snap = (val: number, half: number, S: number[]) => S[Math.round(((val + half) / (2 * half)) * (S.length - 1))];
    for (let i = 0; i < p.count; i++) {
      v.set(snap(p.getX(i), a, SX), snap(p.getY(i), b, SY), snap(p.getZ(i), c, SZ));
      q.set(THREE.MathUtils.clamp(v.x, -ix, ix), THREE.MathUtils.clamp(v.y, -iy, iy), THREE.MathUtils.clamp(v.z, -iz, iz));
      v.sub(q).normalize().multiplyScalar(r).add(q);
      const ux = THREE.MathUtils.clamp(v.x / a, -1, 1);
      const uy = THREE.MathUtils.clamp(v.y / b, -1, 1);
      const uz = THREE.MathUtils.clamp(v.z / c, -1, 1);
      if (pinch > 0) {
        const k = Math.max(0.12, (1 - Math.pow(Math.abs(ux), 3)) * (1 - Math.pow(Math.abs(uz), 3)));
        v.y *= 1 - pinch + pinch * Math.pow(k, 0.55);
      }
      if (puff) {
        v.x *= 1 + puff * (1 - uy * uy) * (1 - uz * uz);
        v.z *= 1 + puff * (1 - ux * ux) * (1 - uy * uy);
      }
      if (flatBottom && v.y < 0) v.y *= 0.6;
      if (crown && v.y > 0) v.y += crown * b * (1 - ux * ux) * (1 - uz * uz);
      if (tufts) {
        const onFace = tufts.face === "y" ? v.y > 0 : v.z > 0;
        if (onFace) {
          const [s, t] = tufts.face === "y" ? [ux, uz] : [ux, uy];
          const sb = tufts.face === "y" ? c : b;
          let dent = 0;
          const rad = (Math.min(a, sb) * 0.9) / Math.max(tufts.cols, tufts.rows);
          for (const [cx, cy] of tuftGrid(tufts.cols, tufts.rows)) {
            const dx = (s - cx) * a;
            const dy = (t - cy) * sb;
            dent = Math.max(dent, Math.exp(-(dx * dx + dy * dy) / (rad * rad * 0.35)));
          }
          if (tufts.face === "y") v.y -= dent * tufts.depth;
          else v.z -= dent * tufts.depth;
        }
      }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    weldNormals(g);
    boxUV(g);
    return g;
  });
}

/** Diamond tufting: alternate rows are offset by half a column. Normalised -1..1 coordinates. */
function tuftGrid(cols: number, rows: number) {
  const out: [number, number][] = [];
  for (let ri = 0; ri < rows; ri++) {
    const n = ri % 2 ? cols - 1 : cols;
    for (let ci = 0; ci < n; ci++) {
      const off = ri % 2 ? 0.5 : 0;
      out.push([-0.82 + (1.64 * (ci + 0.5 + off)) / cols, -0.7 + (1.4 * (ri + 0.5)) / rows]);
    }
  }
  return out;
}

/** Where the buttons sit on a tufted cushion, matching `cushion`'s dimples. */
export function tuftPoints(w: number, h: number, d: number, face: "y" | "z", cols: number, rows: number) {
  const sb = face === "y" ? d / 2 : h / 2;
  return tuftGrid(cols, rows).map(([x, y]) => [x * (w / 2), y * sb] as [number, number]);
}

/** A shape turned on a lathe from a profile of [radius, height] points, bottom to top. */
export function lathe(profile: V2[], seg = 32) {
  const key = `lathe|${seg}|${profile.map(([r, y]) => `${f3(r)}:${f3(y)}`).join(",")}`;
  return cached(key, () => {
    const g = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)),
      seg,
    );
    g.computeVertexNormals();
    weldNormals(g);
    return g;
  });
}

/** Smooths a coarse profile with a Catmull-Rom spline, so lathe shapes have real curves. */
export function smoothProfile(pts: V2[], steps = 6): V2[] {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  return curve.getPoints(Math.max(8, pts.length * steps)).map((v) => [Math.max(0, v.x), v.y] as V2);
}

/** A tapered leg with a small foot and collar, the kind on mid-century sofas and tables. */
export function taperedLeg(h: number, rTop: number, rBot: number, seg = 16) {
  return lathe(
    [
      [0, 0],
      [rBot * 0.9, 0],
      [rBot, 0.006],
      [rBot * 1.02, Math.min(0.02, h * 0.15)],
      [rTop * 0.92, h - 0.012],
      [rTop, h - 0.006],
      [rTop, h],
      [0, h],
    ],
    seg,
  );
}

/** A turned leg with beads and a vase, the kind on Indian chowkis and diwans. */
export function turnedLeg(h: number, r: number) {
  const P: V2[] = [
    [0, 0],
    [r * 0.75, 0],
    [r * 0.8, h * 0.05],
    [r * 1.05, h * 0.12],
    [r * 0.65, h * 0.2],
    [r * 0.6, h * 0.3],
    [r * 1.1, h * 0.45],
    [r * 0.7, h * 0.62],
    [r * 0.95, h * 0.7],
    [r * 0.7, h * 0.78],
    [r * 0.75, h * 0.9],
    [r, h * 0.95],
    [r, h],
  ];
  return lathe([...smoothProfile(P, 4), [0, h]], 14);
}

function roundedRectShape(w: number, d: number, r: number, holeOf?: THREE.Shape) {
  const s = holeOf ?? new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  r = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * A rounded-rectangle slab with eased edges (counter tops, table tops, tub rims). With `wall`,
 * it is a ring: a basin or bathtub seen from above.
 */
export function slab(w: number, d: number, h: number, r: number, wall = 0, bevel = 0.006) {
  const key = `slab|${f3(w)}|${f3(d)}|${f3(h)}|${f3(r)}|${f3(wall)}|${f3(bevel)}`;
  return cached(key, () => {
    const b = Math.min(bevel, h / 2 - 0.0005, wall ? wall / 3 : 1);
    const shape = roundedRectShape(w - b * 2, d - b * 2, Math.max(0.001, r - b));
    if (wall > 0) {
      const hole = new THREE.Path();
      roundedRectShape(w - wall * 2 + b * 2, d - wall * 2 + b * 2, Math.max(0.002, r - wall + b), hole as unknown as THREE.Shape);
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: h - b * 2, bevelEnabled: b > 0.0005, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    g.computeVertexNormals();
    boxUV(g);
    return g;
  });
}

/** A gently curved panel: a chair back or a headboard that wraps around you. */
export function arcPanel(w: number, h: number, t: number, radius: number) {
  const key = `arc|${f3(w)}|${f3(h)}|${f3(t)}|${f3(radius)}`;
  return cached(key, () => {
    const R = Math.max(radius, w / 2 + 0.01);
    const half = Math.asin(w / 2 / R);
    const s = new THREE.Shape();
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const a = -half + (2 * half * i) / n;
      const x = Math.sin(a) * R;
      const z = Math.cos(a) * R - R;
      if (i === 0) s.moveTo(x, z);
      else s.lineTo(x, z);
    }
    for (let i = n; i >= 0; i--) {
      const a = -half + (2 * half * i) / n;
      s.lineTo(Math.sin(a) * (R - t), Math.cos(a) * (R - t) - R);
    }
    const b = Math.min(0.006, t / 3);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    g.computeVertexNormals();
    boxUV(g);
    return g;
  });
}

/** A tube through points, for bent metal (taps, handles, chair frames, lamp arms). */
export function tube(points: [number, number, number][], r: number, seg = 24, radial = 10) {
  const key = `tube|${f3(r)}|${seg}|${radial}|${points.map((p) => p.map(f3).join(":")).join(",")}`;
  return cached(key, () => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2);
    return new THREE.TubeGeometry(curve, seg, r, radial, false);
  });
}

/** A bolster: a long round cushion gathered at both ends. Lies along x. */
export function bolster(len: number, r: number) {
  const key = `bolster|${f3(len)}|${f3(r)}`;
  return cached(key, () => {
    const h = len / 2;
    const P = smoothProfile(
      [
        [0.002, -h],
        [r * 0.55, -h + r * 0.12],
        [r * 0.92, -h + r * 0.45],
        [r, -h + r * 0.9],
        [r, h - r * 0.9],
        [r * 0.92, h - r * 0.45],
        [r * 0.55, h - r * 0.12],
        [0.002, h],
      ],
      5,
    );
    const g = new THREE.LatheGeometry(
      P.map(([x, y]) => new THREE.Vector2(x, y)),
      28,
    );
    g.computeVertexNormals();
    weldNormals(g);
    g.rotateZ(Math.PI / 2);
    boxUV(g);
    return g;
  });
}

/**
 * A duvet or bedspread draped over a mattress: flat and gently quilted on top, then rolling over
 * the sides and the foot and hanging down with soft folds.
 */
export function drape(W: number, D: number, hang: number, seed = 1, quilt = 0.008) {
  const key = `drape|${f3(W)}|${f3(D)}|${f3(hang)}|${seed}|${quilt}`;
  return cached(key, () => {
    const sx = W + hang * 2;
    const sz = D + hang;
    const g = new THREE.PlaneGeometry(sx, sz, 64, 64);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, hang / 2);
    const p = g.attributes.position;
    const r = 0.06;
    const rnd = rng(seed);
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
    const roll = (s: number) => {
      // Fabric length past the edge: first it rolls over the corner, then hangs straight down.
      const arc = r * (Math.PI / 2);
      if (s <= 0) return { out: 0, down: 0 };
      if (s < arc) return { out: r * Math.sin(s / r), down: r * (1 - Math.cos(s / r)) };
      return { out: r, down: r + (s - arc) };
    };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const ex = Math.abs(x) - W / 2;
      const ez = z - D / 2;
      const rx = roll(ex);
      const rz = roll(ez);
      let nx = ex > 0 ? Math.sign(x) * (W / 2 + rx.out) : x;
      let nz = ez > 0 ? D / 2 + rz.out : z;
      let y = -rx.down - rz.down;
      // Hanging folds swing out a little, more towards the hem.
      const hangDepth = Math.max(rx.down, rz.down);
      const fold = Math.sin(z * 9 + ph[0]) * 0.6 + Math.sin(z * 23 + ph[1]) * 0.4;
      const foldF = Math.sin(x * 8 + ph[2]) * 0.6 + Math.sin(x * 19 + ph[0]) * 0.4;
      if (ex > 0) nx += Math.sign(x) * hangDepth * 0.06 * (0.6 + fold * 0.4);
      if (ez > 0) nz += hangDepth * 0.06 * (0.6 + foldF * 0.4);
      // Quilted puffs and a few lazy wrinkles on top.
      if (ex <= 0 && ez <= 0) {
        const q = Math.abs(Math.sin(x * 9) * Math.sin(z * 9));
        const edge = Math.min(1, -ex / 0.08, -ez / 0.08);
        y += (quilt * q + 0.006 * Math.sin(x * 4 + z * 3 + ph[1])) * edge + quilt * 0.6;
      }
      p.setXYZ(i, nx, y, nz);
    }
    g.computeVertexNormals();
    boxUV(g);
    return g;
  });
}

/** One curtain panel: pleated at the rod, falling in soft waves that flare out at the hem. */
export function curtainPanel(w: number, h: number, pleats: number, seed = 1) {
  const key = `curtain|${f3(w)}|${f3(h)}|${pleats}|${seed}`;
  return cached(key, () => {
    const g = new THREE.PlaneGeometry(w, h, pleats * 8, 24);
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    const rnd = rng(seed);
    const ph = rnd() * 6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const fall = 1 - y / h; // 0 at the rod, 1 at the hem
      const k = (x / w + 0.5) * pleats * Math.PI * 2;
      const depth = 0.035 + 0.03 * fall;
      const z = Math.sin(k + ph * fall * 0.6) * depth;
      const flare = x * fall * 0.08;
      p.setXYZ(i, x + flare, y, z);
    }
    g.computeVertexNormals();
    boxUV(g);
    return g;
  });
}

/** A single leaf, bent along its midrib and curled at the tip. */
function leaf(len: number, wid: number, kind: "broad" | "long" | "split", fold: number, curl: number) {
  const s = new THREE.Shape();
  if (kind === "long") {
    s.moveTo(0, 0);
    s.quadraticCurveTo(wid * 0.6, len * 0.4, 0, len);
    s.quadraticCurveTo(-wid * 0.6, len * 0.4, 0, 0);
  } else {
    s.moveTo(0, 0);
    s.bezierCurveTo(wid * 0.7, len * 0.05, wid * 0.65, len * 0.75, 0, len);
    s.bezierCurveTo(-wid * 0.65, len * 0.75, -wid * 0.7, len * 0.05, 0, 0);
  }
  if (kind === "split") {
    // Monstera-style slits cut in from the edge.
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const y0 = len * (0.25 + j * 0.2);
        const hole = new THREE.Path();
        hole.moveTo(side * wid * 0.12, y0);
        hole.lineTo(side * wid * 0.42, y0 + len * 0.05);
        hole.lineTo(side * wid * 0.4, y0 + len * 0.08);
        hole.lineTo(side * wid * 0.12, y0 + len * 0.025);
        s.holes.push(hole);
      }
  }
  const g = new THREE.ShapeGeometry(s, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const t = y / len;
    const z = Math.abs(x) * fold - curl * t * t * len;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

export type PlantKind = "broad" | "long" | "split";

/**
 * A whole potted plant's foliage as two merged meshes (leaves and stems), so a plant is two
 * draw calls however many leaves it has.
 */
export function foliage(W: number, H: number, potTop: number, seed: number, kind: PlantKind) {
  const key = `foliage|${f3(W)}|${f3(H)}|${f3(potTop)}|${seed}|${kind}`;
  const make = () => {
    const rnd = rng(seed);
    const leaves: THREE.BufferGeometry[] = [];
    const stems: THREE.BufferGeometry[] = [];
    const count = kind === "long" ? 26 : kind === "split" ? 11 : 22;
    const top = H - potTop;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 * 2.618 + rnd() * 0.5;
      const reach = (0.25 + rnd() * 0.75) * W * 0.5;
      const height = kind === "long" ? top * (0.15 + rnd() * 0.25) : top * (0.35 + rnd() * 0.6);
      const base = new THREE.Vector3(Math.cos(ang) * 0.02, potTop, Math.sin(ang) * 0.02);
      const tip = new THREE.Vector3(Math.cos(ang) * reach * 0.7, potTop + height, Math.sin(ang) * reach * 0.7);
      const mid = base.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, height * 0.12, 0));
      if (kind !== "long") {
        const curve = new THREE.QuadraticBezierCurve3(base, mid, tip);
        stems.push(new THREE.TubeGeometry(curve, 6, kind === "split" ? 0.007 : 0.004, 5, false));
      }
      const len = kind === "long" ? top * (0.55 + rnd() * 0.45) : kind === "split" ? W * (0.32 + rnd() * 0.14) : W * (0.12 + rnd() * 0.08);
      const wid = kind === "long" ? len * 0.09 : kind === "split" ? len * 0.85 : len * 0.55;
      const g = leaf(len, wid, kind, kind === "long" ? 0.25 : 0.35, kind === "long" ? 0.5 + rnd() * 0.4 : 0.2 + rnd() * 0.25);
      // Point the leaf outwards and tilt it towards the light.
      const m = new THREE.Matrix4();
      const pitch = kind === "long" ? -0.15 - rnd() * 0.35 : -0.7 - rnd() * 0.6;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, -ang + Math.PI / 2, (rnd() - 0.5) * 0.4, "YXZ"));
      m.compose(kind === "long" ? base : tip, q, new THREE.Vector3(1, 1, 1));
      // Leaf geometry grows along +y; lay it out along the stem direction.
      const lay = new THREE.Matrix4().makeRotationX(kind === "long" ? -0.1 : -Math.PI / 2 + 0.5);
      g.applyMatrix4(lay);
      g.applyMatrix4(m);
      leaves.push(g);
      // Bushy plants get small clusters of extra leaves along the stem.
      if (kind === "broad")
        for (let j = 0; j < 2; j++) {
          const at = base.clone().lerp(tip, 0.45 + j * 0.25);
          const g2 = leaf(len * 0.8, wid * 0.8, kind, 0.35, 0.25);
          const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6 - rnd() * 0.6, -ang + Math.PI / 2 + (j ? 1 : -1) * (0.8 + rnd() * 0.5), 0, "YXZ"));
          g2.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.5));
          g2.applyMatrix4(new THREE.Matrix4().compose(at, q2, new THREE.Vector3(1, 1, 1)));
          leaves.push(g2);
        }
    }
    const strip = (gs: THREE.BufferGeometry[]) => gs.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => {
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
      return g;
    });
    const L = mergeGeometries(strip(leaves))!;
    const S = stems.length ? mergeGeometries(strip(stems))! : new THREE.BufferGeometry();
    return { L, S };
  };
  const lk = `${key}|L`;
  if (!cache.has(lk)) {
    const { L, S } = make();
    L.computeBoundingSphere();
    S.computeBoundingSphere();
    cache.set(lk, L);
    cache.set(`${key}|S`, S);
  }
  return { leaves: cache.get(lk)!, stems: cache.get(`${key}|S`)! };
}

/** A chain of interlocking oval links, hanging along -y from the origin. */
export function chain(len: number, link = 0.03, wire = 0.004) {
  const key = `chain|${f3(len)}|${f3(link)}|${f3(wire)}`;
  return cached(key, () => {
    const n = Math.max(2, Math.floor(len / (link * 0.72)));
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const t = new THREE.TorusGeometry(link / 2, wire, 5, 10);
      t.scale(0.62, 1, 1);
      if (i % 2) t.rotateY(Math.PI / 2);
      t.translate(0, -i * link * 0.72 - link / 2, 0);
      parts.push(t.toNonIndexed());
    }
    parts.forEach((g) => g.deleteAttribute("uv"));
    return mergeGeometries(parts)!;
  });
}

/** A fan blade or paddle: a thin slab tapering from root to a rounded tip. */
export function blade(len: number, rootW: number, tipW: number, t = 0.008) {
  const key = `blade|${f3(len)}|${f3(rootW)}|${f3(tipW)}|${f3(t)}`;
  return cached(key, () => {
    const s = new THREE.Shape();
    s.moveTo(0, -rootW / 2);
    s.lineTo(len - tipW / 2, -tipW / 2);
    s.absarc(len - tipW / 2, 0, tipW / 2, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(0, rootW / 2);
    s.lineTo(0, -rootW / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t / 3, bevelSize: t / 3, bevelSegments: 2, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    boxUV(g);
    return g;
  });
}
