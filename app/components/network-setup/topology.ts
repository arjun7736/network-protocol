import type { ServiceProtocol } from "./connectionString";
import { ipv4 } from "./ipv4";

export const deviceKinds = ["client", "switch", "router", "server"] as const;
export type DeviceKind = (typeof deviceKinds)[number];
export type Point = { x: number; y: number };
export type Device = Point & {
  id: number;
  kind: DeviceKind;
  name: string;
  address: string;
  prefix: string;
  service: ServiceProtocol;
  port: string;
};
export type Cable = readonly [number, number];
export type TestResult = { message: string; path?: number[] };

export function cableJoins([a, b]: Cable, first: number, second: number) {
  return (a === first && b === second) || (a === second && b === first);
}

export function createDevice(
  id: number,
  kind: DeviceKind,
  point: Point,
): Device {
  const name = kind[0].toUpperCase() + kind.slice(1);
  return {
    id,
    kind,
    name: `${name} ${id}`,
    ...point,
    address: "",
    prefix: "24",
    service: "https",
    port: "443",
  };
}

function subnet(device: Device) {
  const address = ipv4(device.address);
  const prefix = Number(device.prefix);
  if (
    address === null ||
    !/^\d+$/.test(device.prefix) ||
    prefix < 1 ||
    prefix > 30
  )
    return;
  const size = 2 ** (32 - prefix);
  const host = address % size;
  if (host === 0 || host === size - 1) return;
  return {
    address,
    contains: (other: number) =>
      Math.floor(other / size) === Math.floor(address / size),
  };
}

function ethernetPath(
  devices: Device[],
  cables: Cable[],
  start: number,
  end: number,
) {
  const kinds = new Map(devices.map(({ id, kind }) => [id, kind]));
  const neighbors = new Map<number, number[]>();
  for (const [first, second] of cables) {
    if (!neighbors.has(first)) neighbors.set(first, []);
    if (!neighbors.has(second)) neighbors.set(second, []);
    neighbors.get(first)?.push(second);
    neighbors.get(second)?.push(first);
  }
  const queue = [start];
  const previous = new Map<number, number>([[start, start]]);
  for (const current of queue) {
    for (const next of neighbors.get(current) ?? []) {
      if (previous.has(next) || (next !== end && kinds.get(next) !== "switch"))
        continue;
      previous.set(next, current);
      if (next === end) {
        const path = [end];
        for (let id = current; id !== start; id = previous.get(id)!)
          path.push(id);
        return [start, ...path.reverse()];
      }
      queue.push(next);
    }
  }
}

export function testConnection(
  devices: Device[],
  cables: Cable[],
  clientId: number,
  serverId: number,
): TestResult {
  const client = devices.find(
    ({ id, kind }) => id === clientId && kind === "client",
  );
  const server = devices.find(
    ({ id, kind }) => id === serverId && kind === "server",
  );
  if (!client || !server)
    return { message: "Add and select a client and server to test." };
  const clientNetwork = subnet(client);
  const serverNetwork = subnet(server);
  if (!clientNetwork || !serverNetwork)
    return {
      message:
        "Give both devices a usable IPv4 address and a prefix from 1 to 30.",
    };
  if (clientNetwork.address === serverNetwork.address)
    return { message: "The client and server need different IPv4 addresses." };
  const duplicates = [client, server].find((device) =>
    devices.some(
      (other) =>
        other.id !== device.id &&
        other.kind !== "switch" &&
        ipv4(other.address) === ipv4(device.address) &&
        ethernetPath(devices, cables, device.id, other.id),
    ),
  );
  if (duplicates)
    return {
      message: `${duplicates.name} shares its IPv4 address with another device on its Ethernet network.`,
    };
  if (
    !clientNetwork.contains(serverNetwork.address) ||
    !serverNetwork.contains(clientNetwork.address)
  ) {
    return {
      message:
        "The devices disagree about whether they are on the same subnet, or they are on different subnets. Use addresses in the same subnet for this local test. For a routed example, open IPv4 subnet practice.",
    };
  }
  const path = ethernetPath(devices, cables, client.id, server.id);
  if (!path)
    return {
      message:
        "There is no Ethernet path. Connect the client and server directly or through one or more switches. Routers separate Ethernet networks.",
    };
  return {
    message:
      "The client and server are on the same subnet. The client can use ARP to find the server and send traffic over the Ethernet path shown.",
    path,
  };
}
