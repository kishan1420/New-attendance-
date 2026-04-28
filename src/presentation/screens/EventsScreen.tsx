import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { 
  Plus, 
  ChevronLeft, 
  Calendar as CalendarIcon, 
  X, 
  Save, 
  Trash2,
  Bell,
  BellOff,
  CalendarDays,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { db } from '../../data/db/AppDatabase';
import { eventRepository } from '../../data/repository/EventRepository';

export default function EventsScreen() {
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const events = useLiveQuery(() => eventRepository.getAllEvents());

  const eventTypes: any = {
    EMI: { color: 'text-rose-400', icon: '💸' },
    RENT: { color: 'text-orange-400', icon: '🏠' },
    BIRTHDAY: { color: 'text-blue-400', icon: '🎂' },
    FESTIVAL: { color: 'text-violet-400', icon: '🏮' },
    OTHER: { color: 'text-gray-400', icon: '📅' },
  };

  const sortedEvents = events?.sort((a, b) => a.date.localeCompare(b.date));

  const handleDelete = async (id: number) => {
    if (confirm('Remove this reminder?')) {
      await db.events.delete(id);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-dark pb-24">
      <header className="bg-header-dark p-6 sticky top-0 z-20 border-b border-border-dark flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary tracking-tight">Reminders</h2>
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mt-1">Scheduled Events & Dues</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="p-3 bg-emerald-500 text-black rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
        >
          <Plus size={20} />
        </button>
      </header>

      <div className="p-6 space-y-4">
        {(!sortedEvents || sortedEvents.length === 0) ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
            <div className="p-6 bg-surface-dark border border-border-dark rounded-[32px] text-text-muted">
              <CalendarDays size={48} strokeWidth={1} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-text-muted">No reminders set.</p>
              <p className="text-[10px] text-text-muted uppercase tracking-widest">TAP + TO SCHEDULE AN EVENT</p>
            </div>
          </div>
        ) : (
          sortedEvents.map(event => (
            <motion.div
              layout
              key={event.id}
              className="bg-surface-dark border border-border-dark rounded-2xl p-5 flex items-center justify-between group"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 bg-bg-dark rounded-xl flex items-center justify-center text-xl border border-border-dark shadow-inner`}>
                  {eventTypes[event.type]?.icon || '📅'}
                </div>
                <div>
                  <h4 className="font-bold text-text-primary tracking-tight">{event.title}</h4>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest leading-none">
                      {event.recurrenceType}
                    </span>
                    <span className="text-[10px] text-text-muted">•</span>
                    <span className={`text-[10px] font-bold ${eventTypes[event.type]?.color || 'text-text-muted'} uppercase tracking-widest leading-none`}>
                      {event.amount ? `₹${event.amount.toLocaleString()}` : 'No Amount'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-lg ${event.isReminderEnabled ? 'text-emerald-400 bg-emerald-500/10' : 'text-text-muted bg-bg-dark'}`}>
                  {event.isReminderEnabled ? <Bell size={16} /> : <BellOff size={16} />}
                </div>
                <button
                  onClick={() => handleDelete(event.id!)}
                  className="p-2 text-text-muted hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {isAdding && <AddEventSheet onClose={() => setIsAdding(false)} />}
      </AnimatePresence>
    </div>
  );
}

function AddEventSheet({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [type, setType] = useState<'EMI' | 'RENT' | 'BIRTHDAY' | 'FESTIVAL' | 'OTHER'>('EMI');
  const [amount, setAmount] = useState('');
  const [reminder, setReminder] = useState(true);
  const [recurrence, setRecurrence] = useState<'NONE' | 'MONTHLY' | 'YEARLY'>('NONE');

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    if (title && title.length < 3) errs.title = 'Min 3 chars';
    if (amount && parseFloat(amount) <= 0) errs.amount = 'Invalid amount';
    return errs;
  }, [title, amount]);

  const isValid = title.length >= 3 && Object.keys(errors).length === 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    await db.events.add({
      title,
      date,
      type,
      amount: amount ? parseFloat(amount) : undefined,
      isReminderEnabled: reminder,
      recurrenceType: recurrence
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center px-0 sm:px-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className="bg-surface-dark w-full max-w-md rounded-t-[32px] sm:rounded-[32px] overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[90vh]"
      >
        <div className="p-6 flex items-center justify-between border-b border-border-dark bg-header-dark">
          <h3 className="text-xl font-bold text-text-primary tracking-tight">Schedule Reminder</h3>
          <button onClick={onClose} className="p-2 bg-bg-dark rounded-full text-text-muted">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-6 overflow-y-auto scrollbar-hide">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Title</label>
                {errors.title && <span className="text-[9px] font-bold text-rose-500 flex items-center gap-1 uppercase tracking-wider"><AlertCircle size={10} /> {errors.title}</span>}
                {title.length >= 3 && !errors.title && <CheckCircle2 size={12} className="text-emerald-500" />}
              </div>
              <input
                required
                placeholder="e.g. House Rent Payment"
                className={`w-full p-4 bg-bg-dark text-text-primary placeholder:text-gray-600 rounded-xl border outline-none transition-colors font-semibold ${errors.title ? 'border-rose-500/50' : 'border-border-dark focus:border-emerald-500'}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Type</label>
                <select
                  className="w-full p-4 bg-bg-dark text-text-primary rounded-xl border border-border-dark focus:border-emerald-500 outline-none transition-colors appearance-none text-sm font-bold"
                  value={type}
                  onChange={(e: any) => setType(e.target.value)}
                >
                  <option value="EMI">EMI (💸)</option>
                  <option value="RENT">Rent (🏠)</option>
                  <option value="BIRTHDAY">Birthday (🎂)</option>
                  <option value="FESTIVAL">Festival (🏮)</option>
                  <option value="OTHER">Other (📅)</option>
                </select>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Amount</label>
                  {errors.amount && <AlertCircle size={12} className="text-rose-500" />}
                </div>
                <input
                  type="number"
                  placeholder="0.00"
                  className={`w-full p-4 bg-bg-dark text-emerald-400 font-mono font-bold rounded-xl border outline-none transition-colors text-center ${errors.amount ? 'border-rose-500/50' : 'border-border-dark focus:border-emerald-500'}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Due Date</label>
              <input
                type="date"
                className="w-full p-4 bg-bg-dark text-text-primary rounded-xl border border-border-dark focus:border-emerald-500 outline-none transition-colors font-bold"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Recurrence</label>
                <select
                  className="w-full p-4 bg-bg-dark text-text-primary rounded-xl border border-border-dark focus:border-emerald-500 outline-none transition-colors appearance-none text-sm font-bold"
                  value={recurrence}
                  onChange={(e: any) => setRecurrence(e.target.value)}
                >
                  <option value="NONE">None</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Reminder</label>
                <button
                  type="button"
                  onClick={() => setReminder(!reminder)}
                  className={`w-full p-4 rounded-xl border transition-all flex items-center justify-between ${reminder ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-bg-dark border-border-dark text-text-muted'}`}
                >
                  <span className="font-bold text-xs uppercase">{reminder ? 'Enabled' : 'Disabled'}</span>
                  {reminder ? <Bell size={18} /> : <BellOff size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isValid}
            className={`w-full py-4 rounded-xl shadow-xl transition-all active:scale-[0.98] mt-4 flex items-center justify-center gap-2 font-bold ${isValid ? 'bg-emerald-500 text-black shadow-emerald-500/20' : 'bg-surface-dark border border-border-dark text-text-muted opacity-50 cursor-not-allowed'}`}
          >
            <Save size={20} />
            <span>Setup Reminder</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}
