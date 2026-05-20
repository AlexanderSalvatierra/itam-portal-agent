import { PDFMetadata } from "../types";

export function buildPdfPayload(metadata: PDFMetadata): string {
  const content = `
RESGUARDO DE EQUIPO DE CÓMPUTO
Mittal Steel Americas - IT Asset Management
============================================
Fecha: ${metadata.date}
Técnico ID: ${metadata.technicianId}
Usuario ID: ${metadata.userId}
--------------------------------------------
Equipo: ${metadata.model}
Hostname: ${metadata.hostname}
Número de Serie: ${metadata.serialNumber}
RAM: ${metadata.ram}
SSD: ${metadata.ssdModel}
--------------------------------------------
FIRMA DIGITAL:
Adjunta en el registro de ServiceNow.
============================================
Este documento certifica el resguardo del
equipo de cómputo conforme a las políticas
de ITAM de Mittal Steel Americas.
  `.trim();

  return Buffer.from(content).toString("base64");
}
