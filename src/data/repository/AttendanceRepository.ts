import { db, type AttendanceEntity } from '../db/AppDatabase';

export class AttendanceRepository {
  async getAttendanceForMonth(jobId: number, monthPrefix: string) {
    return db.attendance
      .where('jobId')
      .equals(jobId)
      .filter(a => a.date.startsWith(monthPrefix))
      .toArray();
  }

  async getAttendanceForDate(jobId: number, date: string) {
    return db.attendance.where('[jobId+date]').equals([jobId, date]).first();
  }

  async saveAttendance(attendance: AttendanceEntity) {
    const existing = await this.getAttendanceForDate(attendance.jobId, attendance.date);
    if (existing && existing.id) {
      return db.attendance.update(existing.id, attendance);
    } else {
      return db.attendance.add(attendance);
    }
  }

  async deleteAttendance(jobId: number, date: string) {
    return db.attendance.where('[jobId+date]').equals([jobId, date]).delete();
  }
}

export const attendanceRepository = new AttendanceRepository();
