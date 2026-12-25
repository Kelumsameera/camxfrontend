export type Service = { slug: string; title: string; description: string; features: string[] };

export const SERVICES: Service[] = [
  { slug: "cctv-installation", title: "CCTV camera installation", description: "Professional CCTV camera installation for homes, offices, shops and warehouses.", features: ["Camera options up to 4K", "Night vision", "Remote mobile access", "Motion detection alerts", "Cabling and setup"] },
  { slug: "remote-monitoring", title: "Remote monitoring", description: "Watch your property from a mobile app with cloud-enabled surveillance systems.", features: ["Access from anywhere through an app", "Cloud storage integration", "Permissions for several users", "Instant push notifications", "Encrypted data transfer"] },
  { slug: "smart-security", title: "Smart security systems", description: "Integrated alarms, motion detection, smart sensors and real-time security alerts.", features: ["Smart siren alerts", "Intrusion detection", "Sensor integration", "Home automation links", "Real-time status updates"] },
  { slug: "enterprise-security", title: "Enterprise security", description: "Surveillance and access control designed for industrial and multi-site environments.", features: ["Central control room", "Systems that scale with your site", "Encrypted connections", "Industrial grade hardware", "Technical monitoring"] },
  { slug: "maintenance-support", title: "Maintenance and support", description: "Routine maintenance, troubleshooting, software updates and technical assistance.", features: ["Hardware health checks", "Firmware and software updates", "Priority support", "Repairs", "Annual maintenance contracts"] },
  { slug: "access-control", title: "Access control and automation", description: "Biometric access, smart door locks and attendance tracking for secure entrances.", features: ["Fingerprint access", "RFID card systems", "Mobile entry control", "Automated attendance logs", "Remote door locking"] },
];
