import { useRef, type PointerEvent } from "react";
import Icon from "../Icon";
import {
  cableJoins,
  deviceKinds,
  type Cable,
  type Device,
  type DeviceKind,
  type Point,
} from "./topology";

const deviceMime = "application/x-protocol-lab-device";
export { deviceMime };

type Props = {
  devices: Device[];
  cables: Cable[];
  selected?: number;
  cableStart?: number;
  cabling: boolean;
  path?: number[];
  onAdd: (kind: DeviceKind, point: Point) => void;
  onMove: (id: number, point: Point) => void;
  onSelect: (id: number) => void;
};

export default function TopologyCanvas({
  devices,
  cables,
  selected,
  cableStart,
  cabling,
  path,
  onAdd,
  onMove,
  onSelect,
}: Props) {
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    moved: boolean;
  }>(null);

  function pointAt(x: number, y: number): Point | undefined {
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    return {
      x: ((x - bounds.left) / bounds.width) * 100,
      y: ((y - bounds.top) / bounds.height) * 100,
    };
  }

  function move(event: PointerEvent<HTMLButtonElement>, device: Device) {
    const start = drag.current;
    if (
      !start ||
      start.pointer !== event.pointerId ||
      !event.currentTarget.hasPointerCapture(event.pointerId)
    )
      return;
    if (
      !start.moved &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5
    )
      return;
    const point = pointAt(event.clientX, event.clientY);
    if (!point) return;
    start.moved = true;
    onMove(device.id, point);
  }

  return (
    <div
      className={`diagram topology-canvas ${cabling ? "is-cabling" : ""}`}
      ref={canvas}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(deviceMime)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(event) => {
        event.preventDefault();
        const kind = deviceKinds.find(
          (item) => item === event.dataTransfer.getData(deviceMime),
        );
        const point = pointAt(event.clientX, event.clientY);
        if (kind && point) onAdd(kind, point);
      }}
    >
      {devices.length === 0 && (
        <p className="topology-empty">
          Drag devices here or select a device in the dock.
        </p>
      )}
      <svg
        className="network-links topology-links"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {cables.map(([a, b]) => {
          const first = devices.find(({ id }) => id === a);
          const second = devices.find(({ id }) => id === b);
          if (!first || !second) return null;
          const active = path?.some((id, index) =>
            cableJoins([a, b], id, path[index + 1]),
          );
          return (
            <line
              key={`${a}-${b}`}
              className={active ? "tested-link" : ""}
              x1={first.x}
              y1={first.y}
              x2={second.x}
              y2={second.y}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {devices.map((device) => (
        <div
          key={device.id}
          className={`node node-${device.kind} ${selected === device.id || cableStart === device.id ? "node-active" : ""}`}
          style={{ left: `${device.x}%`, top: `${device.y}%` }}
        >
          <button
            type="button"
            className="node-icon"
            aria-pressed={selected === device.id || cableStart === device.id}
            aria-label={device.name}
            onPointerDown={(event) => {
              drag.current = null;
              if (cabling || !event.isPrimary || event.button !== 0) return;
              drag.current = {
                pointer: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                moved: false,
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => move(event, device)}
            onClick={(event) => {
              if (event.detail === 0 || !drag.current?.moved)
                onSelect(device.id);
              drag.current = null;
            }}
          >
            <Icon name={device.kind} size={24} />
          </button>
          <strong title={device.name}>{device.name}</strong>
          {device.address && (
            <small>
              {device.address}/{device.prefix}
            </small>
          )}
        </div>
      ))}
    </div>
  );
}
