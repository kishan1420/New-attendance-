import { db, type OvertimeEntity } from '../db/AppDatabase';

export class OvertimeRepository {
  async getOvertimeForMonth(jobId: number, monthPrefix: string) {
    return db.overtime
      .where('jobId')
      .equals(jobId)
      .filter(o => o.date.startsWith(monthPrefix))
      .toArray();
  }

  async getOvertimeForDate(jobId: number, date: string) {
    return db.overtime.where('[jobId+date]').equals([jobId, date]).first();
  }

  async saveOvertime(overtime: OvertimeEntity) {
    const existing = await this.getOvertimeForDate(overtime.jobId, overtime.date);
    if (existing && existing.id) {
      return db.overtime.update(existing.id, overtime);
    } else {
      return db.overtime.add(overtime);
    }
  }

  async deleteOvertime(jobId: number, date: string) {
    return db.overtime.where('[jobId+date]').equals([jobId, date]).delete();
  }

  async getAllOvertimeForJob(jobId: number) {
    return db.overtime.where('jobId').equals(jobId).reverse().sortBy('date');
  }

  async getTotalOTHoursForMonth(jobId: number, monthPrefix: string) {
    const ots = await this.getOvertimeForMonth(jobId, monthPrefix);
    return ots.reduce((sum, o) => sum + o.hours, 0);
  }

  async getTotalOTAmountForMonth(jobId: number, monthPrefix: string) {
    const ots = await this.getOvertimeForMonth(jobId, monthPrefix);
    return ots.reduce((sum, o) => sum + o.calculatedAmount, 0);
  }
}

export const overtimeRepository = new OvertimeRepository();
