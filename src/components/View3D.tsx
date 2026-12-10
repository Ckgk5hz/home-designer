"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { AdaptiveDpr, ContactShadows, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { WALL_HEIGHT, WALL_THICKNESS } from "@/lib/catalog";
import { wallGaps, wallLength, wallLine, wallPieces, wallStart } from "@/lib/geometry";
import { useStore } from "@/lib/store";
import { useFloorTexture, useWallTexture, worldBox, worldPlane } from "@/lib/useFinishTexture";
import type { Item, Opening, Room, WallSide } from "@/lib/types";
import { ItemModel } from "./Models";
import { useImageTexture } from "@/lib/useImageTexture";
import { LAMP_IDS } from "@/lib/daylight";
import { useLit } from "@/lib/useLit";
import WalkControls from "./WalkControls";
import { PostEffects, SceneLighting, type Bounds } from "./Rendering";
import { QUALITY } from "@/lib/quality";

const SIDES: WallSide[] = ["n", "s", "e", "w"];
const INWARD: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };
const OUTWARD: Record<WallSide, [number, number]> = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const CUT_HEIGHT = 1.1;

/** "auto" lowers only the walls between the camera and the room, like a dollhouse. */
type WallMode = "full" | "cut" | "auto";

/** World position (x, z) of a point given along/across wall coordinates. */
function wp(room: Room, wall: WallSide, along: number, across: number): [number, number] {
  const c = wallLine(room, wall) + across * INWARD[wall];
  return wall === "n" || wall === "s" ? [along, c] : [c, along];
}

function useWallGeometries(room: Room, rooms: Room[], height: number, unit: number) {
  return useMemo(() => {
    const t = WALL_THICKNESS / 2;
    const bySide = {} as Record<WallSide, { geom: THREE.BoxGeometry; pos: [number, number, number] }[]>;
    for (const side of SIDES) {
      bySide[side] = [];
      const start = wallStart(room, side);
      const pieces = wallPieces(start, start + wallLength(room, side), wallGaps(room, side, rooms), WALL_HEIGHT);
      for (const p of pieces) {
        const y0 = p.y0;
        const y1 = Math.min(p.y1, height);
        if (y1 - y0 < 0.01) continue;
        const [cx, cz] = wp(room, side, (p.a + p.b) / 2, t);
        const len = p.b - p.a;
        const horizontal = side === "n" || side === "s";
        const size: [number, number, number] = horizontal ? [len, y1 - y0, t * 2] : [t * 2, y1 - y0, len];
        const pos: [number, number, number] = [cx, (y0 + y1) / 2, cz];
        bySide[side].push({ geom: worldBox(size, pos, unit), pos });
      }
    }
    return bySide;
  }, [room, rooms, height, unit]);
}

function Walls({ room, rooms, mode, highlight }: { room: Room; rooms: Room[]; mode: WallMode; highlight: boolean }) {
  const painted = useWallTexture(room.wall);
  const wallpaper = useImageTexture(room.wall.pattern === "image" ? room.wall.imageId : undefined, true);
  const map = wallpaper ?? painted.map;
  const unit = wallpaper ? 0.6 * room.wall.scale : painted.unit;
  const full = useWallGeometries(room, rooms, WALL_HEIGHT, unit);
  const cut = useWallGeometries(room, rooms, CUT_HEIGHT, unit);
  const fullRefs = useRef<Partial<Record<WallSide, THREE.Group | null>>>({});
  const cutRefs = useRef<Partial<Record<WallSide, THREE.Group | null>>>({});

  useFrame(({ camera }) => {
    for (const side of SIDES) {
      let low = mode === "cut";
      if (mode === "auto") {
        const [nx, nz] = OUTWARD[side];
        const line = wallLine(room, side);
        // Lower the wall when the camera is on its outer side.
        const d = side === "n" || side === "s" ? (camera.position.z - line) * nz : (camera.position.x - line) * nx;
        low = d > 0;
      }
      const f = fullRefs.current[side];
      const c = cutRefs.current[side];
      if (f) f.visible = !low;
      if (c) c.visible = low;
    }
  });

  const material = (
    <meshStandardMaterial
      key={map.uuid}
      map={map}
      bumpMap={room.wall.pattern === "brick" || room.wall.pattern === "panelling" ? map : null}
      bumpScale={room.wall.pattern === "brick" ? 3 : 1.5}
      roughness={room.wall.pattern === "panelling" ? 0.55 : room.wall.pattern === "brick" ? 0.95 : 0.88}
      emissive={highlight ? "#e0703a" : "#000000"}
      emissiveIntensity={highlight ? 0.08 : 0}
    />
  );

  return (
    <group>
      {SIDES.map((side) => (
        <group key={side}>
          <group ref={(g) => void (fullRefs.current[side] = g)} visible={mode === "full"}>
            {full[side].map((g, i) => (
              <mesh key={i} geometry={g.geom} position={g.pos} castShadow receiveShadow>
                {material}
              </mesh>
            ))}
          </group>
          <group ref={(g) => void (cutRefs.current[side] = g)} visible={mode === "cut"}>
            {cut[side].map((g, i) => (
              <mesh key={i} geometry={g.geom} position={g.pos} castShadow receiveShadow>
                {material}
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

const FRAME = "#f1ede6";
const frameMat = new THREE.MeshPhysicalMaterial({ color: FRAME, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: "#dbeef7",
  transparent: true,
  opacity: 0.16,
  roughness: 0.02,
  ior: 1.5,
  specularIntensity: 1,
  depthWrite: false,
});
const leafMat = new THREE.MeshPhysicalMaterial({ color: "#8a5a3b", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
const leafPanelMat = new THREE.MeshPhysicalMaterial({ color: "#7a4e33", roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 });
const brassMat = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 1, roughness: 0.25 });

function Bx({ p, s, m, cast = true }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material; cast?: boolean }) {
  return (
    <mesh position={p} castShadow={cast} receiveShadow material={m}>
      <boxGeometry args={s} />
    </mesh>
  );
}

/** Door and window joinery: frames, glazing bars, sills, casings, a panelled leaf with a handle. */
function OpeningMesh({ room, o, low }: { room: Room; o: Opening; low: boolean }) {
  const T = WALL_THICKNESS;
  const horizontal = o.wall === "n" || o.wall === "s";
  const [ux, uz] = horizontal ? [1, 0] : [0, 1];
  const [nx, nz] = horizontal ? [0, INWARD[o.wall]] : [INWARD[o.wall], 0];
  // Local frame: x along the wall, z pointing into the room, origin at the opening's centre in the wall.
  const theta = Math.atan2(nx, nz);
  const lx: [number, number] = [Math.cos(theta), -Math.sin(theta)];
  const sign = lx[0] * ux + lx[1] * uz >= 0 ? 1 : -1;
  const mid = wallStart(room, o.wall) + o.offset + o.width / 2;
  const [cx, cz] = wp(room, o.wall, mid, T / 2);
  const W = o.width;
  const maxH = low ? CUT_HEIGHT : WALL_HEIGHT;
  const f = 0.05;

  if (o.kind === "window") {
    const y0 = o.sill;
    const y1 = Math.min(o.sill + o.height, maxH);
    if (y1 <= y0) return null;
    const H = y1 - y0;
    const cut = y1 < o.sill + o.height;
    const panes = W > 1.4 ? 3 : W > 0.7 ? 2 : 1;
    return (
      <group position={[cx, 0, cz]} rotation={[0, theta, 0]}>
        {/* Frame */}
        <Bx p={[-W / 2 + f / 2, y0 + H / 2, 0]} s={[f, H, T * 0.6]} m={frameMat} />
        <Bx p={[W / 2 - f / 2, y0 + H / 2, 0]} s={[f, H, T * 0.6]} m={frameMat} />
        <Bx p={[0, y0 + f / 2, 0]} s={[W, f, T * 0.6]} m={frameMat} />
        {!cut && <Bx p={[0, y1 - f / 2, 0]} s={[W, f, T * 0.6]} m={frameMat} />}
        {Array.from({ length: panes - 1 }).map((_, i) => (
          <Bx key={i} p={[-W / 2 + (W / panes) * (i + 1), y0 + H / 2, 0]} s={[0.035, H, T * 0.4]} m={frameMat} />
        ))}
        {!cut && H > 1 && <Bx p={[0, y1 - H * 0.28, 0]} s={[W, 0.03, T * 0.4]} m={frameMat} />}
        {/* Glass */}
        <mesh position={[0, y0 + H / 2, 0]} material={glassMat}>
          <boxGeometry args={[W - f, H - f, 0.01]} />
        </mesh>
        {/* Sill inside, and a drip ledge outside */}
        <Bx p={[0, y0 - 0.015, T / 2 + 0.03]} s={[W + 0.12, 0.03, 0.08]} m={frameMat} />
        <Bx p={[0, y0 - 0.02, -T / 2 - 0.02]} s={[W + 0.08, 0.04, 0.05]} m={frameMat} />
      </group>
    );
  }

  const H = Math.min(o.height, maxH);
  const cut = H < o.height;
  const casing = 0.07;
  const casings = (
    <>
      {[1, -1].map((face) => (
        <group key={face} position={[0, 0, face * (T / 2 + 0.008)]}>
          <Bx p={[-W / 2 - casing / 2, H / 2, 0]} s={[casing, H, 0.016]} m={frameMat} />
          <Bx p={[W / 2 + casing / 2, H / 2, 0]} s={[casing, H, 0.016]} m={frameMat} />
          {!cut && <Bx p={[0, H + casing / 2, 0]} s={[W + casing * 2, casing, 0.016]} m={frameMat} />}
        </group>
      ))}
      {/* Jambs lining the opening */}
      <Bx p={[-W / 2 + 0.01, H / 2, 0]} s={[0.02, H, T]} m={frameMat} cast={false} />
      <Bx p={[W / 2 - 0.01, H / 2, 0]} s={[0.02, H, T]} m={frameMat} cast={false} />
      {!cut && <Bx p={[0, H - 0.01, 0]} s={[W, 0.02, T]} m={frameMat} cast={false} />}
    </>
  );
  if (o.kind !== "door") return <group position={[cx, 0, cz]} rotation={[0, theta, 0]}>{casings}</group>;

  // Leaf hinged at the plan's near end, swung 70 degrees into the room.
  const angle = (70 * Math.PI) / 180;
  const lw = W - 0.04;
  const lh = Math.min(o.height - 0.02, maxH);
  const panelH = (lh - 0.3) / 2;
  return (
    <group position={[cx, 0, cz]} rotation={[0, theta, 0]}>
      {casings}
      <group scale={[sign, 1, 1]}>
        <group position={[-W / 2 + 0.02, 0, T / 2 - 0.02]} rotation={[0, -angle, 0]}>
          <Bx p={[lw / 2, lh / 2, 0]} s={[lw, lh, 0.04]} m={leafMat} />
          {lh > 1.2 &&
            [0, 1].map((i) => (
              <group key={i}>
                <Bx p={[lw / 2, 0.12 + panelH / 2 + i * (panelH + 0.08), 0.022]} s={[lw - 0.2, panelH, 0.006]} m={leafPanelMat} cast={false} />
                <Bx p={[lw / 2, 0.12 + panelH / 2 + i * (panelH + 0.08), -0.022]} s={[lw - 0.2, panelH, 0.006]} m={leafPanelMat} cast={false} />
              </group>
            ))}
          {lh > 1 &&
            [1, -1].map((side) => (
              <group key={side} position={[lw - 0.08, 1.0, side * 0.03]}>
                <mesh material={brassMat} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.025, 0.025, 0.012, 20]} />
                </mesh>
                <mesh material={brassMat} position={[-0.055, 0, side * 0.03]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.009, 0.009, 0.12, 12]} />
                </mesh>
              </group>
            ))}
        </group>
      </group>
    </group>
  );
}

let lawnTex: THREE.CanvasTexture | null = null;
/** Short grass: speckled greens, tiled across the garden. */
function lawnTexture() {
  if (lawnTex) return lawnTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#7d8c62";
  g.fillRect(0, 0, 256, 256);
  let seed = 3;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 9000; i++) {
    const l = 0.75 + r() * 0.5;
    g.fillStyle = `rgb(${Math.round(112 * l)},${Math.round(128 * l)},${Math.round(88 * l)})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 1.5, 2 + r() * 3);
  }
  lawnTex = new THREE.CanvasTexture(c);
  lawnTex.colorSpace = THREE.SRGBColorSpace;
  lawnTex.wrapS = lawnTex.wrapT = THREE.RepeatWrapping;
  lawnTex.repeat.set(90, 90);
  lawnTex.anisotropy = 8;
  return lawnTex;
}

/** A lawn around the home and a pale stone plinth under it, so the flat sits somewhere. */
function Grounds({ rooms, bounds }: { rooms: Room[]; bounds: Bounds }) {
  const plinth = useMemo(() => {
    if (!rooms.length) return null;
    const x0 = Math.min(...rooms.map((r) => r.x)) - 0.6;
    const z0 = Math.min(...rooms.map((r) => r.y)) - 0.6;
    const x1 = Math.max(...rooms.map((r) => r.x + r.w)) + 0.6;
    const z1 = Math.max(...rooms.map((r) => r.y + r.d)) + 0.6;
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }, [rooms]);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.cx, -0.06, bounds.cz]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial map={lawnTexture()} roughness={1} />
      </mesh>
      {plinth && (
        <mesh position={[plinth.cx, -0.03, plinth.cz]} receiveShadow>
          <boxGeometry args={[plinth.w, 0.06, plinth.d]} />
          <meshStandardMaterial color="#d9d2c5" roughness={0.9} />
        </mesh>
      )}
    </>
  );
}

/** Painted skirting boards along the bottom of every wall, inside the room. */
function Skirting({ room, rooms }: { room: Room; rooms: Room[] }) {
  const pieces = useMemo(() => {
    const out: { pos: [number, number, number]; size: [number, number, number] }[] = [];
    for (const side of SIDES) {
      const start = wallStart(room, side);
      for (const p of wallPieces(start, start + wallLength(room, side), wallGaps(room, side, rooms), WALL_HEIGHT)) {
        if (p.y0 > 0.001 || p.b - p.a < 0.05) continue;
        const [x, z] = wp(room, side, (p.a + p.b) / 2, WALL_THICKNESS + 0.006);
        const len = p.b - p.a;
        out.push({ pos: [x, 0.045, z], size: side === "n" || side === "s" ? [len, 0.09, 0.012] : [0.012, 0.09, len] });
      }
    }
    return out;
  }, [room, rooms]);
  return (
    <>
      {pieces.map((p, i) => (
        <mesh key={i} position={p.pos} material={frameMat} receiveShadow>
          <boxGeometry args={p.size} />
        </mesh>
      ))}
    </>
  );
}

function Floor({ room, onSelect }: { room: Room; onSelect?: () => void }) {
  const { map, unit } = useFloorTexture(room.floor);
  const geom = useMemo(() => worldPlane(room.w, room.d, room.x, room.y, unit), [room.w, room.d, room.x, room.y, unit]);
  const mat = room.floor.material;
  const rough = room.floor.material === "marble" ? 0.25 : room.floor.material === "tile" ? 0.45 : room.floor.material === "carpet" ? 1 : 0.7;
  return (
    <mesh
      geometry={geom}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[room.x + room.w / 2, 0.005, room.y + room.d / 2]}
      receiveShadow
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect();
      }}
    >
      <meshPhysicalMaterial
        key={map.uuid}
        map={map}
        roughness={rough}
        metalness={0}
        bumpMap={mat === "marble" || mat === "concrete" ? null : map}
        bumpScale={mat === "carpet" ? 2.5 : mat === "tile" ? 1.5 : 0.8}
        clearcoat={mat === "marble" ? 0.9 : mat === "tile" ? 0.5 : mat === "wood" ? 0.3 : mat === "terrazzo" ? 0.6 : 0}
        clearcoatRoughness={mat === "wood" ? 0.3 : 0.08}
        sheen={mat === "carpet" ? 0.6 : 0}
        sheenRoughness={0.8}
      />
    </mesh>
  );
}


function overviewPose(b: Bounds) {
  return {
    pos: new THREE.Vector3(b.cx + b.size * 0.6, b.size * 0.9, b.cz + b.size * 1.0),
    target: new THREE.Vector3(b.cx, 0, b.cz),
  };
}

function roomPose(r: Room) {
  const span = Math.max(r.w, r.d);
  const dist = span * 1.5 + 3;
  return {
    pos: new THREE.Vector3(r.x + r.w / 2 + dist * 0.55, dist * 0.95, r.y + r.d / 2 + dist * 0.75),
    target: new THREE.Vector3(r.x + r.w / 2, 0.6, r.y + r.d / 2),
  };
}

/** Flies the camera to the focused room, or back to the whole home. */
function CameraRig({ focus, bounds }: { focus: Room | null; bounds: Bounds }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const focusId = focus?.id ?? null;

  useEffect(() => {
    // Re-aim only when the focused room changes, not on every edit.
    const room = focusId ? useStore.getState().rooms.find((r) => r.id === focusId) : null;
    goal.current = room ? roomPose(room) : overviewPose(bounds);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => (goal.current = null);
    controls.addEventListener("start", stop);
    return () => void controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, dt) => {
    const g = goal.current;
    if (!g || !controls) return;
    // Rendering is on demand; ask for the next frame until the camera arrives.
    invalidate();
    const k = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(g.pos, k);
    controls.target.lerp(g.target, k);
    controls.update();
    if (camera.position.distanceTo(g.pos) < 0.02 && controls.target.distanceTo(g.target) < 0.02) goal.current = null;
  });
  return null;
}

function Items({ locked = false }: { locked?: boolean }) {
  const items = useStore((s) => s.items);
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const moveItem = useStore((s) => s.moveItem);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const drag = useRef<{ id: string; ox: number; oz: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const end = () => {
    drag.current = null;
    setDragging(false);
    if (controls) controls.enabled = true;
  };

  return (
    <group>
      {items.map((it) => (
        <group
          key={it.id}
          position={[it.x, it.elevation, it.y]}
          rotation={[0, (-it.rot * Math.PI) / 180, 0]}
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            if (locked) return;
            e.stopPropagation();
            select({ kind: "item", itemId: it.id });
            drag.current = { id: it.id, ox: e.point.x - it.x, oz: e.point.z - it.y };
            setDragging(true);
            if (controls) controls.enabled = false;
          }}
        >
          <ItemModel it={it} />
          {!locked && selection?.kind === "item" && selection.itemId === it.id && <SelectionBox it={it} />}
        </group>
      ))}
      {dragging && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            const d = drag.current;
            if (!d) return;
            e.stopPropagation();
            moveItem(d.id, e.point.x - d.ox, e.point.z - d.oz);
          }}
          onPointerUp={end}
          onPointerLeave={end}
        >
          <planeGeometry args={[400, 400]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function SelectionBox({ it }: { it: Item }) {
  const geom = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(it.w + 0.04, Math.max(it.h, 0.02) + 0.04, it.d + 0.04)), [it.w, it.h, it.d]);
  return (
    <lineSegments geometry={geom} position={[0, Math.max(it.h, 0.02) / 2, 0]}>
      <lineBasicMaterial color="#e0703a" />
    </lineSegments>
  );
}

/** Warm light from every lamp, plus a ceiling light in each room, once it's dark or lights are switched on. */
function Lamps({ rooms }: { rooms: Room[] }) {
  const lit = useLit();
  const items = useStore((s) => s.items);
  if (!lit) return null;
  const lamps = items.filter((it) => LAMP_IDS.includes(it.defId));
  return (
    <>
      {rooms.map((r) => (
        <pointLight
          key={r.id}
          position={[r.x + r.w / 2, WALL_HEIGHT - 0.25, r.y + r.d / 2]}
          color="#ffe2b8"
          intensity={Math.min(14, 3 + r.w * r.d * 0.45)}
          distance={Math.max(r.w, r.d) * 1.6}
          decay={1.4}
        />
      ))}
      {lamps.map((it) => (
        <pointLight
          key={it.id}
          position={[it.x, it.elevation + (it.defId === "pendant" || it.defId === "rattanpendant" ? -0.1 : it.defId === "arclamp" ? it.h * 0.9 : it.h * 0.6), it.y]}
          color="#ffc978"
          intensity={it.defId === "tablelamp" ? 3 : 5}
          distance={5}
          decay={1.6}
        />
      ))}
    </>
  );
}

/** Ceilings, shown only when walking around inside, so daylight comes in through the windows. */
function Ceiling({ room }: { room: Room }) {
  return (
    <mesh position={[room.x + room.w / 2, WALL_HEIGHT + 0.04, room.y + room.d / 2]} castShadow receiveShadow>
      <boxGeometry args={[room.w, 0.08, room.d]} />
      <meshStandardMaterial color="#f4f1ec" roughness={0.95} />
    </mesh>
  );
}

export default function View3D() {
  const rooms = useStore((s) => s.rooms);
  const cutaway = useStore((s) => s.cutaway);
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const walk = useStore((s) => s.view === "walk");
  const q = QUALITY[useStore((s) => s.quality)];
  const [dpr, setDpr] = useState(q.dpr[1]);
  const [lost, setLost] = useState(false);
  useEffect(() => setDpr(q.dpr[1]), [q]);
  const focusRoomId = selection && selection.kind !== "item" ? selection.roomId : null;
  const focus = rooms.find((r) => r.id === focusRoomId) ?? null;

  const bounds = useMemo<Bounds>(() => {
    if (!rooms.length) return { cx: 0, cz: 0, size: 10 };
    const minX = Math.min(...rooms.map((r) => r.x));
    const minZ = Math.min(...rooms.map((r) => r.y));
    const maxX = Math.max(...rooms.map((r) => r.x + r.w));
    const maxZ = Math.max(...rooms.map((r) => r.y + r.d));
    return { cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, size: Math.max(maxX - minX, maxZ - minZ, 6) };
    // Only reframe when rooms are added or removed, so edits don't jump the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms.length]);

  const walkStart = focus ?? rooms.find((r) => r.type === "living") ?? rooms[0] ?? null;
  const start = useMemo(() => (focus ? roomPose(focus) : overviewPose(bounds)), []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
    <Canvas
      frameloop="demand"
      shadows={q.softShadows ? true : "soft"}
      dpr={dpr}
      performance={{ min: 0.5, max: 1, debounce: 250 }}
      camera={{ position: start.pos.toArray(), fov: 45, near: 0.05, far: 300 }}
      onPointerMissed={() => !walk && select(null)}
      gl={{ antialias: !q.post, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        el.addEventListener("webglcontextlost", (e) => {
          // Let the browser restore the context instead of failing for good.
          e.preventDefault();
          setLost(true);
        });
        el.addEventListener("webglcontextrestored", () => setLost(false));
      }}
    >
      {/* Measure real frame times and trade resolution for smoothness on slower GPUs. */}
      <PerformanceMonitor
        onChange={({ factor }) => setDpr(Math.round((q.dpr[0] + (q.dpr[1] - q.dpr[0]) * factor) * 10) / 10)}
        flipflops={3}
        onFallback={() => setDpr(q.dpr[0])}
      />
      {/* Drop resolution while the camera moves, restore it when still. */}
      <AdaptiveDpr />
      <SceneLighting bounds={bounds} indoors={walk} />
      <Lamps rooms={rooms} />
      <Grounds rooms={rooms} bounds={bounds} />
      {!walk && q.contactShadows && <ContactShadows position={[bounds.cx, 0, bounds.cz]} scale={bounds.size * 2} opacity={0.25} blur={2} />}

      {rooms.map((r) => {
        const focused = focus?.id === r.id;
        const mode: WallMode = walk ? "full" : focus ? (focused ? "auto" : "cut") : cutaway ? "cut" : "full";
        return (
          <group key={r.id}>
            <Floor room={r} onSelect={walk ? undefined : () => select({ kind: "room", roomId: r.id })} />
            <Walls room={r} rooms={rooms} mode={mode} highlight={false} />
            {r.openings.map((o) => (
              <OpeningMesh key={o.id} room={r} o={o} low={mode === "cut"} />
            ))}
            <Skirting room={r} rooms={rooms} />
            {walk && <Ceiling room={r} />}
          </group>
        );
      })}

      <Items locked={walk} />

      <PostEffects walk={walk} />

      {walk ? (
        <WalkControls key="walk" rooms={rooms} start={walkStart} />
      ) : (
        <>
          <OrbitControls target={start.target} maxPolarAngle={Math.PI / 2.1} minDistance={1.5} maxDistance={60} makeDefault regress />
          <CameraRig focus={focus} bounds={bounds} />
        </>
      )}
    </Canvas>
    {lost && (
      <div className="absolute inset-0 flex items-center justify-center bg-stone-900/40 text-sm text-white">
        The graphics card reset. Restoring the 3D view…
      </div>
    )}
    </>
  );
}
