import type { Point, Section } from "./types";

export const sectionSize = { width: 27, height: 22 };
const edge = 2;

export const defaultSections: readonly Section[] = [
  { id: 0, name: "Local network", x: 4, y: 15, width: 52, height: 54 },
  { id: 1, name: "Remote services", x: 63, y: 15, width: 33, height: 72 },
];

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function sectionPosition(point: Point, size: Pick<Section, "width" | "height">): Point {
  return {
    x: clamp(point.x, edge, 100 - edge - size.width),
    y: clamp(point.y, edge, 100 - edge - size.height),
  };
}

export function sectionAt(point: Point): Point {
  return sectionPosition(
    { x: point.x - sectionSize.width / 2, y: point.y - sectionSize.height / 2 },
    sectionSize,
  );
}

export function resizeSection(section: Section, size: Point): Section {
  return {
    ...section,
    width: clamp(size.x, 22, 100 - edge - section.x),
    height: clamp(size.y, 17, 100 - edge - section.y),
  };
}

export function availableSectionPosition(sections: readonly Section[], id: number): Point {
  for (let y = 74; y >= 4; y -= 7) {
    for (let x = 4; x <= 67; x += 5) {
      const overlaps = sections.some(
        (section) =>
          x < section.x + section.width + 2 &&
          x + sectionSize.width + 2 > section.x &&
          y < section.y + section.height + 2 &&
          y + sectionSize.height + 2 > section.y,
      );
      if (!overlaps) return { x, y };
    }
  }
  const offset = (id % 5) * 4;
  return { x: 30 + offset, y: 28 + offset };
}
