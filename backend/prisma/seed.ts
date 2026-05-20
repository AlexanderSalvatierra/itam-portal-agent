import { PrismaClient, PurdueLevel, ComplianceStatus } from "@prisma/client";
import { getMockXensamData } from "../src/modules/xensam/mockData";

const prisma = new PrismaClient();

interface SeedUser {
  username: string;
  email: string;
  displayName: string;
  department: string;
}

const MOCK_USERS: SeedUser[] = [
  {
    username: "juan.perez",
    email: "juan.perez@mittalco.com",
    displayName: "Juan Pérez (SCADA-PLC01)",
    department: "Operaciones PLC",
  },
  {
    username: "maria.gomez",
    email: "maria.gomez@mittalco.com",
    displayName: "María Gómez (HMI-STATION02)",
    department: "Operaciones HMI",
  },
  {
    username: "carlos.lopez",
    email: "carlos.lopez@mittalco.com",
    displayName: "Carlos López (HISTORIAN-SRV)",
    department: "IT Historian",
  },
  {
    username: "ana.martinez",
    email: "ana.martinez@mittalco.com",
    displayName: "Ana Martínez (LAPTOP-ENG01)",
    department: "Ingeniería",
  },
  {
    username: "pedro.ramirez",
    email: "pedro.ramirez@mittalco.com",
    displayName: "Pedro Ramírez (LAPTOP-IT01)",
    department: "Soporte IT",
  },
  {
    username: "luis.torres",
    email: "luis.torres@mittalco.com",
    displayName: "Luis Torres (GATEWAY-PLC)",
    department: "Operaciones PLC",
  },
  {
    username: "elena.vargas",
    email: "elena.vargas@mittalco.com",
    displayName: "Elena Vargas (ERP-CLIENT01)",
    department: "ERP",
  },
  {
    username: "diego.castro",
    email: "diego.castro@mittalco.com",
    displayName: "Diego Castro (DMZ-WEB01)",
    department: "Infraestructura DMZ",
  },
  {
    username: "sofia.ruiz",
    email: "sofia.ruiz@mittalco.com",
    displayName: "Sofía Ruiz (SCADA-MON02)",
    department: "Monitoreo SCADA",
  },
  {
    username: "andres.diaz",
    email: "andres.diaz@mittalco.com",
    displayName: "Andrés Díaz (ENG-CAD01)",
    department: "Ingeniería CAD",
  },
];

type PurdueLevelString = "LEVEL_0" | "LEVEL_1" | "LEVEL_2" | "LEVEL_3" | "LEVEL_4" | "LEVEL_5";

const purdueMap: Record<PurdueLevelString, PurdueLevel> = {
  LEVEL_0: PurdueLevel.LEVEL_0,
  LEVEL_1: PurdueLevel.LEVEL_1,
  LEVEL_2: PurdueLevel.LEVEL_2,
  LEVEL_3: PurdueLevel.LEVEL_3,
  LEVEL_4: PurdueLevel.LEVEL_4,
  LEVEL_5: PurdueLevel.LEVEL_5,
};

function calculateComplianceStatus(
  lastSeen: string,
  purdueLevel: PurdueLevel
): ComplianceStatus {
  const daysSinceSeen =
    (Date.now() - new Date(lastSeen).getTime()) / (1000 * 60 * 60 * 24);

  if (purdueLevel === PurdueLevel.LEVEL_0 || purdueLevel === PurdueLevel.LEVEL_1) {
    return ComplianceStatus.COMPLIANT;
  }

  if (daysSinceSeen > 30) {
    return ComplianceStatus.NON_COMPLIANT;
  }

  return ComplianceStatus.COMPLIANT;
}

async function main(): Promise<void> {
  console.log("[SEED] Limpiando datos existentes...");
  await prisma.serviceNowRecord.deleteMany();
  await prisma.backupTask.deleteMany();
  await prisma.schedulingSession.deleteMany();
  await prisma.sopSession.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.user.deleteMany();

  console.log("[SEED] Creando usuarios...");
  const createdUsers = await Promise.all(
    MOCK_USERS.map((u) =>
      prisma.user.create({ data: u })
    )
  );

  console.log(`[SEED] ${createdUsers.length} usuarios creados.`);

  const mockData = getMockXensamData();

  console.log("[SEED] Creando assets desde datos mock de Xensam...");
  const createdAssets = await Promise.all(
    mockData.devices.map((device, index) => {
      const purdueLevel = purdueMap[device.purdueLevel as PurdueLevelString];
      const complianceStatus = calculateComplianceStatus(
        device.lastSeen,
        purdueLevel
      );
      const userId = index < createdUsers.length ? createdUsers[index].id : null;

      return prisma.asset.create({
        data: {
          serialNumber: device.serialNumber,
          hostname: device.hostname,
          manufacturer: device.manufacturer,
          model: device.model,
          purdueLevel,
          ramSize: device.ramSize,
          ssdModel: device.ssdModel,
          osVersion: device.osVersion,
          complianceStatus,
          urgencyScore: 0,
          lastSyncXensam: new Date(),
          lastChecked: new Date(),
          userId,
        },
      });
    })
  );

  console.log(`[SEED] ${createdAssets.length} assets creados.`);
  console.log("[SEED] Seed completado exitosamente.");
}

main()
  .catch((e) => {
    console.error("[SEED] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
