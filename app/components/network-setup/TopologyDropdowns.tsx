import { useState, type FormEvent } from "react";
import { deviceKinds, type Device, type DeviceKind } from "./topology";

export default function TopologyDropdowns({
  devices,
  onAdd,
  onConnect,
}: {
  devices: Device[];
  onAdd: (kind: DeviceKind) => void;
  onConnect: (first: number, second: number) => string;
}) {
  const [kind, setKind] = useState<DeviceKind>("client");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const hasFrom = devices.some(({ id }) => String(id) === from);
  const hasTo = devices.some(({ id }) => String(id) === to);

  function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasFrom && hasTo) setMessage(onConnect(Number(from), Number(to)));
  }

  return (
    <div className="topology-dropdowns">
      <div className="topology-select-row">
        <label>
          Device type
          <select
            value={kind}
            onChange={(event) => {
              const next = deviceKinds.find(
                (item) => item === event.target.value,
              );
              if (next) setKind(next);
            }}
          >
            {deviceKinds.map((item) => (
              <option key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="secondary" onClick={() => onAdd(kind)}>
          Add device
        </button>
      </div>
      <form className="topology-select-row" onSubmit={connect}>
        <label>
          From device
          <select
            value={hasFrom ? from : ""}
            onChange={(event) => {
              setFrom(event.target.value);
              setMessage("");
            }}
          >
            <option value="">Select device</option>
            {devices.map(({ id, name }) => (
              <option key={id} value={id}>
                {name || `Device ${id}`}
              </option>
            ))}
          </select>
        </label>
        <label>
          To device
          <select
            value={hasTo ? to : ""}
            onChange={(event) => {
              setTo(event.target.value);
              setMessage("");
            }}
          >
            <option value="">Select device</option>
            {devices.map(({ id, name }) => (
              <option key={id} value={id} disabled={String(id) === from}>
                {name || `Device ${id}`}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary"
          disabled={!hasFrom || !hasTo || from === to}
        >
          Connect cable
        </button>
      </form>
      {message && hasFrom && hasTo && <span role="status">{message}</span>}
    </div>
  );
}
