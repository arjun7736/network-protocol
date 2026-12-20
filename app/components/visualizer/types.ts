export type Endpoint = "Client" | "DNS" | "Server";
export type Device = Endpoint | "Router";
export type Point = { x: number; y: number };
export type Section = Point & {
  id: number;
  name: string;
  width: number;
  height: number;
};

export type CanvasSelection =
  | { device: Device }
  | { section: number };

export type CanvasNode = {
  name: Device;
  address: string;
  point: Point;
};

export type Packet = readonly [
  label: string,
  source: Endpoint,
  destination: Endpoint,
  explanation: string,
];
