import Icon from "../Icon";
import type { CanvasNode, CanvasSelection, Device, Section } from "./types";

type CanvasInspectorProps = {
  nodes: CanvasNode[];
  sections: readonly Section[];
  selection?: CanvasSelection;
  onSelect: (selection?: CanvasSelection) => void;
  onAddressChange: (device: Device, address: string) => void;
  onRenameSection: (id: number, name: string) => void;
  onRemoveSection: (id: number) => void;
};

export default function CanvasInspector({
  nodes,
  sections,
  selection,
  onSelect,
  onAddressChange,
  onRenameSection,
  onRemoveSection,
}: CanvasInspectorProps) {
  const device = selection && "device" in selection
    ? nodes.find(({ name }) => name === selection.device)
    : undefined;
  const section = selection && "section" in selection
    ? sections.find(({ id }) => id === selection.section)
    : undefined;

  return (
    <aside className="visualizer-inspector" aria-labelledby="canvas-inspector-title">
      <h2 id="canvas-inspector-title"><Icon name="layers" size={18} /> Canvas layers</h2>
      <div className="inspector-layers">
        <section className="inspector-group" aria-labelledby="canvas-devices-title">
          <h3 id="canvas-devices-title">Devices <span>{nodes.length}</span></h3>
          <ul>
            {nodes.map(({ name, address }) => (
              <li key={name}>
                <button
                  type="button"
                  className={`inspector-item node-${name.toLowerCase()}`}
                  aria-pressed={device?.name === name}
                  onClick={() => onSelect({ device: name })}
                >
                  <span className="device-symbol"><Icon name={name.toLowerCase()} size={16} /></span>
                  <span className="device-copy">
                    <strong>{name}</strong>
                    <small title={address}>{address || "No address"}</small>
                  </span>
                  <Icon name="chevron" size={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="inspector-group" aria-labelledby="canvas-sections-title">
          <h3 id="canvas-sections-title">Sections <span>{sections.length}</span></h3>
          {sections.length ? (
            <ul>
              {sections.map(({ id, name }) => (
                <li key={id}>
                  <button
                    type="button"
                    className="inspector-item inspector-section"
                    aria-pressed={section?.id === id}
                    onClick={() => onSelect({ section: id })}
                  >
                    <span className="device-symbol"><Icon name="section" size={16} /></span>
                    <strong title={name}>{name.trim() || "Untitled section"}</strong>
                    <Icon name="chevron" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="inspector-empty">Add a section to label an area of the canvas.</p>
          )}
        </section>
      </div>
      {(device || section) && (
        <div className="inspector-properties">
          <div>
            <h3>{device ? `${device.name} settings` : "Section settings"}</h3>
            <button type="button" className="secondary icon-button" aria-label="Close settings" onClick={() => onSelect()}>
              <Icon name="close" size={16} />
            </button>
          </div>
          {device && (
            <label>
              Address
              <input value={device.address} maxLength={45} onChange={(event) => onAddressChange(device.name, event.target.value)} />
            </label>
          )}
          {section && (
            <>
              <label>
                Section name
                <input value={section.name} maxLength={40} onChange={(event) => onRenameSection(section.id, event.target.value)} />
              </label>
              <button type="button" className="secondary remove-section" onClick={() => onRemoveSection(section.id)}>
                <Icon name="trash" size={15} /> Remove section
              </button>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
