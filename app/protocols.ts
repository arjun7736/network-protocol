export const protocols = [
  ["HTTP", "Application", "Web requests", "A client sends a method and path. The server sends a status code and response body.", "TCP 80"],
  ["HTTPS", "Application", "Secure web", "HTTP protected by TLS. Your browser verifies the server’s certificate before exchanging encrypted application data.", "443"],
  ["DNS", "Application", "Name resolution", "A resolver looks up records such as the IP address for a domain name.", "UDP/TCP 53"],
  ["DHCP", "Application", "Automatic configuration", "A DHCP server leases network settings such as an IPv4 address, subnet mask, gateway, and DNS server.", "UDP 67/68 (IPv4)"],
  ["SSH", "Application", "Remote access", "Creates an encrypted session for remote administration and file transfers.", "TCP 22"],
  ["SMTP", "Application", "Sending mail", "Transfers email between servers and accepts outgoing mail from clients on a submission service.", "TCP 25 / 587"],
  ["IMAP", "Application", "Reading mail", "Synchronizes a server-side mailbox across devices.", "TCP 143 / 993"],
  ["FTP", "Application", "File transfer", "Uses separate control and data connections to transfer files. Base FTP sends credentials in clear text.", "TCP 21 (control)"],
  ["NTP", "Application", "Time synchronization", "A device exchanges timestamp messages with a time server to estimate clock offset.", "UDP 123"],
  ["SNMP", "Application", "Network management", "A manager reads device metrics and can receive notifications from agents.", "UDP 161 / 162"],
  ["MQTT", "Application", "Messaging", "Clients publish messages to topics on a broker, which forwards them to subscribers.", "TCP 1883 / 8883"],
  ["TLS", "Security", "Encryption and identity", "Authenticates peers and encrypts application traffic. HTTPS is one common use.", "Depends on application"],
  ["TCP", "Transport", "Reliable delivery", "Establishes a connection and delivers an ordered byte stream. Lost data can be retransmitted.", "IP protocol 6"],
  ["UDP", "Transport", "Datagrams", "Sends individual messages without a built-in handshake, delivery guarantee, or ordering guarantee.", "IP protocol 17"],
  ["QUIC", "Transport", "Encrypted streams", "Runs over UDP and provides encrypted, multiplexed streams for applications such as HTTP/3.", "UDP"],
  ["IPv4", "Internet", "32-bit addressing", "Routers use destination addresses to forward IPv4 packets across networks.", "32-bit addresses"],
  ["IPv6", "Internet", "128-bit addressing", "The newer version of IP uses larger addresses and ICMPv6 Neighbor Discovery on local links.", "128-bit addresses"],
  ["ICMP", "Internet", "Control messages", "Reports network conditions. Ping uses ICMP Echo Request and Echo Reply.", "No ports"],
  ["OSPF", "Routing", "Routing within a network", "Routers share link state and calculate shortest paths inside an autonomous system.", "IP protocol 89"],
  ["BGP", "Routing", "Routing between networks", "Networks advertise reachable prefixes and use policy to select routes.", "TCP 179"],
  ["ARP", "Link", "Local address lookup", "Finds the link-layer address associated with an IPv4 address on a local network.", "Local link"],
  ["Ethernet", "Link", "Wired networking", "Carries frames on a local link. A switch forwards frames based on destination MAC addresses.", "IEEE 802.3"],
  ["Wi-Fi", "Link", "Wireless networking", "Carries frames over radio between wireless devices and access points.", "IEEE 802.11"],
] as const;

export const flows = {
  HTTPS: [
    ["DNS query", "Client", "DNS", "The client asks its resolver for the server’s IP address."],
    ["DNS answer", "DNS", "Client", "The resolver returns the server’s IP address."],
    ["SYN", "Client", "Server", "The client starts a TCP connection."],
    ["SYN-ACK", "Server", "Client", "The server acknowledges the request and offers its own starting sequence number."],
    ["ACK", "Client", "Server", "The client acknowledges the server’s sequence number."],
    ["TLS handshake", "Client", "Server", "The peers negotiate encryption and the client verifies the server’s identity. This represents several messages."],
    ["GET /", "Client", "Server", "The browser requests the home page over the encrypted connection."],
    ["200 OK", "Server", "Client", "The server sends an encrypted response with the page."],
  ],
  TCP: [
    ["SYN", "Client", "Server", "The client asks to open a connection."],
    ["SYN-ACK", "Server", "Client", "The server acknowledges the client and synchronizes its own sequence number."],
    ["ACK", "Client", "Server", "The client acknowledges the server. Both sides are ready to exchange data."],
  ],
  DNS: [
    ["DNS query", "Client", "DNS", "The client sends a query for the domain’s IPv4 address."],
    ["DNS answer", "DNS", "Client", "The resolver replies with an A record. It may use its cache or query other DNS servers first."],
  ],
  UDP: [
    ["Datagram", "Client", "Server", "The client sends one message without first opening a transport connection."],
    ["Application reply", "Server", "Client", "In this example the application chooses to respond with a separate UDP datagram."],
  ],
  ICMP: [
    ["Echo request", "Client", "Server", "The client sends an ICMP Echo Request to test IP reachability."],
    ["Echo reply", "Server", "Client", "The server returns an ICMP Echo Reply if it is reachable and configured to respond."],
  ],
} as const;

export const lessons = [
  ["Clients and servers", "A client initiates a request. A server listens and responds. Your browser is a client when it asks a web server for a page.", "A browser requests a page. Which device is the client?", ["The browser", "The web server"]],
  ["Addresses and ports", "An IP address identifies a network interface for routing. A transport port helps the operating system deliver traffic to the right application.", "What helps the server deliver a TCP connection to the right application?", ["The destination port", "The destination IP alone"]],
  ["Switches and routers", "A switch links devices on a local network. A router forwards packets between networks. A host usually sends traffic for remote addresses to its default gateway.", "Which device forwards packets between networks?", ["A router", "A switch operating only at the link layer"]],
  ["Layers and encapsulation", "Each layer has a job. In a typical web request, application data goes inside a TCP segment, then an IP packet, then a frame for the local link.", "Which layer handles forwarding between networks?", ["The Internet layer", "The application layer"]],
  ["From URL to web page", "The browser can resolve the domain with DNS, open a connection, negotiate encryption, and request a page. The simulator shows an HTTPS example over TCP.", "What resolves the domain name to an IP address?", ["DNS", "TLS"]],
] as const;

export type Flow = keyof typeof flows;
