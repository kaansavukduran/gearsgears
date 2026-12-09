// Types for the parts of kit/lathe.mjs that GearsGears uses.
import type { Projection, SolidPaths, Point3, Flat } from "./iso-kit";
export interface Frame { o: Point3; a: Point3; u: Point3; v: Point3 }
export type Knot = [number, number] | [number, number, number];
export function frameAlong(o: Point3, a: Point3): Frame;
export function frameOf(o: Point3, a: Point3, u: Point3, v: Point3): Frame;
export function pointOf(F: Frame, s: number, r: number, angle: number): Point3;
export function solidOf(profile: Knot[], F: Frame, P: Projection, options?: Record<string, unknown>): SolidPaths;
export function disc(s0: number, s1: number, r: number, F: Frame, P: Projection, options?: Record<string, unknown>): SolidPaths;
export function ringBand(s0: number, s1: number, rIn: number, rOut: number, F: Frame, P: Projection, options?: Record<string, unknown>): SolidPaths;
export function sphereOf(centre: Point3, r: number, P: Projection, options?: { steps?: number }): SolidPaths;
export function prismOf(F: Frame, polygon: [number, number][], s0: number, s1: number, P: Projection): SolidPaths;
export function ribsOf(F: Frame, s0: number, s1: number, r: number, count: number, P: Projection, options?: { phase?: number; twist?: number; least?: number; r1?: number; seams?: boolean | "first" | "last" }): string;
export function arcOf(F: Frame, s: number, r: number, P: Projection, options?: Record<string, unknown>): string;
export function circleOf(F: Frame, s: number, r: number, P: Projection, steps?: number): string;
export function dotsOf(F: Frame, s: number, r: number, count: number, P: Projection, options?: Record<string, unknown>): Flat[];
