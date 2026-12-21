const icons: Record<string, string> = {
  network: "M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4",
  book: "M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14",
  layers: "m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  activity: "M2 12h5l3-7 4 14 3-7h5",
  settings: "M4 7h16M4 17h16M9 4v6M15 14v6",
  client: "M3 4h18v12H3zM8 21h8M12 16v5",
  server: "M4 4h16v7H4zM4 13h16v7H4zM7 7.5h1m-1 9h1",
  dns: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20",
  switch: "M3 8h18v8H3zM7 12h1m3 0h1m3 0h1m3 0h.1",
  cable: "M3 4h5v5H3zM16 15h5v5h-5zM5.5 9v4a4 4 0 0 0 4 4H16",
  router: "M3 12h18v7H3zM7 15.5h1m3 0h1m4-3V5m-9 7V5",
  play: "m8 5 12 7-12 7z",
  pause: "M9 5v14m6-14v14",
  reset: "M4 11a8 8 0 1 1 2 7M4 5v6h6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  terminal: "m5 6 6 6-6 6m9 0h6",
  git: "M6 7v10m12-10a5 5 0 0 1-5 5H6M8 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  pipeline: "M6 7h.01M6 17h.01M18 12h.01M9 7h3l3 5M9 17h3l3-5M3 4h6v6H3zM3 14h6v6H3zM15 9h6v6h-6z",
  package: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9M8 5.25l8 4.5",
  check: "m5 12 4 4L19 6",
  deploy: "M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",
  cloud: "M6 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.6-.7A4.4 4.4 0 0 1 17.5 18H6Z",
  plus: "M12 5v14M5 12h14",
  section: "M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M9 12h6",
  grip: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
  resize: "M20 9v11H9m7-4h-4m4 0v-4",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  collapse: "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5",
  close: "m6 6 12 12M18 6 6 18",
  chevron: "m9 6 6 6-6 6",
  trash: "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
};
export default function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
