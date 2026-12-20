import Icon from "../Icon";
import type { Flow } from "../../protocols";
import type { Packet } from "./types";

export default function PacketDetails({
  flow,
  packets,
  step,
}: {
  flow: Flow;
  packets: readonly Packet[];
  step: number;
}) {
  const active = packets[step];

  return (
    <div className="lower">
      <section className="panel lower-panel">
        <h2>
          <Icon name="terminal" size={19} /> Packet Log
        </h2>
        <div className="log">
          {step < 0 ? (
            <p>Packet events appear here when the simulation starts.</p>
          ) : (
            <ol>
              {packets
                .slice(0, step + 1)
                .map(([label, source, destination], index) => (
                  <li key={index} className={step === index ? "current" : ""}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <b>{label || "Untitled packet"}</b>
                    <small>
                      {source} → {destination}
                    </small>
                  </li>
                ))}
            </ol>
          )}
        </div>
      </section>
      <section className="panel lower-panel">
        <h2>
          <Icon name="book" size={19} /> What&apos;s happening?
        </h2>
        <div className="explanation" aria-live="polite">
          <strong>
            {active ? active[0] || "Untitled packet" : `${flow} exchange`}
          </strong>
          <p>
            {active
              ? active[3] || "Add an explanation in the scenario editor."
              : "Run the simulation to watch the exchange, or use Next step to go through one message at a time."}
          </p>
        </div>
      </section>
    </div>
  );
}
