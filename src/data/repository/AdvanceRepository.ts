import { db, type AdvanceEntity } from '../db/AppDatabase';

export class AdvanceRepository {
  async getAdvancesForMonth(jobId: number, monthPrefix: string) {
    return db.advance
      .where('jobId')
      .equals(jobId)
      .filter(a => a.date.startsWith(monthPrefix))
      .toArray();
  }

  async insertAdvance(advance: AdvanceEntity) {
    return db.advance.add(advance);
  }

  async deleteAdvance(id: number) {
    return db.advance.delete(id);
  }

  async getTotalAdvanceForMonth(jobId: number, monthPrefix: string) {
    const ads = await this.getAdvancesForMonth(jobId, monthPrefix);
    return ads.reduce((sum, a) => sum + a.amount, 0);
  }
}

export const advanceRepository = new AdvanceRepository();
