"use client";

import { useState } from "react";
import Icon from "./Icon";
import BasicsLessons from "./BasicsLessons";
import ProtocolLibrary from "./ProtocolLibrary";
import NetworkSetup from "./NetworkSetup";
import PipelinePlayground from "./pipeline/PipelinePlayground";
import ConnectionVisualizer from "./visualizer/ConnectionVisualizer";
import type { Flow } from "../protocols";

const navigation = [
  ["visualizer", "Connection Visualizer", "activity"],
  ["learn", "Learn the Basics", "book"],
  ["library", "Protocol Library", "layers"],
  ["setup", "Network Setup", "settings"],
  ["pipeline", "CI/CD Playground", "pipeline"],
] as const;
type View = (typeof navigation)[number][0];
export default function Workspace() {
  const [view, setView] = useState<View>("visualizer");
  const [flowRequest, setFlowRequest] = useState<{ flow: Flow }>();
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className={
        view === "visualizer"
          ? `shell visualizer-shell${expanded ? " visualizer-expanded" : ""}`
          : "shell"
      }
    >
      <aside className="sidebar">
        <button className="brand" onClick={() => setView("visualizer")}>
          <span className="brand-icon">
            <Icon name="network" size={23} />
          </span>
          <span>
            Protocol<span className="mint-text">Lab</span>
            <small>NETWORKING ACADEMY</small>
          </span>
        </button>
        <nav aria-label="Main navigation">
          <p className="nav-label">WORKSPACE</p>
          {navigation.map(([id, name, icon]) => (
            <button
              key={id}
              className={view === id ? "nav active" : "nav"}
              title={name}
              aria-current={view === id ? "page" : undefined}
              onClick={() => setView(id)}
            >
              <Icon name={icon} size={18} />
              {name}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="dot" />
          Browser-based lab
        </div>
      </aside>
      <main>
        <header className="top">
          <span>
            Workspace <span className="divider">/</span>{" "}
            <strong>{navigation.find(([id]) => id === view)?.[1]}</strong>
          </span>
          <span className="mode">
            <Icon name="terminal" size={15} /> Interactive lab
          </span>
        </header>
        <div className="content">
          <div hidden={view !== "visualizer"}>
            <ConnectionVisualizer
              visible={view === "visualizer"}
              flowRequest={flowRequest}
              expanded={expanded}
              onToggleExpanded={() => setExpanded((previous) => !previous)}
            />
          </div>
          <div hidden={view !== "learn"}>
            <BasicsLessons onOpenVisualizer={() => setView("visualizer")} />
          </div>
          <div hidden={view !== "library"}>
            <ProtocolLibrary
              onOpenVisualizer={(flow) => {
                setFlowRequest({ flow });
                setView("visualizer");
              }}
            />
          </div>
          <div hidden={view !== "setup"}>
            <NetworkSetup />
          </div>
          <div hidden={view !== "pipeline"}>
            <PipelinePlayground
              onOpenVisualizer={() => {
                setFlowRequest({ flow: "HTTPS" });
                setView("visualizer");
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
