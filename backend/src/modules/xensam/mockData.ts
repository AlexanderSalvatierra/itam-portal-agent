import { XensamApiResponse } from "../../types";

const MOCK_DEVICES: XensamApiResponse = {
  totalCount: 12,
  page: 1,
  devices: [
    {
      serialNumber: "SN-DELL-3050-001",
      hostname: "SCADA-PLC01",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "8GB DDR4",
      ssdModel: "Samsung 860 EVO 256GB",
      osVersion: "Windows 10 IoT Enterprise",
      purdueLevel: "LEVEL_1",
      lastSeen: new Date().toISOString(),
    },
    {
      serialNumber: "SN-DELL-3050-002",
      hostname: "HMI-STATION02",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "16GB DDR4",
      ssdModel: "Crucial MX500 512GB",
      osVersion: "Windows 10 IoT Enterprise",
      purdueLevel: "LEVEL_2",
      lastSeen: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      serialNumber: "SN-DELL-3050-003",
      hostname: "HISTORIAN-SRV",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "32GB DDR4",
      ssdModel: "WD Blue SN550 1TB",
      osVersion: "Windows Server 2019",
      purdueLevel: "LEVEL_3",
      lastSeen: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      serialNumber: "SN-HP-PROBOOK-001",
      hostname: "LAPTOP-ENG01",
      manufacturer: "HP",
      model: "ProBook 450 G8",
      ramSize: "16GB DDR4",
      ssdModel: "SK Hynix Gold P31 512GB",
      osVersion: "Windows 11 Pro",
      purdueLevel: "LEVEL_4",
      lastSeen: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
    {
      serialNumber: "SN-HP-PROBOOK-002",
      hostname: "LAPTOP-IT01",
      manufacturer: "HP",
      model: "ProBook 450 G8",
      ramSize: "16GB DDR4",
      ssdModel: "Samsung 980 Pro 1TB",
      osVersion: "Windows 11 Pro",
      purdueLevel: "LEVEL_4",
      lastSeen: new Date(Date.now() - 86400000 * 120).toISOString(),
    },
    {
      serialNumber: "SN-DELL-3050-004",
      hostname: "GATEWAY-PLC",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "4GB DDR4",
      ssdModel: "Intel SSD DC S3500 120GB",
      osVersion: "Windows 10 IoT Enterprise LTSC",
      purdueLevel: "LEVEL_0",
      lastSeen: new Date(Date.now() - 86400000 * 45).toISOString(),
    },
    {
      serialNumber: "SN-DELL-3050-005",
      hostname: "ERP-CLIENT01",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "16GB DDR4",
      ssdModel: "Crucial P3 512GB",
      osVersion: "Windows 10 Pro",
      purdueLevel: "LEVEL_4",
      lastSeen: new Date().toISOString(),
    },
    {
      serialNumber: "SN-HP-PROBOOK-003",
      hostname: "DMZ-WEB01",
      manufacturer: "HP",
      model: "ProBook 450 G8",
      ramSize: "8GB DDR4",
      ssdModel: "Kingston A400 256GB",
      osVersion: "Windows Server 2022",
      purdueLevel: "LEVEL_5",
      lastSeen: new Date().toISOString(),
    },
    {
      serialNumber: "SN-DELL-3050-006",
      hostname: "SCADA-MON02",
      manufacturer: "Dell",
      model: "OptiPlex 3050",
      ramSize: "8GB DDR4",
      ssdModel: "SanDisk SSD Plus 240GB",
      osVersion: "Windows 10 IoT Enterprise",
      purdueLevel: "LEVEL_2",
      lastSeen: new Date(Date.now() - 86400000 * 60).toISOString(),
    },
    {
      serialNumber: "SN-HP-PROBOOK-004",
      hostname: "ENG-CAD01",
      manufacturer: "HP",
      model: "ProBook 450 G8",
      ramSize: "32GB DDR4",
      ssdModel: "Samsung 980 Pro 2TB",
      osVersion: "Windows 11 Pro for Workstations",
      purdueLevel: "LEVEL_3",
      lastSeen: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ],
};

export function getMockXensamData(): XensamApiResponse {
  return JSON.parse(JSON.stringify(MOCK_DEVICES));
}

export function getMockDeviceBySerial(
  serial: string
): XensamApiResponse["devices"][0] | undefined {
  return MOCK_DEVICES.devices.find((d) => d.serialNumber === serial);
}
