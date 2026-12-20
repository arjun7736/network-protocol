import { useRef, useState, type FormEvent } from "react";
import Icon from "../Icon";
import TopologyDropdowns from "./TopologyDropdowns";
import {
  isServiceProtocol,
  services,
  testConnectionString,
} from "./connectionString";
import TopologyCanvas, { deviceMime } from "./TopologyCanvas";
import {
  cableJoins,
  createDevice,
  deviceKinds,
  testConnection,
  type Cable,
  type Device,
  type DeviceKind,
  type Point,
} from "./topology";

const placements: Point[] = [
  { x: 18, y: 32 },
  { x: 50, y: 32 },
  { x: 82, y: 32 },
  { x: 18, y: 69 },
  { x: 50, y: 69 },
  { x: 82, y: 69 },
];

export default function LocalNetworkBuilder() {
  const nextId = useRef(1);
  const [devices, setDevices] = useState<Device[]>([]);
  const [cables, setCables] = useState<Cable[]>([]);
  const [selection, setSelection] = useState<number>();
  const [cabling, setCabling] = useState(false);
  const [cableStart, setCableStart] = useState<number>();
  const [client, setClient] = useState("");
  const [server, setServer] = useState("");
  const [testMode, setTestMode] = useState("service");
  const [connectionString, setConnectionString] = useState("");
  const [result, setResult] = useState<ReturnType<typeof testConnection>>();
  const selected = devices.find(({ id }) => id === selection);
  const clients = devices.filter(({ kind }) => kind === "client");
  const servers = devices.filter(({ kind }) => kind === "server");

  function updateDevice(
    id: number,
    patch: Partial<
      Pick<
        Device,
        "name" | "address" | "prefix" | "service" | "port" | "x" | "y"
      >
    >,
  ) {
    setDevices((previous) =>
      previous.map((device) =>
        device.id === id ? { ...device, ...patch } : device,
      ),
    );
  }

  function bounded(point: Point) {
    return {
      x: Math.max(15, Math.min(85, point.x)),
      y: Math.max(15, Math.min(69, point.y)),
    };
  }

  function add(kind: DeviceKind, point?: Point) {
    const position =
      point ??
      placements.find(
        (spot) =>
          !devices.some(
            (device) =>
              Math.abs(device.x - spot.x) < 12 &&
              Math.abs(device.y - spot.y) < 14,
          ),
      ) ??
      placements[devices.length % placements.length];
    const device = createDevice(nextId.current++, kind, bounded(position));
    setDevices((previous) => [...previous, device]);
    if (kind === "client" && !client) setClient(String(device.id));
    if (kind === "server" && !server) setServer(String(device.id));
    setSelection(device.id);
    setResult(undefined);
  }

  function connectCable(first: number, second: number) {
    if (first === second) return "Select two different devices.";
    if (cables.some((cable) => cableJoins(cable, first, second)))
      return "These devices are already connected.";
    setCables((previous) => [...previous, [first, second]]);
    setResult(undefined);
    return "Ethernet cable connected.";
  }

  function select(id: number) {
    if (!cabling) {
      setSelection(id);
      return;
    }
    if (cableStart === undefined || cableStart === id) {
      setCableStart(cableStart === id ? undefined : id);
      return;
    }
    connectCable(cableStart, id);
    setCableStart(undefined);
  }

  function remove(id: number) {
    setDevices((previous) => previous.filter((device) => device.id !== id));
    setCables((previous) => previous.filter((cable) => !cable.includes(id)));
    if (client === String(id))
      setClient(String(clients.find((device) => device.id !== id)?.id ?? ""));
    if (server === String(id))
      setServer(String(servers.find((device) => device.id !== id)?.id ?? ""));
    if (cableStart === id) setCableStart(undefined);
    setSelection(undefined);
    setResult(undefined);
  }

  function loadExample() {
    const example = [
      {
        ...createDevice(nextId.current++, "client", placements[0]),
        name: "Client",
        address: "192.168.1.10",
      },
      {
        ...createDevice(nextId.current++, "switch", placements[1]),
        name: "Switch",
      },
      {
        ...createDevice(nextId.current++, "server", placements[2]),
        name: "Server",
        address: "192.168.1.20",
      },
    ];
    const [source, networkSwitch, destination] = example;
    setDevices((previous) => [...previous, ...example]);
    setCables((previous) => [
      ...previous,
      [source.id, networkSwitch.id],
      [networkSwitch.id, destination.id],
    ]);
    setClient(String(source.id));
    setServer(String(destination.id));
    setConnectionString(`https://${destination.address}:443`);
    setSelection(source.id);
    setCabling(false);
    setCableStart(undefined);
    setResult(undefined);
  }

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(
      testMode === "service"
        ? testConnectionString(
            devices,
            cables,
            Number(client),
            connectionString,
          )
        : testConnection(devices, cables, Number(client), Number(server)),
    );
  }

  return (
    <>
      <section className="panel detail builder" aria-labelledby="builder-title">
        <div className="editor-heading">
          <div>
            <h2 id="builder-title">Local Network Builder</h2>
            <p>Add and connect devices using the dropdowns or the canvas.</p>
          </div>
          {devices.length === 0 && (
            <button type="button" className="secondary" onClick={loadExample}>
              Load example LAN
            </button>
          )}
        </div>
        <TopologyDropdowns
          devices={devices}
          onAdd={add}
          onConnect={connectCable}
        />
        <div className="topology-dock" role="group" aria-label="Device dock">
          {deviceKinds.map((kind) => (
            <button
              type="button"
              className="secondary dock-device"
              key={kind}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "copy";
                event.dataTransfer.setData(deviceMime, kind);
              }}
              onClick={() => add(kind)}
            >
              <Icon name={kind} size={18} /> {kind}
            </button>
          ))}
          <button
            type="button"
            className={`secondary ${cabling ? "selected" : ""}`}
            aria-pressed={cabling}
            onClick={() => {
              setCabling(!cabling);
              setCableStart(undefined);
            }}
          >
            <Icon name="cable" size={18} /> Ethernet cable
          </button>
        </div>
        {cabling && (
          <p className="cable-instruction" role="status">
            {cableStart === undefined
              ? "Select the first device to connect."
              : `Cable starts at ${devices.find(({ id }) => id === cableStart)?.name}. Select the other device.`}
          </p>
        )}
        <TopologyCanvas
          devices={devices}
          cables={cables}
          selected={selection}
          cabling={cabling}
          cableStart={cableStart}
          path={result?.path}
          onAdd={add}
          onMove={(id, point) => updateDevice(id, bounded(point))}
          onSelect={select}
        />
        {devices.length > 0 && (
          <p className="topology-hint">
            Drag devices to move them. Select a device to edit its settings.
          </p>
        )}
      </section>
      <div className="builder-panels">
        <section className="panel detail" aria-labelledby="device-settings">
          <h2 id="device-settings">Device settings</h2>
          {selected ? (
            <div className="setup-form device-settings">
              <label>
                Device name
                <input
                  value={selected.name}
                  maxLength={30}
                  onChange={(event) =>
                    updateDevice(selected.id, { name: event.target.value })
                  }
                />
              </label>
              {selected.kind !== "switch" && (
                <>
                  <label>
                    IPv4 address
                    <input
                      value={selected.address}
                      placeholder="192.168.1.10"
                      inputMode="decimal"
                      onChange={(event) => {
                        updateDevice(selected.id, {
                          address: event.target.value,
                        });
                        setResult(undefined);
                      }}
                    />
                  </label>
                  <label>
                    Prefix length
                    <input
                      value={selected.prefix}
                      inputMode="numeric"
                      onChange={(event) => {
                        updateDevice(selected.id, {
                          prefix: event.target.value,
                        });
                        setResult(undefined);
                      }}
                    />
                  </label>
                </>
              )}
              {selected.kind === "server" && (
                <>
                  <label>
                    Service protocol
                    <select
                      value={selected.service}
                      onChange={(event) => {
                        const service = event.target.value;
                        if (!isServiceProtocol(service)) return;
                        updateDevice(selected.id, {
                          service,
                          port: String(services[service] ?? ""),
                        });
                        setResult(undefined);
                      }}
                    >
                      {Object.keys(services).map((service) => (
                        <option key={service} value={service}>
                          {service.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Service port
                    <input
                      inputMode="numeric"
                      value={selected.port}
                      onChange={(event) => {
                        updateDevice(selected.id, { port: event.target.value });
                        setResult(undefined);
                      }}
                    />
                  </label>
                </>
              )}
              {selected.kind === "router" && (
                <p>
                  Routers mark a boundary between Ethernet networks in this
                  builder. Use IPv4 subnet practice below to explore routed
                  traffic.
                </p>
              )}
              <div className="device-cables">
                {cables
                  .filter((cable) => cable.includes(selected.id))
                  .map((cable) => {
                    const peer = devices.find(
                      ({ id }) => cable.includes(id) && id !== selected.id,
                    );
                    return (
                      <button
                        type="button"
                        className="secondary"
                        key={cable.join("-")}
                        onClick={() => {
                          setCables((previous) =>
                            previous.filter((item) => item !== cable),
                          );
                          setResult(undefined);
                        }}
                      >
                        Disconnect {peer?.name}
                      </button>
                    );
                  })}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => remove(selected.id)}
                >
                  Remove device
                </button>
              </div>
            </div>
          ) : (
            <p>Select a device on the canvas to configure its settings.</p>
          )}
        </section>
        <form className="panel detail setup-form" onSubmit={run}>
          <h2>Test a connection</h2>
          <label>
            Test type
            <select
              value={testMode}
              onChange={(event) => {
                setTestMode(event.target.value);
                setResult(undefined);
              }}
            >
              <option value="service">Connection string</option>
              <option value="ethernet">Ethernet path</option>
            </select>
          </label>
          <label>
            Source client
            <select
              value={client}
              onChange={(event) => {
                setClient(event.target.value);
                setResult(undefined);
              }}
            >
              <option value="">Select a client</option>
              {clients.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name || `Client ${id}`}
                </option>
              ))}
            </select>
          </label>
          {testMode === "service" ? (
            <label>
              Connection string
              <input
                value={connectionString}
                placeholder="https://192.168.1.20:443"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  setConnectionString(event.target.value);
                  setResult(undefined);
                }}
              />
            </label>
          ) : (
            <label>
              Destination server
              <select
                value={server}
                onChange={(event) => {
                  setServer(event.target.value);
                  setResult(undefined);
                }}
              >
                <option value="">Select a server</option>
                {servers.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name || `Server ${id}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="submit"
            className="primary"
            disabled={
              !client ||
              (testMode === "service" ? !connectionString.trim() : !server)
            }
          >
            <Icon name="play" size={16} /> Test connection
          </button>
          <div className="explanation" role="status">
            {result ? (
              <>
                <strong className={result.path ? "" : "error"}>
                  {result.path ? "Path found" : "Connection blocked"}
                </strong>
                <p>{result.message}</p>
                {result.path && (
                  <code>
                    {result.path
                      .map((id) => {
                        const device = devices.find((item) => item.id === id);
                        return device?.name || `Device ${id}`;
                      })
                      .join(" → ")}
                  </code>
                )}
              </>
            ) : (
              <p>
                {testMode === "service"
                  ? "Use the server’s lab IPv4 address and service port. Tests run in this browser simulation."
                  : "Give the client and server addresses in the same subnet, such as 192.168.1.10/24 and 192.168.1.20/24."}
              </p>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
