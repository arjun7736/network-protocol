import { portNumber, testConnectionString } from "../network-setup/connectionString";
import { createDevice } from "../network-setup/topology";

export const profiles = {
  single: {
    label: "Single server",
    description: "1 host · Direct connection",
    ingress: "Direct HTTPS",
    icon: "server",
    regions: ["Local lab"],
    zonesPerRegion: 1,
    minReplicasPerZone: 1,
    maxReplicasPerZone: 1,
  },
  regional: {
    label: "Regional cluster",
    description: "2 zones · Load balancing",
    ingress: "Regional load balancer",
    icon: "network",
    regions: ["US East"],
    zonesPerRegion: 2,
    minReplicasPerZone: 1,
    maxReplicasPerZone: 8,
  },
  global: {
    label: "AWS-style multi-region",
    description: "3 regions · Autoscaling and failover",
    ingress: "Global traffic router",
    icon: "cloud",
    regions: ["US East", "Europe", "Asia Pacific"],
    zonesPerRegion: 2,
    minReplicasPerZone: 2,
    maxReplicasPerZone: 50,
  },
} as const;

export type Profile = keyof typeof profiles;

export type ServiceConfig = {
  profile: Profile;
  name: string;
  format: "json" | "text";
  route: string;
  body: string;
  servicePort: string;
  healthPort: string;
  healthPath: string;
};

export const exampleConfig: ServiceConfig = {
  profile: "single",
  name: "orders-api",
  format: "json",
  route: "/orders",
  body: '{\n  "orders": [\n    { "id": 101, "status": "ready" }\n  ]\n}',
  servicePort: "443",
  healthPort: "443",
  healthPath: "/health",
};

export const stages = {
  clone: { name: "Clone repository", description: "git clone", icon: "git", duration: 460 },
  install: { name: "Install dependencies", description: "npm ci", icon: "layers", duration: 520 },
  build: { name: "Build", description: "Package the service", icon: "package", duration: 480 },
  test: { name: "Test", description: "Check the response route", icon: "check", duration: 520 },
  deploy: { name: "Deploy", description: "Provision a candidate release", icon: "deploy", duration: 680 },
  start: { name: "Start service", description: "npm start", icon: "terminal", duration: 580 },
  proxy: { name: "Configure Nginx", description: "Set up the reverse proxy", icon: "router", duration: 540 },
  verify: { name: "Verify", description: "Probe before sending traffic", icon: "activity", duration: 560 },
} as const;

type Stage = keyof typeof stages;
export const guidedStages = ["build", "test", "deploy", "verify"] as const;
export const workflowStages = ["deploy", "clone", "install", "build", "test", "start", "proxy", "verify"] as const;
export type WorkflowStage = (typeof workflowStages)[number];

export const workflowDetails = {
  deploy: { name: "Provision hosts", command: "Allocate compute" },
  clone: { name: stages.clone.name, command: "git clone" },
  install: { name: stages.install.name, command: "npm ci" },
  build: { name: "Build project", command: "npm run build" },
  test: { name: "Run tests", command: "npm test" },
  start: { name: stages.start.name, command: "npm start" },
  proxy: { name: stages.proxy.name, command: "proxy_pass" },
  verify: { name: "Verify deployment", command: "GET health check" },
} satisfies Record<WorkflowStage, { name: string; command: string }>;

export type GitSource = { repository: string; branch: string };
export type ProxyConfig = { listenPort: string; upstreamPort: string };
export type HostConfig = {
  os: "Ubuntu" | "Debian" | "Alpine";
  vcpus: number;
  memoryGiB: number;
  diskGiB: number;
  minReplicas?: number;
  maxReplicas?: number;
};
export type WorkflowSettings = {
  hosts: HostConfig;
  source: GitSource;
  install: { command: "npm ci" | "npm install"; hasLockfile: boolean };
  test: { path: string; status: 200 | 404 };
  runtime: { port: string; workers: number; memoryGiB: number; diskGiB: number };
  proxy: ProxyConfig;
};

export const exampleWorkflowSettings: WorkflowSettings = {
  hosts: { os: "Ubuntu", vcpus: 2, memoryGiB: 4, diskGiB: 20 },
  source: { repository: "https://git.example.test/team/orders-api.git", branch: "main" },
  install: { command: "npm ci", hasLockfile: true },
  test: { path: "", status: 200 },
  runtime: { port: "3000", workers: 1, memoryGiB: 1, diskGiB: 2 },
  proxy: { listenPort: "443", upstreamPort: "3000" },
};

export type Release = { version: number; config: ServiceConfig; proxy?: ProxyConfig; hosts?: HostConfig; workers?: number };
type StageResult = { ok: boolean; detail: string };
type ProbeResponse = { status: 200 | 404 | 502 | null; detail: string; body?: string };
export type PipelineRun = {
  candidate: Release;
  steps: readonly Stage[];
  results: StageResult[];
  workflow?: WorkflowSettings;
};
export type Deployments = { run?: PipelineRun; current?: Release; previous?: Release };
export type Outage = "none" | "zone" | "region";

const routePattern = /^\/(?:[a-zA-Z0-9._~-]+\/)*[a-zA-Z0-9._~-]*$/;
const workerCapacity = 100;
const runner = { ...createDevice(1, "client", { x: 0, y: 0 }), name: "Pipeline runner", address: "192.168.1.10" };
const host = { ...createDevice(2, "server", { x: 0, y: 0 }), address: "192.168.1.20" };

export function runningStage(run?: PipelineRun) {
  if (!run || run.results.length === run.steps.length || run.results.some((result) => !result.ok)) return;
  return run.results.length;
}

export function publicPort(release: Release) {
  return release.proxy?.listenPort ?? release.config.servicePort;
}

export function endpoint(release: Release) {
  return `https://${release.config.name}.lab.test:${Number(publicPort(release))}`;
}

export function replicaLimits(profileId: Profile, hosts?: HostConfig) {
  const profile = profiles[profileId];
  if (profileId === "single") return { min: 1, max: 1 };
  return { min: hosts?.minReplicas ?? profile.minReplicasPerZone, max: hosts?.maxReplicas ?? profile.maxReplicasPerZone };
}

export function replicaCapacity(hosts?: HostConfig, workers = 1) {
  return Math.min(hosts?.vcpus ?? 1, workers) * workerCapacity;
}

function probe(release: Release, port: string, path: string): ProbeResponse {
  const { config, proxy } = release;
  const server = { ...host, name: config.name, port: publicPort(release) };
  const connection = testConnectionString([runner, server], [[runner.id, server.id]], runner.id, `https://${server.address}:${port}`);
  if (!connection.path) {
    const listener = proxy ? `Nginx is listening on port ${proxy.listenPort}. ` : "";
    return { status: null, detail: listener + connection.message };
  }

  if (proxy && Number(proxy.upstreamPort) !== Number(config.servicePort)) {
    return {
      status: 502,
      detail: `Nginx returned 502 Bad Gateway. It forwards to port ${proxy.upstreamPort}, but the app listens on ${config.servicePort}.`,
    };
  }

  return applicationResponse(release, path);
}

function applicationResponse(release: Release, path: string): ProbeResponse {
  const { config } = release;
  if (path === "/health") {
    return {
      status: 200,
      detail: "Health endpoint returned 200 OK.",
      body: JSON.stringify({ status: "ok", service: config.name, version: release.version }, null, 2),
    };
  }

  if (path === config.route) {
    return { status: 200, detail: "The deployed service returned 200 OK.", body: config.body };
  }

  return { status: 404, detail: `The service is reachable. The route ${path} returned 404 Not Found.`, body: '{"error":"Route not found"}' };
}

const prerequisites: Partial<Record<Stage, readonly WorkflowStage[]>> = {
  install: ["clone"],
  build: ["install"],
  test: ["build"],
  start: ["build", "deploy"],
  verify: ["start"],
};

function cloneSource(source?: GitSource): StageResult {
  if (!source) return { ok: false, detail: "Enter a Git repository URL and branch." };

  const repository = URL.canParse(source.repository) ? new URL(source.repository) : null;
  if (
    !repository || repository.protocol !== "https:" || repository.username || repository.password ||
    repository.search || repository.hash || repository.pathname.split("/").filter(Boolean).length < 2
  ) {
    return { ok: false, detail: "Use an HTTPS clone URL such as https://git.example.test/team/orders-api.git." };
  }

  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(source.branch)) {
    return { ok: false, detail: "Enter a branch name such as main or release/staging." };
  }
  return { ok: true, detail: `git clone checked out ${source.branch} from ${repository.host}${repository.pathname} in the simulation.` };
}

function executeStage(stage: Stage, run: PipelineRun): StageResult {
  const { candidate: release, workflow } = run;
  const { config, proxy, hosts } = release;
  if (workflow) {
    const completed = run.steps.slice(0, run.results.length);
    const missing = prerequisites[stage]?.find((step) => !completed.includes(step));
    if (missing) return { ok: false, detail: `Place ${workflowDetails[missing].name} before ${workflowDetails[stage].name}.` };
  }

  switch (stage) {
    case "clone":
      return cloneSource(workflow?.source);
    case "install": {
      const command = workflow?.install.command ?? "npm ci";
      if (command === "npm ci" && workflow?.install.hasLockfile === false) {
        return { ok: false, detail: "npm ci requires a lockfile. Enable the simulated lockfile or switch to npm install." };
      }
      return { ok: true, detail: `${command} installed the simulated project dependencies.` };
    }
    case "build": {
      if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(config.name)) {
        return { ok: false, detail: "Use a lowercase service name with letters, numbers, or internal hyphens." };
      }
      if (!workflow && (portNumber(config.servicePort) === undefined || portNumber(config.healthPort) === undefined)) {
        return { ok: false, detail: "Set both ports to whole numbers from 1 to 65535." };
      }
      if (config.format === "json") {
        try {
          JSON.parse(config.body);
        } catch {
          return { ok: false, detail: "The response body contains invalid JSON." };
        }
      }
      return { ok: true, detail: `Packaged ${config.name} as release v${release.version}.` };
    }
    case "test": {
      if (!routePattern.test(config.route) || config.route === "/health") {
        return { ok: false, detail: "Give the service a path like /orders. The lab reserves /health for health checks." };
      }
      if (!config.body.trim()) return { ok: false, detail: "Add a response body for the service route." };
      if (workflow) {
        const path = workflow.test.path.trim() || config.route;
        if (!routePattern.test(path)) return { ok: false, detail: "Use a request path such as /orders in Run tests." };
        const { status } = applicationResponse(release, path);
        const expected = workflow.test.status;
        return status === expected
          ? { ok: true, detail: `GET ${path} returned the expected HTTP ${status}.` }
          : { ok: false, detail: `GET ${path} returned HTTP ${status}. The test expected HTTP ${expected}.` };
      }
      if (!routePattern.test(config.healthPath)) return { ok: false, detail: "Enter a health check path such as /health." };
      return { ok: true, detail: `Validated the GET ${config.route} route and the response body.` };
    }
    case "deploy": {
      const profile = profiles[config.profile];
      const { min, max } = replicaLimits(config.profile, hosts);
      if (min > max) return { ok: false, detail: "Set the minimum replicas per zone to a value at or below the maximum." };
      const replicas = profile.regions.length * profile.zonesPerRegion * min;
      const count = `${replicas} ${replicas === 1 ? "replica" : "replicas"}`;
      const size = hosts ? ` Each host runs ${hosts.os} with ${hosts.vcpus} vCPUs, ${hosts.memoryGiB} GiB RAM, and ${hosts.diskGiB} GiB disk.` : "";
      return { ok: true, detail: `Provisioned ${count} for the candidate release.${size}` };
    }
    case "start": {
      const runtime = workflow?.runtime;
      if (portNumber(config.servicePort) === undefined) return { ok: false, detail: "Set the app port to a whole number from 1 to 65535." };
      if (runtime && hosts) {
        if (runtime.memoryGiB > hosts.memoryGiB) {
          return { ok: false, detail: `The app needs ${runtime.memoryGiB} GiB RAM per replica. Each host has ${hosts.memoryGiB} GiB.` };
        }
        if (runtime.diskGiB > hosts.diskGiB) {
          return { ok: false, detail: `The app needs ${runtime.diskGiB} GiB disk per replica. Each host has ${hosts.diskGiB} GiB.` };
        }
      }
      return { ok: true, detail: `npm start launched ${config.name} on port ${config.servicePort} with ${runtime?.workers ?? 1} worker processes per replica.` };
    }
    case "proxy": {
      if (!proxy || portNumber(proxy.listenPort) === undefined || portNumber(proxy.upstreamPort) === undefined) {
        return { ok: false, detail: "Enter Nginx listener and upstream ports from 1 to 65535." };
      }
      if (Number(proxy.listenPort) === Number(config.servicePort)) {
        return { ok: false, detail: "Nginx and the app would bind the same local port. Give the Nginx listener a separate port." };
      }
      return { ok: true, detail: `Nginx listens on port ${proxy.listenPort} and forwards requests to 127.0.0.1:${proxy.upstreamPort}.` };
    }
    case "verify": {
      if (run.results.length !== run.steps.length - 1) {
        return { ok: false, detail: "Move Verify deployment to the end of the workflow to check the final configuration." };
      }
      if (portNumber(config.healthPort) === undefined) return { ok: false, detail: "Set the health check port to a whole number from 1 to 65535." };
      if (!routePattern.test(config.healthPath)) return { ok: false, detail: "Enter a health check path such as /health." };
      const response = probe(release, config.healthPort, config.healthPath);
      return response.status === 200
        ? { ok: true, detail: `GET ${config.healthPath} returned 200 OK. Release v${release.version} is serving traffic.` }
        : { ok: false, detail: `GET ${config.healthPath} on port ${config.healthPort}. ${response.detail}` };
    }
  }
}

export function advancePipeline(state: Deployments): Deployments {
  const run = state.run;
  const step = runningStage(run);
  if (!run || step === undefined) return state;
  const stage = run.steps[step];
  const result = executeStage(stage, run);
  const updatedRun = { ...run, results: [...run.results, result] };

  if (stage === "verify" && result.ok) {
    return { run: updatedRun, current: run.candidate, previous: state.current };
  }
  return { ...state, run: updatedRun };
}

export function regionHealth(profileId: Profile, outage: Outage) {
  const profile = profiles[profileId];
  return profile.regions.map((name, index) => {
    const offlineZones = { none: 0, zone: 1, region: profile.zonesPerRegion }[outage];
    return { name, zones: profile.zonesPerRegion, healthy: profile.zonesPerRegion - (index === 0 ? offlineZones : 0) };
  });
}

export function runTraffic(release: Release, path: string, rps: number, outage: Outage) {
  const { min, max } = replicaLimits(release.config.profile, release.hosts);
  const perReplica = replicaCapacity(release.hosts, release.workers);
  const healthyZones = regionHealth(release.config.profile, outage).reduce((sum, region) => sum + region.healthy, 0);
  const replicas = healthyZones === 0 ? 0 : healthyZones * Math.max(
    min,
    Math.min(max, Math.ceil(rps / (healthyZones * perReplica))),
  );
  const capacity = replicas * perReplica;
  const accepted = Math.min(rps, capacity);
  const response: ProbeResponse = healthyZones > 0
    ? probe(release, publicPort(release), path)
    : { status: null, detail: "The outage left no healthy targets. Restore a zone or deploy across multiple regions." };

  return {
    path,
    rps,
    outage,
    replicas,
    capacity,
    successful: response.status === 200 ? accepted : 0,
    overCapacity: healthyZones > 0 ? rps - accepted : 0,
    response,
  };
}

export type TrafficResult = ReturnType<typeof runTraffic>;
