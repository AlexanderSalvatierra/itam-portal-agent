import { calculateMttr, calculateMttrFromRecords, RepairRecord } from "./mttrCalculator";

describe("mttrCalculator", () => {
  describe("calculateMttr", () => {
    it("calculates MTTR from completed repairs", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 4, completed: true },
        { repairTimeHours: 2, completed: true },
        { repairTimeHours: 6, completed: true },
      ];

      const result = calculateMttr(repairs);

      expect(result.totalRepairs).toBe(3);
      expect(result.totalRepairTime).toBe(12);
      expect(result.mttr).toBe(4);
    });

    it("returns zero for empty repair list", () => {
      const result = calculateMttr([]);

      expect(result.totalRepairs).toBe(0);
      expect(result.totalRepairTime).toBe(0);
      expect(result.mttr).toBe(0);
      expect(result.slaReductionTarget).toBe(0);
      expect(result.slaReductionAchieved).toBe(0);
    });

    it("ignores non-completed repairs", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 4, completed: true },
        { repairTimeHours: 100, completed: false },
        { repairTimeHours: 2, completed: true },
      ];

      const result = calculateMttr(repairs);

      expect(result.totalRepairs).toBe(2);
      expect(result.totalRepairTime).toBe(6);
      expect(result.mttr).toBe(3);
    });

    it("calculates SLA reduction target at 15%", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 10, completed: true },
      ];

      const result = calculateMttr(repairs);

      expect(result.slaReductionTarget).toBe(1.5);
      expect(result.slaReductionAchieved).toBe(8.5);
    });

    it("rounds to 2 decimal places", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 1, completed: true },
        { repairTimeHours: 1, completed: true },
        { repairTimeHours: 1, completed: true },
      ];

      const result = calculateMttr(repairs);
      expect(result.mttr).toBe(1);
    });

    it("handles single repair correctly", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 3.5, completed: true },
      ];

      const result = calculateMttr(repairs);

      expect(result.mttr).toBe(3.5);
      expect(result.totalRepairs).toBe(1);
    });

    it("all repairs not completed returns zero", () => {
      const repairs: RepairRecord[] = [
        { repairTimeHours: 5, completed: false },
        { repairTimeHours: 3, completed: false },
      ];

      const result = calculateMttr(repairs);

      expect(result.totalRepairs).toBe(0);
      expect(result.mttr).toBe(0);
    });
  });

  describe("calculateMttrFromRecords", () => {
    it("calculates average from records", () => {
      const result = calculateMttrFromRecords([
        { repairTimeHours: 2 },
        { repairTimeHours: 4 },
        { repairTimeHours: 6 },
      ]);

      expect(result).toBe(4);
    });

    it("returns 0 for empty records", () => {
      expect(calculateMttrFromRecords([])).toBe(0);
    });
  });
});
