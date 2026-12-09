export type WallSide = "n" | "s" | "e" | "w";
export type OpeningKind = "door" | "window" | "opening";
export type Unit = "m" | "ft";

export interface Opening {
  id: string;
  wall: WallSide;
  /** Distance in metres from the wall's start (west end for n/s, north end for e/w) to the opening's near edge. */
  offset: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor. 0 for doors and openings. */
  sill: number;
  kind: OpeningKind;
}

export interface Room {
  id: string;
  type: RoomType;
  name: string;
  /** Plan position of the north-west corner, in metres. x grows east, y grows south. */
  x: number;
  y: number;
  /** Width (east-west) and depth (north-south), in metres. */
  w: number;
  d: number;
  floorColor: string;
  wallColor: string;
  openings: Opening[];
}

export type RoomType =
  | "living"
  | "bedroom"
  | "kitchen"
  | "bathroom"
  | "dining"
  | "balcony"
  | "pooja"
  | "study"
  | "hallway";

export type Selection =
  | { kind: "room"; roomId: string }
  | { kind: "opening"; roomId: string; openingId: string }
  | null;
