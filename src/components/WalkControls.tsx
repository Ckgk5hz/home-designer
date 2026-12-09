"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { WALL_HEIGHT, WALL_THICKNESS } from "@/lib/catalog";
import { wallGaps, wallLength, wallLine, wallPieces, wallStart } from "@/lib/geometry";
import { halfExtents } from "@/lib/placement";
import { useStore } from "@/lib/store";
import type { Item, Room, WallSide } from "@/lib/types";

const EYE = 1.6;
const RADIUS = 0.22;
const SIDES: WallSide[] = ["n", "s", "e", "w"];

type Rect = { x0: number; y0: number; x1: number; y1: number };

/** Plan rectangles of every wall piece that would block a person walking. */
function wallRects(rooms: Room[]): Rect[] {
  const out: Rect[] = [];
  const T = WALL_THICKNESS;
  for (const r of rooms)
    for (const side of SIDES) {
      const start = wallStart(r, side);
      const line = wallLine(r, side);
      for (const p of wallPieces(start, start + wallLength(r, side), wallGaps(r, side, rooms), WALL_HEIGHT)) {
        if (p.y0 > 1.0) continue;
        if (side === "n") out.push({ x0: p.a, x1: p.b, y0: line, y1: line + T });
        if (side === "s") out.push({ x0: p.a, x1: p.b, y0: line - T, y1: line });
        if (side === "w") out.push({ x0: line, x1: line + T, y0: p.a, y1: p.b });
        if (side === "e") out.push({ x0: line - T, x1: line, y0: p.a, y1: p.b });
      }
    }
  return out;
}

/** Footprints of furniture you'd bump into (not rugs, wall art or ceiling lights). */
function itemRects(items: Item[]): Rect[] {
  return items
    .filter((it) => it.elevation < 0.4 && it.h > 0.3)
    .map((it) => {
      const { hx, hy } = halfExtents(it.w, it.d, it.rot);
      return { x0: it.x - hx, x1: it.x + hx, y0: it.y - hy, y1: it.y + hy };
    });
}

const inside = (r: Rect, x: number, y: number) => x > r.x0 - RADIUS && x < r.x1 + RADIUS && y > r.y0 - RADIUS && y < r.y1 + RADIUS;

/** Would moving to (x, y) bump into something? Anything we're already inside never traps us. */
const hits = (rects: Rect[], from: THREE.Vector2, x: number, y: number) =>
  rects.some((r) => inside(r, x, y) && !inside(r, from.x, from.y));

/**
 * First-person walking: drag to look around, WASD or arrow keys to move (Shift to hurry),
 * double-click the floor to stroll there. Walls block you; doorways don't.
 */
/** Pick an open spot near the edge of the room, with the most space around it, looking across the room. */
function startPose(r: Room, items: Item[]) {
  const inRoom = items.filter((it) => it.x > r.x && it.x < r.x + r.w && it.y > r.y && it.y < r.y + r.d && it.elevation < 1.2);
  let best = { x: r.x + r.w / 2, y: r.y + r.d / 2, score: -Infinity };
  for (const fx of [0.15, 0.3, 0.5, 0.7, 0.85])
    for (const fy of [0.15, 0.3, 0.5, 0.7, 0.85]) {
      const x = r.x + r.w * fx;
      const y = r.y + r.d * fy;
      const clear = Math.min(2, ...inRoom.map((it) => Math.hypot(it.x - x, it.y - y) - Math.max(it.w, it.d) / 2));
      // Prefer spots with clearance, then spots farther from the centre (so we see more of the room).
      const edge = Math.hypot(fx - 0.5, fy - 0.5);
      const score = Math.min(clear, 0.9) * 3 + edge;
      if (clear > 0.3 && score > best.score) best = { x, y, score };
    }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.d / 2;
  const yaw = Math.abs(best.x - cx) + Math.abs(best.y - cy) < 0.1 ? 0 : Math.atan2(-(cx - best.x), -(cy - best.y));
  return { x: best.x, y: best.y, yaw };
}

export default function WalkControls({ rooms, start }: { rooms: Room[]; start: Room | null }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const items = useStore((s) => s.items);
  const rects = useMemo(() => [...wallRects(rooms), ...itemRects(items)], [rooms, items]);
  const pos = useRef(new THREE.Vector2());
  const look = useRef({ yaw: 0, pitch: -0.05 });
  const keys = useRef(new Set<string>());
  const goal = useRef<THREE.Vector2 | null>(null);
  const startId = start?.id;

  useEffect(() => {
    const r = start ?? rooms[0];
    if (!r) return;
    const pose = startPose(r, useStore.getState().items);
    pos.current.set(pose.x, pose.y);
    look.current = { yaw: pose.yaw, pitch: -0.1 };
    goal.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startId]);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const before = cam.fov;
    cam.fov = 70;
    cam.updateProjectionMatrix();
    return () => {
      cam.fov = before === 70 ? 45 : before;
      cam.rotation.order = "XYZ";
      cam.updateProjectionMatrix();
    };
  }, [camera]);

  useEffect(() => {
    const el = gl.domElement;
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      look.current.yaw -= (e.clientX - drag.x) * 0.0045;
      look.current.pitch = Math.max(-1.2, Math.min(1.2, look.current.pitch - (e.clientY - drag.y) * 0.0045));
      drag = { x: e.clientX, y: e.clientY };
    };
    const up = () => (drag = null);
    const dbl = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const p = new THREE.Vector3();
      if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) goal.current = new THREE.Vector2(p.x, p.z);
    };
    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA") return;
      keys.current.add(e.key.toLowerCase());
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
      goal.current = null;
    };
    const ku = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const blur = () => keys.current.clear();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("dblclick", dbl);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", blur);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("dblclick", dbl);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", blur);
    };
  }, [gl, camera]);

  // Walking is continuous motion: keep frames coming while this view is open.
  useFrame((state, dt) => {
    state.invalidate();
    const k = keys.current;
    const speed = (k.has("shift") ? 3.5 : 1.8) * Math.min(dt, 0.05);
    const { yaw, pitch } = look.current;
    const fwd = new THREE.Vector2(-Math.sin(yaw), -Math.cos(yaw));
    const right = new THREE.Vector2(Math.cos(yaw), -Math.sin(yaw));
    const step = new THREE.Vector2();
    if (k.has("w") || k.has("arrowup")) step.add(fwd);
    if (k.has("s") || k.has("arrowdown")) step.sub(fwd);
    if (k.has("d")) step.add(right);
    if (k.has("a")) step.sub(right);
    if (k.has("arrowleft")) look.current.yaw += 1.8 * Math.min(dt, 0.05);
    if (k.has("arrowright")) look.current.yaw -= 1.8 * Math.min(dt, 0.05);
    if (goal.current) {
      const d = goal.current.clone().sub(pos.current);
      if (d.length() < 0.08) goal.current = null;
      else {
        step.copy(d.normalize());
        // Turn gently toward where we're going.
        const want = Math.atan2(-step.x, -step.y);
        let diff = want - look.current.yaw;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        look.current.yaw += diff * Math.min(1, dt * 4);
      }
    }
    if (step.lengthSq() > 0) {
      step.normalize().multiplyScalar(speed);
      const p = pos.current;
      const blockedX = hits(rects, p, p.x + step.x, p.y);
      const blockedY = hits(rects, p, p.x, p.y + step.y);
      if (!blockedX) p.x += step.x;
      if (!blockedY) p.y += step.y;
      if (blockedX && blockedY) goal.current = null;
    }
    camera.position.set(pos.current.x, EYE, pos.current.y);
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch, look.current.yaw, 0);
  });

  return null;
}
