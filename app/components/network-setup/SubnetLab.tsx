import { useState, type FormEvent } from "react";
import Icon from "../Icon";
import { ipv4 } from "./ipv4";

const presets = {
  local: ["192.168.1.10", "192.168.1.20", "24", "192.168.1.1"],
  routed: ["192.168.1.10", "203.0.113.10", "24", "192.168.1.1"],
  missing: ["192.168.1.10", "203.0.113.10", "24", ""],
};
const fields = [
  "Client IPv4 address",
  "Server IPv4 address",
  "Client prefix length",
  "Default gateway",
];
export default function SubnetLab() {
  const [values, setValues] = useState<string[]>(presets.local);
  const [preset, setPreset] = useState<keyof typeof presets>("local");
  const [result, setResult] = useState<{
    ok: boolean;
    text: string;
    path?: string;
  }>();

  function test(event: FormEvent) {
    event.preventDefault();
    const [client, server, , gateway] = values.map(ipv4);
    const prefix = Number(values[2]);
    if (
      client === null ||
      server === null ||
      (values[3].trim() && gateway === null)
    ) {
      setResult({
        ok: false,
        text: "Enter valid dotted-decimal IPv4 addresses.",
      });
      return;
    }
    if (!/^\d+$/.test(values[2]) || prefix < 1 || prefix > 30) {
      setResult({
        ok: false,
        text: "Choose a prefix length between 1 and 30 for this lab.",
      });
      return;
    }
    const size = 2 ** (32 - prefix);
    const network = Math.floor(client / size);
    const sameSubnet = (address: number) =>
      Math.floor(address / size) === network;
    const usable = (address: number) =>
      address % size !== 0 && address % size !== size - 1;
    if (!usable(client) || (sameSubnet(server) && !usable(server))) {
      setResult({
        ok: false,
        text: "Use a host address. The first and last addresses in this subnet are reserved.",
      });
    } else if (client === server) {
      setResult({
        ok: false,
        text: "Give the client and server different IP addresses.",
      });
    } else if (sameSubnet(server)) {
      setResult({
        ok: true,
        text: "Both devices are on the same subnet. The client can use ARP to find the server’s MAC address and send the packet directly.",
        path: "Client → Switch → Server",
      });
    } else if (
      gateway === null ||
      !sameSubnet(gateway) ||
      !usable(gateway) ||
      gateway === client
    ) {
      setResult({
        ok: false,
        text: "The server is outside the client’s subnet. Enter the default gateway’s usable address on the client’s subnet.",
      });
    } else {
      setResult({
        ok: true,
        text: "The client sends the packet to its default gateway. This scenario assumes the router has a route to the server and the server can reply.",
        path: "Client → Default gateway → Server",
      });
    }
  }

  return (
    <>
      <div className="learning setup-grid">
        <form className="panel detail setup-form" onSubmit={test}>
          <h2>Network configuration</h2>
          <label>
            Scenario
            <select
              value={preset}
              onChange={(event) => {
                const next = event.target.value as keyof typeof presets;
                setPreset(next);
                setValues(presets[next]);
                setResult(undefined);
              }}
            >
              <option value="local">Same subnet</option>
              <option value="routed">Remote server</option>
              <option value="missing">Missing gateway</option>
            </select>
          </label>
          {fields.map((label, index) => (
            <label key={label}>
              {label}
              <input
                value={values[index]}
                inputMode={index === 2 ? "numeric" : "decimal"}
                onChange={(event) => {
                  setValues(
                    values.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  );
                  setResult(undefined);
                }}
              />
            </label>
          ))}
          <button className="primary" type="submit">
            <Icon name="play" size={16} /> Test connection
          </button>
        </form>
        <section className="panel detail">
          <h2>Simulation result</h2>
          <div role="status" className="explanation">
            {result ? (
              <>
                <strong className={result.ok ? "mint-text" : "error"}>
                  {result.ok ? "Path found" : "Connection blocked"}
                </strong>
                <p>{result.text}</p>
                {result.path && <code>{result.path}</code>}
              </>
            ) : (
              <p>
                Choose a scenario or edit the addresses, then test the
                connection to see the predicted path.
              </p>
            )}
          </div>
          <p>The test runs in your browser with virtual devices.</p>
        </section>
      </div>
    </>
  );
}
