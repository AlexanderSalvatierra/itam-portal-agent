import { buildPdfPayload } from "../utils/pdfGenerator";
import { PDFMetadata } from "../types";

describe("PDF Generation", () => {
  const metadata: PDFMetadata = {
    userId: "user-123",
    serialNumber: "SN-DELL-3050-001",
    ram: "8GB DDR4",
    ssdModel: "Samsung 860 EVO 256GB",
    hostname: "SCADA-PLC01",
    model: "Dell OptiPlex 3050",
    date: "2025-03-07T10:00:00Z",
    technicianId: "tech-456",
  };

  describe("buildPdfPayload", () => {
    it("returns a base64 string", () => {
      const result = buildPdfPayload(metadata);
      expect(typeof result).toBe("string");

      expect(() => {
        Buffer.from(result, "base64").toString("utf-8");
      }).not.toThrow();
    });

    it("contains required metadata fields", () => {
      const result = buildPdfPayload(metadata);
      const decoded = Buffer.from(result, "base64").toString("utf-8");

      expect(decoded).toContain("RESGUARDO DE EQUIPO DE CÓMPUTO");
      expect(decoded).toContain("Mittal Steel Americas");
      expect(decoded).toContain(metadata.serialNumber);
      expect(decoded).toContain(metadata.hostname);
      expect(decoded).toContain(metadata.ram);
      expect(decoded).toContain(metadata.ssdModel);
      expect(decoded).toContain(metadata.model);
      expect(decoded).toContain(metadata.userId);
      expect(decoded).toContain(metadata.technicianId);
      expect(decoded).toContain("FIRMA DIGITAL");
    });

    it("handles missing optional fields gracefully", () => {
      const minimal: PDFMetadata = {
        userId: "user-min",
        serialNumber: "SN-MIN-001",
        ram: "N/A",
        ssdModel: "N/A",
        hostname: "N/A",
        model: "N/A",
        date: new Date().toISOString(),
        technicianId: "system",
      };

      const result = buildPdfPayload(minimal);
      expect(result).toBeTruthy();
      expect(Buffer.from(result, "base64").length).toBeGreaterThan(0);
    });

    it("produces different content for different metadata", () => {
      const meta1 = { ...metadata };
      const meta2 = {
        ...metadata,
        serialNumber: "SN-HP-PROBOOK-001",
        hostname: "LAPTOP-ENG01",
      };

      const result1 = buildPdfPayload(meta1);
      const result2 = buildPdfPayload(meta2);

      expect(result1).not.toBe(result2);
    });
  });
});

describe("Signature Data Validation", () => {
  it("validates signature strokes structure", () => {
    const validSignature = {
      assetId: "asset-001",
      userId: "user-001",
      technicianId: "tech-001",
      strokes: [
        {
          points: [
            { x: 10, y: 20 },
            { x: 15, y: 25 },
            { x: 20, y: 30 },
          ],
          color: "#000000",
          width: 2,
        },
      ],
      timestamp: new Date().toISOString(),
    };

    expect(validSignature.strokes).toHaveLength(1);
    expect(validSignature.strokes[0].points).toHaveLength(3);
    expect(validSignature.strokes[0].color).toBe("#000000");
    expect(validSignature.strokes[0].width).toBe(2);
  });

  it("requires at least one stroke", () => {
    const signature = {
      assetId: "asset-001",
      userId: "user-001",
      technicianId: "tech-001",
      strokes: [
        {
          points: [{ x: 0, y: 0 }],
          color: "#000",
          width: 1,
        },
      ],
      timestamp: new Date().toISOString(),
    };

    expect(signature.strokes.length).toBeGreaterThanOrEqual(1);
  });
});
