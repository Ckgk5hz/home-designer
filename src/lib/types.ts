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
  wall: WallFinish;
  floor: FloorFinish;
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
  | { kind: "item"; itemId: string }
  | null;

export type WallPattern = "paint" | "stripes" | "damask" | "blockprint" | "trellis" | "brick" | "panelling" | "image";

export interface WallFinish {
  pattern: WallPattern;
  /** Base paint colour. */
  color: string;
  /** Pattern colour, used by every pattern except plain paint. */
  accent: string;
  /** Pattern scale multiplier, 0.5 to 2. */
  scale: number;
  /** For the "image" pattern: a saved find used as wallpaper. */
  imageId?: string;
}

export type FloorMaterial = "wood" | "tile" | "marble" | "terrazzo" | "concrete" | "carpet";
export type TileLayout = "grid" | "checker" | "offset";

export interface FloorFinish {
  material: FloorMaterial;
  color: string;
  /** Second tile colour for the checker layout. */
  color2: string;
  grout: string;
  /** Tile edge or plank width, in metres. */
  size: number;
  layout: TileLayout;
}

export type MatKind = "fabric" | "velvet" | "leather" | "wood" | "metal" | "brass" | "glass" | "marble" | "lacquer" | "cane" | "ceramic" | "plant" | "boucle";

export interface PartMaterial {
  kind: MatKind;
  color: string;
  /** A saved find used as a repeating print on this part (bedsheets, cushions, upholstery). */
  imageId?: string;
  /** Print repeat size in metres. */
  imageScale?: number;
}

export type Mount = "floor" | "wall" | "ceiling";

export interface Item {
  id: string;
  defId: string;
  name: string;
  /** Plan position of the footprint centre, in metres. */
  x: number;
  y: number;
  /** Clockwise rotation on the plan, in degrees. 0 means the front faces south (down the plan). */
  rot: number;
  /** Height of the bottom above the floor, for wall-mounted items. */
  elevation: number;
  w: number;
  d: number;
  h: number;
  parts: Record<string, PartMaterial>;
  /** For imported items: the picture shown, its source link and price. */
  imageId?: string;
  sourceUrl?: string;
  price?: number;
  /** Cutouts can turn to face the camera so they never look flat. */
  billboard?: boolean;
}

export type PlaceAs = "cutout" | "poster" | "decal" | "rug";

/** Something saved from Pinterest, a store or a photo, waiting to be placed. */
export interface Find {
  id: string;
  title: string;
  sourceUrl?: string;
  site?: string;
  price?: number;
  /** The image as imported, and the version with its background removed. */
  originalId: string;
  cutoutId?: string;
  /** Width over height of the image currently in use. */
  aspect: number;
  createdAt: number;
  /** Title, description and specs read from the product page, used to build it in 3D. */
  text?: string;
}

/** Someone designing the home: you, your partner, family. */
export interface Person {
  id: string;
  name: string;
  color: string;
}

export type Vote = "love" | "veto";

/** A note left on a room, a piece of furniture or a find. */
export interface Comment {
  id: string;
  targetId: string;
  authorId: string;
  text: string;
  at: number;
}
