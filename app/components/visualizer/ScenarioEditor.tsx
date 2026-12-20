import { useState } from "react";
import type { Flow } from "../../protocols";
import Icon from "../Icon";
import type { Device, Endpoint, Packet } from "./types";

type ScenarioEditorProps = {
  flow: Flow;
  devices: Device[];
  targets: Endpoint[];
  addresses: Record<Device, string>;
  interval: number;
  packets: readonly Packet[];
  onAddressChange: (device: Device, address: string) => void;
  onSpeedChange: (interval: number) => void;
  onPacketsChange: (packets: Packet[]) => void;
  onRestoreDefaults: () => void;
  onPause: () => void;
  onClose: () => void;
};

export default function ScenarioEditor({
  flow,
  devices,
  targets,
  addresses,
  interval,
  packets,
  onAddressChange,
  onSpeedChange,
  onPacketsChange,
  onRestoreDefaults,
  onPause,
  onClose,
}: ScenarioEditorProps) {
  const [draggedPacket, setDraggedPacket] = useState<number>();
  const [dropPacket, setDropPacket] = useState<number>();
  const last = packets.length - 1;

  function replacePacket(index: number, packet: Packet) {
    onPacketsChange(
      packets.map((item, position) => (position === index ? packet : item)),
    );
  }

  function movePacket(index: number, offset: number) {
    const next = [...packets];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onPacketsChange(next);
  }

  return (
    <section
      id="scenario-editor"
      className="panel detail scenario-editor"
      aria-labelledby="editor-title"
    >
      <div className="editor-heading">
        <div>
          <h2 id="editor-title">Scenario editor</h2>
          <p>
            Address labels update on the diagram as you type. Sequence edits
            restart playback.
          </p>
        </div>
        <div className="visualizer-tools">
          <button className="secondary" onClick={onRestoreDefaults}>
            Restore defaults
          </button>
          <button className="secondary icon-button" aria-label="Close scenario editor" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>
      </div>
      <div className="address-fields">
        {devices.map((name) => (
          <label key={name}>
            {name} address
            <input
              value={addresses[name]}
              maxLength={45}
              onChange={(event) => onAddressChange(name, event.target.value)}
            />
          </label>
        ))}
        <label>
          Playback speed
          <select
            value={interval}
            onChange={(event) => onSpeedChange(Number(event.target.value))}
          >
            <option value={2500}>0.5×</option>
            <option value={1250}>1×</option>
            <option value={1000}>1.25×</option>
          </select>
        </label>
      </div>
      <div className="editor-heading sequence-heading">
        <h3>{flow} packet sequence</h3>
        <button
          className="secondary"
          onClick={() =>
            onPacketsChange([
              ...packets,
              ["New packet", "Client", targets[0], ""],
            ])
          }
        >
          Add packet
        </button>
      </div>
      {packets.map(([label, source, destination, explanation], index) => {
        const remote = source === "Client" ? destination : source;
        const returning = source !== "Client";
        return (
          <fieldset
            className={`packet-edit ${draggedPacket !== undefined && dropPacket === index && draggedPacket !== index ? "packet-drop-target" : ""}`}
            key={index}
            onDragOver={(event) => {
              if (draggedPacket === undefined) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropPacket(index);
            }}
            onDrop={(event) => {
              if (draggedPacket === undefined) return;
              event.preventDefault();
              if (draggedPacket !== index) {
                const next = [...packets];
                const [packet] = next.splice(draggedPacket, 1);
                next.splice(index, 0, packet);
                onPacketsChange(next);
              }
              setDraggedPacket(undefined);
              setDropPacket(undefined);
            }}
          >
            <legend>
              <span
                className="packet-grip"
                draggable={packets.length > 1}
                title="Drag to reorder"
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(index));
                  setDraggedPacket(index);
                  onPause();
                }}
                onDragEnd={() => {
                  setDraggedPacket(undefined);
                  setDropPacket(undefined);
                }}
                aria-hidden="true"
              >
                ⠿
              </span>{" "}
              Packet {index + 1}
            </legend>
            <label>
              Message
              <input
                value={label}
                placeholder="Packet name"
                maxLength={48}
                onChange={(event) =>
                  replacePacket(index, [
                    event.target.value,
                    source,
                    destination,
                    explanation,
                  ])
                }
              />
            </label>
            <label>
              Direction
              <select
                value={returning ? "reply" : "request"}
                onChange={(event) =>
                  replacePacket(
                    index,
                    event.target.value === "reply"
                      ? [label, remote, "Client", explanation]
                      : [label, "Client", remote, explanation],
                  )
                }
              >
                <option value="request">From client</option>
                <option value="reply">To client</option>
              </select>
            </label>
            <label>
              Remote endpoint
              <select
                value={remote}
                onChange={(event) => {
                  const endpoint =
                    targets.find((target) => target === event.target.value) ??
                    targets[0];
                  replacePacket(
                    index,
                    returning
                      ? [label, endpoint, "Client", explanation]
                      : [label, "Client", endpoint, explanation],
                  );
                }}
              >
                {targets.map((target) => (
                  <option key={target}>{target}</option>
                ))}
              </select>
            </label>
            <label className="packet-description">
              Explanation
              <textarea
                value={explanation}
                rows={2}
                maxLength={500}
                onChange={(event) =>
                  replacePacket(index, [
                    label,
                    source,
                    destination,
                    event.target.value,
                  ])
                }
              />
            </label>
            <div className="packet-actions">
              <button
                className="secondary"
                aria-label={`Move packet ${index + 1} up`}
                disabled={index === 0}
                onClick={() => movePacket(index, -1)}
              >
                Move up
              </button>
              <button
                className="secondary"
                aria-label={`Move packet ${index + 1} down`}
                disabled={index === last}
                onClick={() => movePacket(index, 1)}
              >
                Move down
              </button>
              <button
                className="secondary"
                aria-label={`Remove packet ${index + 1}`}
                disabled={packets.length === 1}
                onClick={() =>
                  onPacketsChange(
                    packets.filter((_, position) => position !== index),
                  )
                }
              >
                Remove
              </button>
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}
