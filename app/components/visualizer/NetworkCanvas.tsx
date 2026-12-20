import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import Icon from "../Icon";
import { sectionSize } from "./sections";
import type { CanvasNode, CanvasSelection, Device, Packet, Point, Section } from "./types";

type NetworkCanvasProps = {
  nodes: CanvasNode[];
  router: Point;
  sections: readonly Section[];
  step: number;
  active?: Packet;
  selection?: CanvasSelection;
  canvas: RefObject<HTMLDivElement | null>;
  preview?: Point;
  onSelect: (selection?: CanvasSelection) => void;
  onMoveDevice: (device: Device, point: Point) => void;
  onMoveSection: (id: number, point: Point) => void;
  onResizeSection: (id: number, size: Point) => void;
};

const keyboardOffsets: Record<string, Point> = {
  ArrowLeft: { x: -2, y: 0 },
  ArrowRight: { x: 2, y: 0 },
  ArrowUp: { x: 0, y: -2 },
  ArrowDown: { x: 0, y: 2 },
};
const arrowKeys = "ArrowLeft ArrowRight ArrowUp ArrowDown";

export default function NetworkCanvas({
  nodes,
  router,
  sections,
  step,
  active,
  selection,
  canvas,
  preview,
  onSelect,
  onMoveDevice,
  onMoveSection,
  onResizeSection,
}: NetworkCanvasProps) {
  const [dragged, setDragged] = useState<string>();
  const drag = useRef<{
    key: string;
    pointerId: number;
    origin: Point;
    start: Point;
    moved: boolean;
    item: CanvasSelection;
    update: (point: Point) => void;
  }>(null);
  const activeSource = nodes.find(({ name }) => name === active?.[1])?.point;
  const activeDestination = nodes.find(({ name }) => name === active?.[2])?.point;

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const dx = event.clientX - current.start.x;
    const dy = event.clientY - current.start.y;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      current.moved = true;
      setDragged(current.key);
      onSelect(current.item);
    }
    current.update({
      x: current.origin.x + (dx / bounds.width) * 100,
      y: current.origin.y + (dy / bounds.height) * 100,
    });
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragged(undefined);
  }

  function dragHandle(
    key: string,
    point: Point,
    item: CanvasSelection,
    update: (point: Point) => void,
  ) {
    return {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0 || !canvas.current) return;
        drag.current = {
          key,
          pointerId: event.pointerId,
          origin: point,
          start: { x: event.clientX, y: event.clientY },
          moved: false,
          item,
          update,
        };
        canvas.current.setPointerCapture(event.pointerId);
      },
      onClick() {
        onSelect(item);
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const offset = keyboardOffsets[event.key];
        if (!offset) return;
        event.preventDefault();
        onSelect(item);
        update({ x: point.x + offset.x, y: point.y + offset.y });
      },
    };
  }

  return (
    <>
      <div
        className={`visualizer-board${preview ? " board-dropping" : ""}`}
        ref={canvas}
        role="group"
        aria-label="Network topology canvas"
        aria-describedby="visualizer-canvas-hint"
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0 && event.target === event.currentTarget) onSelect();
        }}
        onPointerMove={move}
        onPointerUp={(event) => {
          const current = drag.current;
          if (current?.pointerId !== event.pointerId) return;
          move(event);
          if (!current.moved) onSelect(current.item);
          finish(event);
        }}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      >
        {sections.map((section) => {
          const { id, name, x, y, width, height } = section;
          const item = { section: id };
          const selected = selection && "section" in selection && selection.section === id;
          const label = name.trim() || "Untitled section";
          return (
            <div
              className={`canvas-section${selected ? " section-selected" : ""}${dragged === `section-${id}` ? " section-dragging" : ""}`}
              key={id}
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
            >
              <button
                type="button"
                className="canvas-section-title"
                aria-label={`Move or edit ${label}`}
                aria-pressed={!!selected}
                aria-keyshortcuts={arrowKeys}
                title={`${label} · Drag to move`}
                {...dragHandle(`section-${id}`, section, item, (point) => onMoveSection(id, point))}
              >
                <Icon name="section" size={15} />
                <span>{label}</span>
                <Icon name="grip" size={15} />
              </button>
              {selected && (
                <button
                  type="button"
                  className="section-resize"
                  aria-label={`Resize ${label}`}
                  title="Drag to resize"
                  aria-keyshortcuts={arrowKeys}
                  {...dragHandle(`resize-${id}`, { x: width, y: height }, item, (point) => onResizeSection(id, point))}
                >
                  <Icon name="resize" size={17} />
                </button>
              )}
            </div>
          );
        })}
        {preview && (
          <div
            className="section-preview"
            aria-hidden="true"
            style={{
              left: `${preview.x}%`, top: `${preview.y}%`,
              width: `${sectionSize.width}%`, height: `${sectionSize.height}%`,
            }}
          >
            <Icon name="plus" size={18} />
          </div>
        )}
        <svg
          className="network-links"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {nodes.filter(({ name }) => name !== "Router").map(({ name, point }) => (
            <line
              key={name}
              className={active?.[1] === name || active?.[2] === name ? "link-active" : undefined}
              x1={router.x}
              y1={router.y}
              x2={point.x}
              y2={point.y}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {activeSource && activeDestination && !dragged && (
          <span
            key={step}
            className="packet"
            aria-hidden="true"
            style={{
              "--from-x": `${activeSource.x}%`,
              "--from-y": `${activeSource.y}%`,
              "--via-x": `${router.x}%`,
              "--via-y": `${router.y}%`,
              "--to-x": `${activeDestination.x}%`,
              "--to-y": `${activeDestination.y}%`,
            } as CSSProperties}
          />
        )}
        {nodes.map(({ name, address, point }) => {
          const selected = selection && "device" in selection && selection.device === name;
          const activeNode = active?.[1] === name || active?.[2] === name;
          const icon = name.toLowerCase();
          return (
            <button
              type="button"
              className={`device-card node-${icon}${selected || activeNode ? " device-highlighted" : ""}${dragged === name ? " device-dragging" : ""}`}
              key={name}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-label={`Move or edit ${name}`}
              aria-pressed={!!selected}
              aria-keyshortcuts={arrowKeys}
              {...dragHandle(name, point, { device: name }, (next) => onMoveDevice(name, next))}
            >
              <span className="device-symbol"><Icon name={icon} size={20} /></span>
              <span className="device-copy">
                <strong>{name}</strong>
                <small title={address}>{address || "No address"}</small>
              </span>
              <span className="device-grip"><Icon name="grip" size={15} /></span>
            </button>
          );
        })}
      </div>
      <div className="visualizer-canvas-footer">
        <p id="visualizer-canvas-hint">Drag devices and section headers to move them.</p>
        <div className="visualizer-transmission" aria-live="polite">
          {active && (
            <>
              <span>{active[1]}</span>
              <Icon name="arrow" size={15} />
              <span>{active[2]}</span>
              <b>{active[0] || "Untitled packet"}</b>
            </>
          )}
        </div>
      </div>
    </>
  );
}
