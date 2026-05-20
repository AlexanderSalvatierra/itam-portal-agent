-- CreateEnum
CREATE TYPE "PurdueLevel" AS ENUM ('LEVEL_0', 'LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4', 'LEVEL_5');

-- CreateEnum
CREATE TYPE "ComplianceStatus" AS ENUM ('COMPLIANT', 'NON_COMPLIANT', 'IN_PROGRESS', 'QUARANTINED');

-- CreateEnum
CREATE TYPE "SopStep" AS ENUM ('ESD_CONFIRMATION', 'DISASSEMBLY', 'CLONE_PROGRESS', 'DOMAIN_JOIN');

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "purdueLevel" "PurdueLevel" NOT NULL DEFAULT 'LEVEL_3',
    "ramSize" TEXT NOT NULL,
    "ssdModel" TEXT NOT NULL,
    "osVersion" TEXT NOT NULL,
    "complianceStatus" "ComplianceStatus" NOT NULL DEFAULT 'NON_COMPLIANT',
    "urgencyScore" INTEGER NOT NULL DEFAULT 0,
    "lastSyncXensam" TIMESTAMP(3),
    "lastChecked" TIMESTAMP(3),
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchedulingSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 60,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchedulingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupTask" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scanPath" TEXT NOT NULL,
    "foldersApproved" TEXT[],
    "rotExcluded" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BackupTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SopSession" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "technicianId" TEXT NOT NULL,
    "esdConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "currentStep" "SopStep" NOT NULL DEFAULT 'ESD_CONFIRMATION',
    "disassemblyModel" TEXT,
    "cloneProgress" INTEGER NOT NULL DEFAULT 0,
    "cloneStatus" TEXT NOT NULL DEFAULT 'IDLE',
    "domainJoined" BOOLEAN NOT NULL DEFAULT false,
    "bitlockerPinSet" BOOLEAN NOT NULL DEFAULT false,
    "commandsLog" TEXT[],
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SopSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceNowRecord" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "importSetId" TEXT,
    "pdfBase64" TEXT,
    "signatureData" TEXT,
    "syncStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceNowRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Asset_serialNumber_key" ON "Asset"("serialNumber");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedulingSession" ADD CONSTRAINT "SchedulingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackupTask" ADD CONSTRAINT "BackupTask_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackupTask" ADD CONSTRAINT "BackupTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SopSession" ADD CONSTRAINT "SopSession_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceNowRecord" ADD CONSTRAINT "ServiceNowRecord_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
