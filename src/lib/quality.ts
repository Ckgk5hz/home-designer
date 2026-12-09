import type { Quality } from "./store";

export interface QualitySettings {
  /** Device pixel ratio range for the canvas. */
  dpr: [number, number];
  shadowMap: number;
  /** Percentage-closer soft shadows: contact-hardening, but costly. */
  softShadows: boolean;
  post: boolean;
  /** Screen-space ambient occlusion (N8AO). */
  ao: boolean;
  aoHalfRes: boolean;
  /** Soft blurred shadows under furniture, for when there's no ambient occlusion. */
  contactShadows: boolean;
  bloom: boolean;
  envResolution: number;
}

export const QUALITY: Record<Quality, QualitySettings> = {
  low: { dpr: [1, 1], shadowMap: 1024, softShadows: false, post: false, ao: false, aoHalfRes: true, contactShadows: true, bloom: false, envResolution: 64 },
  medium: { dpr: [1, 1.5], shadowMap: 2048, softShadows: false, post: true, ao: true, aoHalfRes: true, contactShadows: false, bloom: true, envResolution: 128 },
  high: { dpr: [1, 2], shadowMap: 4096, softShadows: true, post: true, ao: true, aoHalfRes: false, contactShadows: false, bloom: true, envResolution: 256 },
};
