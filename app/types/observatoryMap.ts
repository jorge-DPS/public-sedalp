import type { MapGeometry } from "~/types/maps";

export interface ObservatoryThematicLayer {
  title: string;
  unit: string;
  values: Readonly<Record<number, number>>;
}

export interface ObservatoryOverlay {
  id: number;
  name: string;
  geometry: MapGeometry;
}
