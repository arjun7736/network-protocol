# Protocol Lab

Protocol Lab is a browser-based networking lab for beginners. Follow an HTTPS request from DNS lookup to server response, learn what each protocol does, and build a virtual Ethernet network to see how addresses, cables, and service ports affect connectivity. The lab simulates traffic between virtual devices in your browser.

## What you can do

- **Connection Visualizer** lets you play or step through HTTPS, TCP, DNS, UDP, and ICMP exchanges. The packet log records each step and explains what happened.
- **Learn the Basics** covers clients and servers, IP addresses and ports, switches and routers, encapsulation, and what happens when you open a URL. Each lesson includes a short knowledge check.
- **Protocol Library** lets you search common networking protocols and filter them by layer. Entries with a simulation link directly to the visualizer.
- **Network Setup** lets you add virtual clients, switches, routers, and servers, connect them with Ethernet cables, and test a local path or a service connection string. The separate **IPv4 subnet practice** exercise shows when a client sends traffic directly and when it uses a default gateway.
- **CI/CD Playground** lets you configure a virtual HTTP service and run it through Build, Test, Deploy, and Verify. Compare single-server, regional, and AWS-style multi-region deployments under simulated traffic and outages.

## Try a connection test

1. Open **Network Setup** and select **Load example LAN** to add a client, a switch, and a server.
2. Select **Test connection** with the prefilled HTTPS address. The lab highlights the path across the switch.
3. Change the port in the connection string from `443` to `8443` and run the test again. The result confirms that the server is reachable and identifies the port mismatch.

## Deploy and test a virtual service

1. Open **CI/CD Playground**, pick a deployment scale, and configure a response for your service route.
2. Select **Run pipeline**. A release starts serving simulated HTTPS requests after its health check passes.
3. Run a traffic test against the service route. Increase requests per second or simulate a zone or region outage to see how many requests the remaining replicas can serve.
4. Select **Simulate a port mismatch** and rerun the pipeline. Inspect the verification result, then match the health check port to the service port and try again.

Deployments, request responses, and capacity figures are simulated in your browser.

### Build a custom hosting workflow

1. In **CI/CD Playground**, switch to **Custom workflow**. Drag or select a component to add it and open its settings. Use the arrow buttons to reorder steps with a keyboard or touchscreen.
2. Load the example to try a full deployment from provisioning hosts and cloning a Git branch through installing dependencies, building, testing, starting the service, configuring Nginx, and verifying the release.
3. Use **Edit** on a step or **Edit all steps** to change its configuration. Set the operating system, vCPUs, RAM, disk, and replica limits in **Provision hosts**. Edit the Git branch, install command, test expectations, and runtime settings in their own steps.
4. Run the pipeline and test the deployed service. The example uses Nginx port `443` and app port `3000`. Edit **Configure Nginx** and set the upstream to `3001` to see a simulated `502 Bad Gateway` during verification, then restore it to `3000`.

The playground models Git checkout, npm commands, and Nginx locally in the browser.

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
