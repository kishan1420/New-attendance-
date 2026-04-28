import { type JobEntity, type AttendanceEntity, type OvertimeEntity } from '../../data/db/AppDatabase';
import { advanceRepository } from '../../data/repository/AdvanceRepository';
import { attendanceRepository } from '../../data/repository/AttendanceRepository';
import { overtimeRepository } from '../../data/repository/OvertimeRepository';
import { overtimeCalculator } from '../../util/OvertimeCalculator';

export interface SalaryResult {
  baseSalary: number;
  workingDays: number;
  daysPresent: number;
  halfDays: number;
  absentDays: number;
  leaveDays: number;
  paidDays: number;
  earnedSalary: number;
  regularOTHours: number;
  regularOTPay: number;
  extraDutyHours: number;
  extraDutyPay: number;
  totalOTPay: number;
  totalAdvance: number;
  pfDeduction: number;
  netPayable: number;
  currency: string;
}

export class CalculateSalaryUseCase {
  async execute(job: JobEntity, monthPrefix: string): Promise<SalaryResult> {
    const salaryAmount = job.salaryAmount || 0;
    const workingDaysCount = job.workingDaysPerMonth || 26;
    const dailyRate = salaryAmount / workingDaysCount;

    const [attendance, overtime, totalAdvance] = await Promise.all([
      attendanceRepository.getAttendanceForMonth(job.id!, monthPrefix),
      overtimeRepository.getOvertimeForMonth(job.id!, monthPrefix),
      advanceRepository.getTotalAdvanceForMonth(job.id!, monthPrefix)
    ]);

    let presentCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;
    let leaveCount = 0;

    attendance.forEach(record => {
      switch (record.status) {
        case 'PRESENT': presentCount++; break;
        case 'HALF_DAY': halfDayCount++; break;
        case 'ABSENT': absentCount++; break;
        case 'LEAVE': leaveCount++; break;
      }
    });

    const paidDays = presentCount + (halfDayCount * 0.5);
    const earnedSalary = paidDays * dailyRate;

    let regularOTHours = 0;
    let regularOTPay = 0;
    let extraDutyHours = 0;
    let extraDutyPay = 0;

    const extraDutyMultiplier = job.extraDutyMultiplier || 2.0;

    await Promise.all(overtime.map(async ot => {
      const amount = await overtimeCalculator.calculateEarnings(
        ot.hours || 0,
        ot.ratePerHour || 0,
        ot.isExtraDuty,
        extraDutyMultiplier
      );
      
      if (ot.isExtraDuty) {
        extraDutyHours += ot.hours || 0;
        extraDutyPay += amount || 0;
      } else {
        regularOTHours += ot.hours || 0;
        regularOTPay += amount || 0;
      }
    }));

    const totalOTPay = regularOTPay + extraDutyPay;
    
    // Calculate PF Deduction based on Earned Salary
    const pfPercentage = job.pfPercentage || 0;
    const pfDeduction = pfPercentage > 0 ? (earnedSalary * (pfPercentage / 100)) : 0;
    
    const advanceDeduction = totalAdvance || 0;
    const netPayable = earnedSalary + totalOTPay - advanceDeduction - pfDeduction;

    return {
      baseSalary: job.salaryType === 'MONTHLY' ? salaryAmount : (salaryAmount * workingDaysCount),
      workingDays: workingDaysCount,
      daysPresent: presentCount,
      halfDays: halfDayCount,
      absentDays: absentCount,
      leaveDays: leaveCount,
      paidDays,
      earnedSalary,
      regularOTHours,
      regularOTPay,
      extraDutyHours,
      extraDutyPay,
      totalOTPay,
      totalAdvance: advanceDeduction,
      pfDeduction,
      netPayable,
      currency: job.currency || '₹'
    };
  }
}

export const calculateSalaryUseCase = new CalculateSalaryUseCase();
