import { db, type JobEntity } from '../db/AppDatabase';

export class JobRepository {
  async getAllJobs() {
    return db.jobs.toArray();
  }

  async getJobById(id: number) {
    return db.jobs.get(id);
  }

  async insertJob(job: JobEntity) {
    return db.jobs.add(job);
  }

  async updateJob(id: number, job: Partial<JobEntity>) {
    return db.jobs.update(id, job);
  }

  async deleteJob(id: number) {
    return db.transaction('rw', [db.jobs, db.attendance, db.overtime, db.advance], async () => {
      await db.attendance.where('jobId').equals(id).delete();
      await db.overtime.where('jobId').equals(id).delete();
      await db.advance.where('jobId').equals(id).delete();
      await db.jobs.delete(id);
    });
  }
}

export const jobRepository = new JobRepository();
