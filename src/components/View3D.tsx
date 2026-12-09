"use client";

import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { useMemo } from "react";
import { WALL_HEIGHT, WALL_THICKNESS } from "@/lib/catalog";
import { wallGaps, wallLength, wallLine, wallPieces, wallStart } from "@/lib/geometry";
import { useStore } from "@/lib/store";
import type { Opening, Room, WallSide } from "@/lib/types";

const SIDES: WallSide[] = ["n", "s", "e", "w"];
const INWARD: Record<WallSide, number> = { n: 1, s: -1, w: 1, e: -1 };
const CUT_HEIGHT = 1.1;

/** World position (x, z) of a point given along/across wall coordinates. */
function wp(room: Room, wall: WallSide, along: number, across: number): [number, number] {
  const c = wallLine(room, wall) + across * INWARD[wall];
  return wall === "n" || wall === "s" ? [along, c] : [c, along];
}

function Walls({ room, rooms, cutaway, selected }: { room: Room; rooms: Room[]; cutaway: boolean; selected: boolean }) {
  const height = cutaway ? CUT_HEIGHT : WALL_HEIGHT;
  const t = WALL_THICKNESS / 2;
  const boxes = useMemo(() => {
    const out: { pos: [number, number, number]; size: [number, number, number]; key: string }[] = [];
    for (const side of SIDES) {
      const start = wallStart(room, side);
      const pieces = wallPieces(start, start + wallLength(room, side), wallGaps(room, side, rooms), WALL_HEIGHT);
      pieces.forEach((p, i) => {
        const y0 = p.y0;
        const y1 = Math.min(p.y1, height);
        if (y1 - y0 < 0.01) return;
        const [cx, cz] = wp(room, side, (p.a + p.b) / 2, t / 1);
        const len = p.b - p.a;
        const horizontal = side === "n" || side === "s";
        out.push({
          key: `${side}-${i}`,
          pos: [cx, (y0 + y1) / 2, cz],
          size: horizontal ? [len, y1 - y0, t * 2] : [t * 2, y1 - y0, len],
        });
      });
    }
    return out;
  }, [room, rooms, height, t]);

  return (
    <group>
      {boxes.map((b) => (
        <mesh key={b.key} position={b.pos} castShadow receiveShadow>
          <boxGeometry args={b.size} />
          <meshStandardMaterial color={selected ? "#f6d9c6" : room.wallColor} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function OpeningMesh({ room, o, cutaway }: { room: Room; o: Opening; cutaway: boolean }) {
  const a = wallStart(room, o.wall) + o.offset;
  const horizontal = o.wall === "n" || o.wall === "s";
  const t = WALL_THICKNESS / 2;
  if (o.kind === "window") {
    const top = Math.min(o.sill + o.height, cutaway ? CUT_HEIGHT : WALL_HEIGHT);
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
    const h = Math.min(o.height, cutaway ? CUT_HEIGHT : WALL_HEIGHT);
    return (
      <mesh
        position={[hx + (dx * o.width) / 2, h / 2, hz + (dz * o.width) / 2]}
        rotation={[0, -Math.atan2(dz, dx), 0]}
        castShadow
      >
        <boxGeometry args={[o.width, h, 0.04]} />
        <meshStandardMaterial color="#8a5a3b" roughness={0.6} />
      </mesh>
    );
  }
  return null;
}

export default function View3D() {
  const rooms = useStore((s) => s.rooms);
  const cutaway = useStore((s) => s.cutaway);
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);

  const bounds = useMemo(() => {
    if (!rooms.length) return { cx: 0, cz: 0, size: 10 };
    const minX = Math.min(...rooms.map((r) => r.x));
    const minZ = Math.min(...rooms.map((r) => r.y));
    const maxX = Math.max(...rooms.map((r) => r.x + r.w));
    const maxZ = Math.max(...rooms.map((r) => r.y + r.d));
    return { cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, size: Math.max(maxX - minX, maxZ - minZ, 6) };
    // Only recompute the framing when the number of rooms changes, so edits don't jump the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms.length]);

  return (
    <Canvas
      shadows
      camera={{ position: [bounds.cx + bounds.size * 0.6, bounds.size * 0.9, bounds.cz + bounds.size * 1.0], fov: 45 }}
      onPointerMissed={() => select(null)}
    >
      <color attach="background" args={["#efe9e1"]} />
      <hemisphereLight args={["#ffffff", "#c9b9a3", 0.9]} />
      <directionalLight
        position={[bounds.cx + 8, 14, bounds.cz + 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.cx, -0.01, bounds.cz]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#e4ddd2" />
      </mesh>
      <ContactShadows position={[bounds.cx, 0, bounds.cz]} scale={bounds.size * 2} opacity={0.25} blur={2} />

      {rooms.map((r) => {
        const selected = selection?.roomId === r.id;
        return (
          <group key={r.id}>
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[r.x + r.w / 2, 0.005, r.y + r.d / 2]}
              receiveShadow
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                select({ kind: "room", roomId: r.id });
              }}
            >
              <planeGeometry args={[r.w, r.d]} />
              <meshStandardMaterial color={r.floorColor} roughness={0.8} emissive={selected ? "#e0703a" : "#000"} emissiveIntensity={selected ? 0.15 : 0} />
            </mesh>
            <Walls room={r} rooms={rooms} cutaway={cutaway} selected={selected} />
            {r.openings.map((o) => (
              <OpeningMesh key={o.id} room={r} o={o} cutaway={cutaway} />
            ))}
          </group>
        );
      })}

      <OrbitControls
        target={[bounds.cx, 0, bounds.cz]}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={2}
        maxDistance={60}
        makeDefault
      />
    </Canvas>
  );
}
