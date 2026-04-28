import { db, type EventEntity } from '../db/AppDatabase';

export class EventRepository {
  async getAllEvents() {
    return db.events.toArray();
  }

  async getEventsForDate(date: string) {
    return db.events.where('date').equals(date).toArray();
  }

  async insertEvent(event: EventEntity) {
    return db.events.add(event);
  }

  async updateEvent(id: number, event: Partial<EventEntity>) {
    return db.events.update(id, event);
  }

  async deleteEvent(id: number) {
    return db.events.delete(id);
  }
}

export const eventRepository = new EventRepository();
