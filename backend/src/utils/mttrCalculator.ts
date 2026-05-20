import { MttrReport } from "../types";

export interface RepairRecord {
  repairTimeHours: number;
  completed: boolean;
}

export function calculateMttr(repairs: RepairRecord[]): MttrReport {
  const completedRepairs = repairs.filter((r) => r.completed);

  if (completedRepairs.length === 0) {
    return {
      totalRepairs: 0,
      totalRepairTime: 0,
      mttr: 0,
      slaReductionTarget: 0,
      slaReductionAchieved: 0,
    };
  }

  const totalRepairTime = completedRepairs.reduce(
    (sum, r) => sum + r.repairTimeHours,
    0
  );
  const totalRepairs = completedRepairs.length;
  const mttr = totalRepairTime / totalRepairs;

  const slaReductionTarget = mttr * 0.15;
  const slaReductionAchieved = mttr - slaReductionTarget;

  return {
    totalRepairs,
    totalRepairTime,
    mttr: Math.round(mttr * 100) / 100,
    slaReductionTarget: Math.round(slaReductionTarget * 100) / 100,
    slaReductionAchieved: Math.round(slaReductionAchieved * 100) / 100,
  };
}

export function calculateMttrFromRecords(
  repairs: { repairTimeHours: number }[]
): number {
  if (repairs.length === 0) return 0;
  const sum = repairs.reduce((acc, r) => acc + r.repairTimeHours, 0);
  return Math.round((sum / repairs.length) * 100) / 100;
}
