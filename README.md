# Protocol Lab

Protocol Lab is a browser-based networking lab for beginners. Follow an HTTPS request from DNS lookup to server response, learn what each protocol does, and build a virtual Ethernet network to see how addresses, cables, and service ports affect connectivity. The lab simulates traffic between virtual devices in your browser.

## What you can do

- **Connection Visualizer** lets you play or step through HTTPS, TCP, DNS, UDP, and ICMP exchanges. The packet log records each step and explains what happened.
- **Learn the Basics** covers clients and servers, IP addresses and ports, switches and routers, encapsulation, and what happens when you open a URL. Each lesson includes a short knowledge check.
- **Protocol Library** lets you search common networking protocols and filter them by layer. Entries with a simulation link directly to the visualizer.
- **Network Setup** lets you add virtual clients, switches, routers, and servers, connect them with Ethernet cables, and test a local path or a service connection string. The separate **IPv4 subnet practice** exercise shows when a client sends traffic directly and when it uses a default gateway.

## Try a connection test

1. Open **Network Setup** and select **Load example LAN** to add a client, a switch, and a server.
2. Select **Test connection** with the prefilled HTTPS address. The lab highlights the path across the switch.
3. Change the port in the connection string from `443` to `8443` and run the test again. The result confirms that the server is reachable and identifies the port mismatch.

## Run locally

Protocol Lab is built with Next.js, React, and TypeScript. Use Node.js 20.9 or later and run these commands from the project directory.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build and lint

```bash
npm run lint
npm run build
```

The production build writes a static site to `out/`. Deploy that directory to a static web host.
