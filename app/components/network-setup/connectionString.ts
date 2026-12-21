import { ipv4 } from "./ipv4";
import {
  testConnection,
  type Cable,
  type Device,
  type TestResult,
} from "./topology";

export const services = {
  https: 443,
  http: 80,
  ssh: 22,
  tcp: undefined,
} as const;
export type ServiceProtocol = keyof typeof services;

export function isServiceProtocol(value: string): value is ServiceProtocol {
  return Object.hasOwn(services, value);
}

export function portNumber(value: string) {
  const port = Number(value);
  return /^\d{1,5}$/.test(value) && port >= 1 && port <= 65535
    ? port
    : undefined;
}

export function testConnectionString(
  devices: Device[],
  cables: Cable[],
  clientId: number,
  connectionString: string,
): TestResult {
  const match = /^([a-z]+):\/\/([\d.]+)(?::(\d+))?(\/[^\s]*)?$/i.exec(
    connectionString.trim(),
  );
  if (!match || ipv4(match[2]) === null) {
    return {
      message:
        "Enter a connection string with a lab server’s IPv4 address, such as https://192.168.1.20:443. Use a URL without credentials.",
    };
  }
  const protocol = match[1].toLowerCase();
  if (!isServiceProtocol(protocol)) {
    return { message: "Choose an HTTPS, HTTP, SSH, or TCP connection string." };
  }
  const port =
    match[3] === undefined ? services[protocol] : portNumber(match[3]);
  if (port === undefined) {
    return {
      message:
        "Specify a port between 1 and 65535. TCP requires an explicit port.",
    };
  }
  const servers = devices.filter(
    (device) => device.kind === "server" && device.address.trim() === match[2],
  );
  if (servers.length !== 1) {
    return {
      message: servers.length
        ? "Multiple lab servers use this address. Assign unique IPv4 addresses."
        : "No lab server has this IPv4 address.",
    };
  }
  const server = servers[0];
  const result = testConnection(devices, cables, clientId, server.id);
  if (!result.path) return result;
  if (server.service !== protocol || portNumber(server.port) !== port) {
    return {
      message: `The server is reachable, but it has no configured ${protocol.toUpperCase()} service on port ${port}.`,
    };
  }
  return {
    message: `The lab client reached the configured ${protocol.toUpperCase()} service on port ${port}.`,
    path: result.path,
  };
}
