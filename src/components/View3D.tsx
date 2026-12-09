"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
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
import { daylight, LAMP_IDS } from "@/lib/daylight";
import { useLit } from "@/lib/useLit";
import WalkControls from "./WalkControls";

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
      roughness={room.wall.pattern === "panelling" ? 0.6 : 0.92}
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

function OpeningMesh({ room, o, low }: { room: Room; o: Opening; low: boolean }) {
  const a = wallStart(room, o.wall) + o.offset;
  const horizontal = o.wall === "n" || o.wall === "s";
  const t = WALL_THICKNESS / 2;
  const maxH = low ? CUT_HEIGHT : WALL_HEIGHT;
  if (o.kind === "window") {
    const top = Math.min(o.sill + o.height, maxH);
    if (top <= o.sill) return null;
    const [cx, cz] = wp(room, o.wall, a + o.width / 2, t);
    return (
      <mesh position={[cx, (o.sill + top) / 2, cz]}>
        <boxGeometry args={horizontal ? [o.width, top - o.sill, 0.02] : [0.02, top - o.sill, o.width]} />
        <meshPhysicalMaterial color="#bfe3f7" transparent opacity={0.35} roughness={0.05} />
      </mesh>
    );
  }
  if (o.kind === "door") {
    // Door leaf hinged at the near end, swung 70 degrees into the room.
    const angle = (70 * Math.PI) / 180;
    const [hx, hz] = wp(room, o.wall, a, t * 2);
    const [ux, uz] = horizontal ? [1, 0] : [0, 1];
    const [nx, nz] = horizontal ? [0, INWARD[o.wall]] : [INWARD[o.wall], 0];
    const dx = Math.cos(angle) * ux + Math.sin(angle) * nx;
    const dz = Math.cos(angle) * uz + Math.sin(angle) * nz;
    const h = Math.min(o.height, maxH);
    return (
      <mesh position={[hx + (dx * o.width) / 2, h / 2, hz + (dz * o.width) / 2]} rotation={[0, -Math.atan2(dz, dx), 0]} castShadow>
        <boxGeometry args={[o.width, h, 0.04]} />
        <meshStandardMaterial color="#8a5a3b" roughness={0.6} />
      </mesh>
    );
  }
  return null;
}

function Floor({ room, onSelect }: { room: Room; onSelect?: () => void }) {
  const { map, unit } = useFloorTexture(room.floor);
  const geom = useMemo(() => worldPlane(room.w, room.d, room.x, room.y, unit), [room.w, room.d, room.x, room.y, unit]);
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
      <meshStandardMaterial map={map} roughness={rough} metalness={0} />
    </mesh>
  );
}

interface Bounds {
  cx: number;
  cz: number;
  size: number;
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
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const focusId = focus?.id ?? null;

  useEffect(() => {
    // Re-aim only when the focused room changes, not on every edit.
    const room = focusId ? useStore.getState().rooms.find((r) => r.id === focusId) : null;
    goal.current = room ? roomPose(room) : overviewPose(bounds);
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

/** Sun, sky and ambient light for the chosen time of day. */
function Sunlight({ bounds, indoors }: { bounds: Bounds; indoors: boolean }) {
  const hour = useStore((s) => s.hour);
  const d = useMemo(() => daylight(hour), [hour]);
  const target = useMemo(() => new THREE.Object3D(), []);
  const sunPos = d.sunDir.clone().multiplyScalar(30).add(new THREE.Vector3(bounds.cx, 0, bounds.cz));
  const half = Math.max(12, bounds.size);
  return (
    <>
      <color attach="background" args={[d.sky]} />
      <hemisphereLight args={[d.sky.clone().lerp(new THREE.Color("#ffffff"), 0.6), d.ground, d.ambient * (indoors ? 1.6 : 1)]} />
      <primitive object={target} position={[bounds.cx, 0, bounds.cz]} />
      {d.sunIntensity > 0 && (
        <directionalLight
          position={sunPos.toArray()}
          target={target}
          color={d.sunColor}
          intensity={d.sunIntensity}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-half}
          shadow-camera-right={half}
          shadow-camera-top={half}
          shadow-camera-bottom={-half}
          shadow-camera-near={1}
          shadow-camera-far={80}
          shadow-bias={-0.0005}
        />
      )}
    </>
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
          position={[it.x, it.elevation + (it.defId === "pendant" ? -0.1 : it.h * 0.82), it.y]}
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
    <Canvas
      shadows
      camera={{ position: start.pos.toArray(), fov: 45 }}
      onPointerMissed={() => !walk && select(null)}
      gl={{ preserveDrawingBuffer: true }}
    >
      <Sunlight bounds={bounds} indoors={walk} />
      <Lamps rooms={rooms} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.cx, -0.01, bounds.cz]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#e4ddd2" />
      </mesh>
      {!walk && <ContactShadows position={[bounds.cx, 0, bounds.cz]} scale={bounds.size * 2} opacity={0.25} blur={2} />}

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
            {walk && <Ceiling room={r} />}
          </group>
        );
      })}

      <Items locked={walk} />

      {walk ? (
        <WalkControls key="walk" rooms={rooms} start={walkStart} />
      ) : (
        <>
          <OrbitControls target={start.target} maxPolarAngle={Math.PI / 2.1} minDistance={1.5} maxDistance={60} makeDefault />
          <CameraRig focus={focus} bounds={bounds} />
        </>
      )}
    </Canvas>
  );
}
