import Dexie, { type Table } from 'dexie';

export interface JobEntity {
  id?: number;
  name: string;
  salaryType: 'MONTHLY' | 'PER_DAY';
  salaryAmount: number;
  workingDaysPerMonth: number;
  currency: string;
  overtimeRatePerHour: number;
  extraDutyMultiplier: number;
  pfPercentage: number;
  createdAt: number;
}

export interface AttendanceEntity {
  id?: number;
  jobId: number;
  date: string; // YYYY-MM-DD
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE' | 'WEEKLY_OFF' | 'HOLIDAY';
  note?: string;
}

export interface OvertimeEntity {
  id?: number;
  jobId: number;
  date: string; // YYYY-MM-DD
  hours: number;
  ratePerHour: number;
  isExtraDuty: boolean;
  calculatedAmount: number;
  note?: string;
}

export interface AdvanceEntity {
  id?: number;
  jobId: number;
  date: string;
  amount: number;
  note?: string;
}

export interface EventEntity {
  id?: number;
  title: string;
  date: string;
  type: 'EMI' | 'RENT' | 'BIRTHDAY' | 'FESTIVAL' | 'OTHER';
  amount?: number;
  isReminderEnabled: boolean;
  recurrenceType: 'NONE' | 'MONTHLY' | 'YEARLY';
}

export class AppDatabase extends Dexie {
  jobs!: Table<JobEntity>;
  attendance!: Table<AttendanceEntity>;
  overtime!: Table<OvertimeEntity>;
  advance!: Table<AdvanceEntity>;
  events!: Table<EventEntity>;

  constructor() {
    super('AttendanceSalaryDB');
    this.version(1).stores({
      jobs: '++id, name, createdAt',
      attendance: '++id, jobId, date, [jobId+date]',
      overtime: '++id, jobId, date, [jobId+date]',
      advance: '++id, jobId, date',
      events: '++id, title, date, type'
    });
  }
}

export const db = new AppDatabase();
