import {
  assignUrgencyScore,
  prioritizeDevices,
  filterNonCompliant,
  PURDUE_WEIGHTS,
  PURDUE_CRITICALITY_THRESHOLD,
  PurdueLevel,
} from "./purduePrioritizer";
import { XensamDevice } from "../types";

function makeDevice(overrides: Partial<XensamDevice> = {}): XensamDevice {
  return {
    serialNumber: "SN-TEST-001",
    hostname: "TEST-HOST",
    manufacturer: "Dell",
    model: "OptiPlex 3050",
    ramSize: "8GB",
    ssdModel: "Samsung 860 EVO",
    osVersion: "Windows 10",
    purdueLevel: "LEVEL_3" as PurdueLevel,
    lastSeen: new Date().toISOString(),
    ...overrides,
  };
}

describe("purduePrioritizer", () => {
  describe("assignUrgencyScore", () => {
    it("assigns higher weights to lower Purdue levels", () => {
      const level0 = assignUrgencyScore(
        makeDevice({ purdueLevel: "LEVEL_0" as PurdueLevel })
      );
      const level5 = assignUrgencyScore(
        makeDevice({ purdueLevel: "LEVEL_5" as PurdueLevel })
      );

      expect(level0.urgencyScore).toBeGreaterThan(level5.urgencyScore);
    });

    it("marks device as NON_COMPLIANT when urgency >= threshold", () => {
      const device = assignUrgencyScore(
        makeDevice({ purdueLevel: "LEVEL_0" as PurdueLevel })
      );

      expect(device.urgencyScore).toBeGreaterThanOrEqual(
        PURDUE_CRITICALITY_THRESHOLD
      );
      expect(device.complianceStatus).toBe("NON_COMPLIANT");
    });

    it("marks device as COMPLIANT when urgency < threshold", () => {
      const device = assignUrgencyScore(
        makeDevice({ purdueLevel: "LEVEL_5" as PurdueLevel })
      );

      expect(device.urgencyScore).toBeLessThan(PURDUE_CRITICALITY_THRESHOLD);
      expect(device.complianceStatus).toBe("COMPLIANT");
    });

    it("adds penalty for devices not seen in over 90 days", () => {
      const oldDate = new Date(
        Date.now() - 100 * 24 * 60 * 60 * 1000
      ).toISOString();
      const freshDevice = assignUrgencyScore(makeDevice());
      const staleDevice = assignUrgencyScore(
        makeDevice({ lastSeen: oldDate })
      );

      expect(staleDevice.urgencyScore).toBeGreaterThan(
        freshDevice.urgencyScore
      );
    });

    it("caps urgency score at 150", () => {
      const oldDate = new Date(
        Date.now() - 200 * 24 * 60 * 60 * 1000
      ).toISOString();
      const device = assignUrgencyScore(
        makeDevice({
          purdueLevel: "LEVEL_0" as PurdueLevel,
          lastSeen: oldDate,
        })
      );

      expect(device.urgencyScore).toBeLessThanOrEqual(150);
    });
  });

  describe("prioritizeDevices", () => {
    it("returns devices sorted by urgency score descending", () => {
      const devices = [
        makeDevice({
          serialNumber: "A",
          purdueLevel: "LEVEL_5" as PurdueLevel,
        }),
        makeDevice({
          serialNumber: "B",
          purdueLevel: "LEVEL_0" as PurdueLevel,
        }),
        makeDevice({
          serialNumber: "C",
          purdueLevel: "LEVEL_2" as PurdueLevel,
        }),
      ];

      const result = prioritizeDevices(devices);

      expect(result[0].serialNumber).toBe("B");
      expect(result[2].serialNumber).toBe("A");
      expect(result[0].urgencyScore).toBeGreaterThanOrEqual(
        result[1].urgencyScore
      );
      expect(result[1].urgencyScore).toBeGreaterThanOrEqual(
        result[2].urgencyScore
      );
    });

    it("preserves all devices in the result", () => {
      const devices = [makeDevice(), makeDevice({ serialNumber: "SN-2" })];

      const result = prioritizeDevices(devices);
      expect(result).toHaveLength(2);
    });

    it("handles empty array", () => {
      const result = prioritizeDevices([]);
      expect(result).toHaveLength(0);
    });
  });

  describe("filterNonCompliant", () => {
    it("filters out compliant devices", () => {
      const devices = prioritizeDevices([
        makeDevice({
          serialNumber: "NC",
          purdueLevel: "LEVEL_0" as PurdueLevel,
        }),
        makeDevice({
          serialNumber: "C",
          purdueLevel: "LEVEL_5" as PurdueLevel,
        }),
      ]);

      const result = filterNonCompliant(devices);

      expect(result).toHaveLength(1);
      expect(result[0].serialNumber).toBe("NC");
    });

    it("returns empty array when all devices are compliant", () => {
      const devices = prioritizeDevices([
        makeDevice({ purdueLevel: "LEVEL_5" as PurdueLevel }),
        makeDevice({
          serialNumber: "SN-2",
          purdueLevel: "LEVEL_4" as PurdueLevel,
        }),
      ]);

      const result = filterNonCompliant(devices);
      expect(result).toHaveLength(0);
    });
  });

  describe("Purdue weight consistency", () => {
    it("lower Purdue levels have higher weights", () => {
      expect(PURDUE_WEIGHTS.LEVEL_0).toBeGreaterThan(PURDUE_WEIGHTS.LEVEL_1);
      expect(PURDUE_WEIGHTS.LEVEL_1).toBeGreaterThan(PURDUE_WEIGHTS.LEVEL_2);
      expect(PURDUE_WEIGHTS.LEVEL_2).toBeGreaterThan(PURDUE_WEIGHTS.LEVEL_3);
      expect(PURDUE_WEIGHTS.LEVEL_3).toBeGreaterThan(PURDUE_WEIGHTS.LEVEL_4);
      expect(PURDUE_WEIGHTS.LEVEL_4).toBeGreaterThan(PURDUE_WEIGHTS.LEVEL_5);
    });
  });
});
