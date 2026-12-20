import { useEffect, useRef, useState, type PointerEvent } from "react";
import { flows, type Flow } from "../../protocols";
import Icon from "../Icon";
import CanvasInspector from "./CanvasInspector";
import NetworkCanvas from "./NetworkCanvas";
import PacketDetails from "./PacketDetails";
import ScenarioEditor from "./ScenarioEditor";
import {
  availableSectionPosition,
  clamp,
  defaultSections,
  resizeSection,
  sectionAt,
  sectionPosition,
  sectionSize,
} from "./sections";
import type { CanvasSelection, Device, Endpoint, Packet, Point, Section } from "./types";
import "./visualizer.css";

const defaultPositions: Record<Device, Point> = {
  Client: { x: 17, y: 44 },
  Router: { x: 43, y: 44 },
  DNS: { x: 79.5, y: 69 },
  Server: { x: 79.5, y: 44 },
};

const defaultAddresses = {
  Client: "192.168.1.10",
  Router: "192.168.1.1",
  DNS: "192.0.2.53",
  Server: "203.0.113.10",
};

export default function ConnectionVisualizer({
  visible,
  flowRequest,
  expanded,
  onToggleExpanded,
}: {
  visible: boolean;
  flowRequest?: { flow: Flow };
  expanded: boolean;
  onToggleExpanded: () => void;
}) {
  const [handledRequest, setHandledRequest] = useState(flowRequest);
  const [flow, setFlow] = useState<Flow>("HTTPS");
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [addresses, setAddresses] = useState(defaultAddresses);
  const [customFlows, setCustomFlows] = useState<Partial<Record<Flow, Packet[]>>>({});
  const [editing, setEditing] = useState(false);
  const [layouts, setLayouts] = useState<Partial<Record<Flow, Partial<Record<Device, Point>>>>>({});
  const [sectionLayouts, setSectionLayouts] = useState<Partial<Record<Flow, Section[]>>>({});
  const nextSectionId = useRef(2);
  const canvas = useRef<HTMLDivElement>(null);
  const sectionDrag = useRef<{ pointer: number; start: Point; moved: boolean }>(null);
  const [sectionPreview, setSectionPreview] = useState<Point>();
  const editor = useRef<HTMLDivElement>(null);
  const editorToggle = useRef<HTMLButtonElement>(null);
  const [selection, setSelection] = useState<CanvasSelection>();
  const [interval, setIntervalMs] = useState(1250);
  const packets: readonly Packet[] = customFlows[flow] ?? flows[flow];
  const sections = sectionLayouts[flow] ?? defaultSections;
  const targets: Endpoint[] = [
    ...(flow === "HTTPS" || flow === "DNS" ? ["DNS" as const] : []),
    ...(flow !== "DNS" ? ["Server" as const] : []),
  ];
  const active = packets[step];
  const last = packets.length - 1;
  const status = playing ? "Running" : step === last ? "Complete" : step < 0 ? "Ready" : "Paused";

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === last) setPlaying(false);
    }, interval);
    return () => window.clearTimeout(timer);
  }, [playing, step, last, interval, visible]);

  useEffect(() => {
    if (editing && visible) editor.current?.focus();
  }, [editing, visible]);

  function changeFlow(next: Flow) {
    setFlow(next);
    setSelection(undefined);
    reset();
  }

  function reset() {
    setPlaying(false);
    setStep(-1);
  }

  function run() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step < 0 || step === last) setStep(0);
    setPlaying(last > 0);
  }

  function updatePackets(next: Packet[]) {
    setCustomFlows((previous) => ({ ...previous, [flow]: next }));
    reset();
  }

  function position(name: Device) {
    return layouts[flow]?.[name] ?? defaultPositions[flow === "DNS" && name === "DNS" ? "Server" : name];
  }

  function moveDevice(name: Device, point: Point) {
    setLayouts((previous) => ({
      ...previous,
      [flow]: {
        ...previous[flow],
        [name]: { x: clamp(point.x, 12, 88), y: clamp(point.y, 11, 89) },
      },
    }));
  }

  function updateSections(update: (sections: readonly Section[]) => Section[]) {
    setSectionLayouts((previous) => ({
      ...previous,
      [flow]: update(previous[flow] ?? defaultSections),
    }));
  }

  function addSection(point?: Point) {
    const id = nextSectionId.current++;
    updateSections((current) => [
      ...current,
      {
        id,
        name: `Section ${id - defaultSections.length + 1}`,
        ...sectionSize,
        ...(point ?? availableSectionPosition(current, id)),
      },
    ]);
    select({ section: id });
  }

  function sectionDropPoint(event: PointerEvent<HTMLDivElement>) {
    const drag = sectionDrag.current;
    if (drag?.pointer !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.start.x, event.clientY - drag.start.y) < 5) return;
    drag.moved = true;
    const bounds = canvas.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    if (x >= 0 && x <= 100 && y >= 0 && y <= 100) return sectionAt({ x, y });
  }

  function clearSectionPreview(event: PointerEvent<HTMLDivElement>) {
    if (sectionDrag.current?.pointer !== event.pointerId) return;
    sectionDrag.current = null;
    setSectionPreview(undefined);
  }

  function changeSection(id: number, update: (section: Section) => Section) {
    updateSections((current) => current.map((section) => section.id === id ? update(section) : section));
  }

  function select(item?: CanvasSelection) {
    setSelection(item);
    if (item) setPlaying(false);
  }

  const nodes = (["Client", "Router", ...targets] as const).map((name) => ({
    name,
    address: addresses[name],
    point: position(name),
  }));
  if (flowRequest && handledRequest !== flowRequest) {
    setHandledRequest(flowRequest);
    changeFlow(flowRequest.flow);
  }

  function changeAddress(device: Device, address: string) {
    setAddresses((previous) => ({ ...previous, [device]: address }));
  }

  function restoreDefaults() {
    setAddresses(defaultAddresses);
    setLayouts((previous) => ({ ...previous, [flow]: undefined }));
    setSectionLayouts((previous) => ({ ...previous, [flow]: undefined }));
    setSelection(undefined);
    setIntervalMs(1250);
    setCustomFlows((previous) => ({ ...previous, [flow]: undefined }));
    reset();
  }

  function closeEditor() {
    setEditing(false);
    editorToggle.current?.focus();
  }

  return (
    <div className="visualizer">
      <div className="visualizer-heading">
        <div>
          <h1>Connection <em>Visualizer</em></h1>
          <p>Arrange your network and trace packets between devices.</p>
        </div>
        <button
          type="button"
          className="secondary workspace-expand"
          aria-label={expanded ? "Exit expanded view" : "Expand workspace"}
          onClick={onToggleExpanded}
        >
          <Icon name={expanded ? "collapse" : "expand"} size={16} />
          <span>{expanded ? "Exit expanded view" : "Expand workspace"}</span>
        </button>
      </div>
      <div
        className="visualizer-layout"
        onPointerMove={(event) => {
          if (sectionDrag.current?.pointer === event.pointerId) setSectionPreview(sectionDropPoint(event));
        }}
        onPointerUp={(event) => {
          if (sectionDrag.current?.pointer !== event.pointerId) return;
          const point = sectionDropPoint(event);
          const clicked = !sectionDrag.current.moved;
          clearSectionPreview(event);
          if (clicked || point) addSection(point);
        }}
        onPointerCancel={clearSectionPreview}
        onLostPointerCapture={clearSectionPreview}
      >
        <section className="visualizer-simulator" aria-labelledby="simulation-title">
          <header className="visualizer-toolbar">
            <div className="flow-tabs" role="group" aria-label="Simulation protocol">
              {(Object.keys(flows) as Flow[]).map((item) => (
                <button
                  type="button"
                  key={item}
                  aria-pressed={flow === item}
                  className={flow === item ? "selected" : ""}
                  onClick={() => changeFlow(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="visualizer-tools">
              <button
                ref={editorToggle}
                type="button"
                className="secondary edit-toggle"
                aria-expanded={editing}
                aria-controls={editing ? "scenario-editor" : undefined}
                onClick={() => {
                  if (editing) closeEditor();
                  else {
                    setPlaying(false);
                    setEditing(true);
                  }
                }}
              >
                <Icon name="settings" size={16} /> {editing ? "Close editor" : "Edit scenario"}
              </button>
              <button
                type="button"
                className="secondary add-section"
                title="Click to add a section, or drag this button onto the canvas"
                onClick={(event) => {
                  if (event.detail === 0) addSection();
                }}
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return;
                  sectionDrag.current = {
                    pointer: event.pointerId,
                    start: { x: event.clientX, y: event.clientY },
                    moved: false,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
              >
                <Icon name="plus" size={17} /> Add section
              </button>
            </div>
          </header>
          <div className="visualizer-board-heading">
            <h2 id="simulation-title"><Icon name="network" size={17} /> Network topology</h2>
            <span className="visualizer-preset">{customFlows[flow] ? "Custom sequence" : "Protocol preset"}</span>
          </div>
          <NetworkCanvas
            key={flow}
            nodes={nodes}
            router={position("Router")}
            sections={sections}
            step={step}
            active={active}
            selection={selection}
            canvas={canvas}
            preview={sectionPreview}
            onSelect={select}
            onMoveDevice={moveDevice}
            onMoveSection={(id, point) => changeSection(id, (section) => ({ ...section, ...sectionPosition(point, section) }))}
            onResizeSection={(id, size) => changeSection(id, (section) => resizeSection(section, size))}
          />
          <div className="controls visualizer-playback">
            <button type="button" className="primary" onClick={run}>
              <Icon name={playing ? "pause" : "play"} size={16} />
              {playing ? "Pause" : step === last ? "Replay simulation" : step < 0 ? "Run simulation" : "Resume"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={step === last}
              onClick={() => {
                setPlaying(false);
                setStep(step + 1);
              }}
            >
              Next step
            </button>
            <button type="button" className="secondary icon-button" onClick={reset} aria-label="Reset simulation" title="Reset simulation">
              <Icon name="reset" size={17} />
            </button>
            <div className="visualizer-progress">
              <span className="progress-text">Step {step + 1} / {packets.length}</span>
              <span className="status"><span className="dot" />{status}</span>
            </div>
          </div>
        </section>
        <CanvasInspector
          nodes={nodes}
          sections={sections}
          selection={selection}
          onSelect={select}
          onAddressChange={changeAddress}
          onRenameSection={(id, name) => changeSection(id, (section) => ({ ...section, name }))}
          onRemoveSection={(id) => {
            updateSections((current) => current.filter((section) => section.id !== id));
            setSelection(undefined);
          }}
        />
      </div>
      {editing && (
        <div ref={editor} tabIndex={-1} className="scenario-editor-anchor">
          <ScenarioEditor
            key={flow}
            flow={flow}
            devices={nodes.map(({ name }) => name)}
            targets={targets}
            addresses={addresses}
            interval={interval}
            packets={packets}
            onAddressChange={changeAddress}
            onSpeedChange={setIntervalMs}
            onPacketsChange={updatePackets}
            onRestoreDefaults={restoreDefaults}
            onPause={() => setPlaying(false)}
            onClose={closeEditor}
          />
        </div>
      )}
      <PacketDetails flow={flow} packets={packets} step={step} />
    </div>
  );
}
