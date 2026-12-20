import { useState } from "react";
import { flows, protocols, type Flow } from "../protocols";

export default function ProtocolLibrary({
  onOpenVisualizer,
}: {
  onOpenVisualizer: (flow: Flow) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All layers");
  const [selected, setSelected] = useState<string>();
  const filtered = protocols.filter(
    ([name, layer, use, details]) =>
      (category === "All layers" || layer === category) &&
      [name, layer, use, details].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );

  return (
    <>
      <div className="intro">
        <h1>
          Protocol <em>Library</em>
        </h1>
        <p>Explore common protocols by layer and see what each one does.</p>
      </div>
      <div className="filters">
        <input
          type="search"
          aria-label="Search protocols"
          placeholder="Search protocols…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Filter by layer"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {["All layers", ...new Set(protocols.map((entry) => entry[1]))].map(
            (layer) => (
              <option key={layer}>{layer}</option>
            ),
          )}
        </select>
      </div>
      <div className="cards">
        {filtered.map(([name, layer, use, details, port]) => (
          <article key={name} className="panel detail protocol">
            <span className="tag">{layer}</span>
            <h2>{name}</h2>
            <p>{use}</p>
            <button
              className="secondary"
              aria-expanded={selected === name}
              onClick={() => setSelected(selected === name ? undefined : name)}
            >
              {selected === name ? "Hide details" : "View details"}
            </button>
            {selected === name && (
              <>
                <p>{details}</p>
                <small>{port}</small>
                {Object.hasOwn(flows, name) && (
                  <button
                    className="primary launch"
                    onClick={() => onOpenVisualizer(name as Flow)}
                  >
                    Open in Visualizer
                  </button>
                )}
              </>
            )}
          </article>
        ))}
      </div>
      {filtered.length === 0 && (
        <p role="status">No protocols match your search.</p>
      )}
    </>
  );
}
