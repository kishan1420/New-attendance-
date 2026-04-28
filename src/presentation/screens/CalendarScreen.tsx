import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday 
} from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, Star, Save, X, Trash2, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type JobEntity, type AttendanceEntity, type OvertimeEntity } from '../../data/db/AppDatabase';
import { attendanceRepository } from '../../data/repository/AttendanceRepository';
import { overtimeRepository } from '../../data/repository/OvertimeRepository';
import { overtimeCalculator } from '../../util/OvertimeCalculator';

export default function CalendarScreen() {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [editingDate, setEditingDate] = useState<Date | null>(null);

  const jobs = useLiveQuery(() => db.jobs.toArray());
  const selectedJob = jobs?.find(j => j.id === selectedJobId) || jobs?.[0];

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
  const monthPrefix = format(currentDate, 'yyyy-MM');

  const attendance = useLiveQuery(
    () => selectedJob?.id ? attendanceRepository.getAttendanceForMonth(selectedJob.id, monthPrefix) : Promise.resolve([]),
    [selectedJob?.id, monthPrefix]
  );

  const overtime = useLiveQuery(
    () => selectedJob?.id ? overtimeRepository.getOvertimeForMonth(selectedJob.id, monthPrefix) : Promise.resolve([]),
    [selectedJob?.id, monthPrefix]
  );

  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  return (
    <div className="flex flex-col h-full bg-bg-dark select-none">
      <header className="p-6 flex items-center justify-between border-b border-white/5 bg-header-dark backdrop-blur-xl sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-surface-dark border border-white/5 rounded-xl text-text-muted hover:text-white transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-white font-display tracking-tightest leading-none uppercase">{format(currentDate, 'MMMM yyyy')}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-black text-blue-accent uppercase tracking-widest opacity-60 font-bold">{selectedJob?.name}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center bg-[#121a2e] border border-white/5 rounded-xl overflow-hidden shadow-inner">
          <button onClick={prevMonth} className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted">
            <ChevronLeft size={16} />
          </button>
          <button onClick={nextMonth} className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted border-l border-white/5">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide max-w-lg mx-auto w-full">
        {/* Days of week */}
        <div className="grid grid-cols-7 mb-2">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
            <div key={`${day}-${i}`} className="text-center text-[10px] font-black text-text-muted/40 tracking-[0.3em] py-2">{day}</div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 gap-px bg-white/5 rounded-[32px] overflow-hidden border border-white/5 shadow-2xl">
          {calendarDays.map((date, i) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const att = attendance?.find(a => a.date === dateStr);
            const ot = overtime?.find(o => o.date === dateStr);
            const isSelectedMonth = isSameMonth(date, monthStart);

            return (
              <DayCell
                key={dateStr}
                date={date}
                isSameMonth={isSelectedMonth}
                attendance={att}
                overtime={ot}
                onClick={() => setEditingDate(date)}
              />
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-8 flex flex-wrap gap-4 justify-center py-4 opacity-60">
           <LegendItem color="bg-emerald-accent" label="Present" />
           <LegendItem color="bg-rose-accent" label="Absent" />
           <LegendItem color="bg-blue-accent" label="Off" />
           <LegendItem color="bg-amber-500" label="OT" />
        </div>
      </div>

      <AnimatePresence>
        {editingDate && selectedJob && (
          <AttendanceDayBottomSheet
            date={editingDate}
            job={selectedJob}
            initialAttendance={attendance?.find(a => a.date === format(editingDate, 'yyyy-MM-dd'))}
            initialOvertime={overtime?.find(o => o.date === format(editingDate, 'yyyy-MM-dd'))}
            onClose={() => setEditingDate(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LegendItem({ color, label }: { color: string, label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-1.5 h-1.5 rounded-full ${color}`} />
      <span className="text-[8px] font-black uppercase tracking-widest text-text-muted">{label}</span>
    </div>
  );
}

function DayCell({ date, isSameMonth, attendance, overtime, onClick }: any) {
  const statusColors: any = {
    PRESENT: 'bg-emerald-accent/20 text-emerald-accent border-emerald-accent/30',
    ABSENT: 'bg-rose-accent/20 text-rose-accent border-rose-accent/30',
    HALF_DAY: 'bg-blue-accent/20 text-blue-accent border-blue-accent/30',
    LEAVE: 'bg-blue-accent/10 text-blue-accent border-blue-accent/20',
    WEEKLY_OFF: 'bg-white/5 text-text-muted border-white/10',
    HOLIDAY: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30'
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`aspect-square flex flex-col items-center justify-center relative transition-all duration-300 border-r border-b border-white/[0.02] last:border-r-0
        ${isSameMonth ? 'bg-surface-dark/40 hover:bg-white/5' : 'bg-transparent opacity-10'} 
        ${isToday(date) ? 'bg-blue-accent/5' : ''}`}
    >
      <span className={`text-[10px] font-bold ${isSameMonth ? 'text-white/80' : 'text-text-muted'} ${isToday(date) ? 'text-blue-accent' : ''}`}>
        {format(date, 'd')}
      </span>
      
      {attendance && (
        <div className={`absolute bottom-2 w-1 h-1 rounded-full ${statusColors[attendance.status].split(' ')[0]}`} />
      )}

      <div className="absolute top-1 right-1">
        {overtime && <div className="w-1 h-1 rounded-full bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.5)]" />}
      </div>
      
      {isToday(date) && (
        <div className="absolute top-1 left-1 w-1 h-1 rounded-full bg-blue-accent" />
      )}
    </motion.button>
  );
}

function AttendanceDayBottomSheet({ date, job, initialAttendance, initialOvertime, onClose }: any) {
  const [status, setStatus] = useState(initialAttendance?.status || 'PRESENT');
  const [note, setNote] = useState(initialAttendance?.note || '');
  const [otHours, setOtHours] = useState(initialOvertime?.hours?.toString() || '0');
  const [otRate, setOtRate] = useState(initialOvertime?.ratePerHour?.toString() || job.overtimeRatePerHour.toString());
  const [extraDuty, setExtraDuty] = useState(initialOvertime?.isExtraDuty || (status === 'WEEKLY_OFF' || status === 'HOLIDAY'));
  const [otNote, setOtNote] = useState(initialOvertime?.note || '');
  const [calculatedEarning, setCalculatedEarning] = useState(0);

  const dateStr = format(date, 'yyyy-MM-dd');

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    const hours = parseFloat(otHours);
    const rate = parseFloat(otRate);
    if (otHours && (isNaN(hours) || hours < 0 || hours > 24)) errs.hours = 'Invalid (0-24)';
    if (otRate && (isNaN(rate) || rate < 0)) errs.rate = 'Invalid';
    return errs;
  }, [otHours, otRate]);

  const isValid = Object.keys(errors).length === 0;

  useEffect(() => {
    if (!isValid) {
      setCalculatedEarning(0);
      return;
    }
    const hours = parseFloat(otHours) || 0;
    const rate = parseFloat(otRate) || 0;
    overtimeCalculator.calculateEarnings(
      hours,
      rate,
      extraDuty,
      job.extraDutyMultiplier
    ).then(setCalculatedEarning);
  }, [otHours, otRate, extraDuty, job.extraDutyMultiplier, isValid]);

  const statuses = [
    { id: 'PRESENT', label: 'PRE', color: 'border-white/5 text-emerald-accent bg-emerald-accent/5', active: 'bg-emerald-accent text-black', desc: 'Present' },
    { id: 'ABSENT', label: 'ABS', color: 'border-white/5 text-rose-accent bg-rose-accent/5', active: 'bg-rose-accent text-black', desc: 'Absent' },
    { id: 'HALF_DAY', label: 'HLF', color: 'border-white/5 text-blue-accent bg-blue-accent/5', active: 'bg-blue-accent text-black', desc: 'Half' },
    { id: 'WEEKLY_OFF', label: 'OFF', color: 'border-white/5 text-text-muted bg-white/5', active: 'bg-white/20 text-white', desc: 'Off' },
    { id: 'HOLIDAY', label: 'HOL', color: 'border-white/5 text-indigo-400 bg-indigo-500/5', active: 'bg-indigo-500 text-white', desc: 'Holiday' },
  ];

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    if (newStatus === 'WEEKLY_OFF' || newStatus === 'HOLIDAY') {
      setExtraDuty(true);
    } else {
      setExtraDuty(false);
    }
  };

  const handleSave = async () => {
    await db.transaction('rw', [db.attendance, db.overtime], async () => {
      await attendanceRepository.saveAttendance({
        jobId: job.id,
        date: dateStr,
        status: status as any,
        note: note.trim() || undefined
      });

      const hours = parseFloat(otHours) || 0;
      if (hours === 0) {
        await overtimeRepository.deleteOvertime(job.id, dateStr);
      } else {
        await overtimeRepository.saveOvertime({
          jobId: job.id,
          date: dateStr,
          hours,
          ratePerHour: parseFloat(otRate) || job.overtimeRatePerHour,
          isExtraDuty: extraDuty,
          calculatedAmount: calculatedEarning,
          note: otNote.trim() || undefined
        });
      }
    });

    onClose();
  };

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const handleDeleteData = async () => {
    await db.transaction('rw', [db.attendance, db.overtime], async () => {
      await attendanceRepository.deleteAttendance(job.id, dateStr);
      await overtimeRepository.deleteOvertime(job.id, dateStr);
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
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className="bg-[#0f172a] w-full max-w-md rounded-t-[40px] overflow-hidden shadow-2xl relative z-10 flex flex-col h-[85vh] border-t border-white/10"
      >
        <div className="p-8 flex items-center justify-between flex-shrink-0 bg-black/20">
          <div>
            <h3 className="text-2xl font-bold text-white font-display tracking-tight">{format(date, 'EEEE, d MMM')}</h3>
            <p className="text-[10px] font-black text-blue-accent uppercase tracking-widest mt-1 opacity-60">Update Node Data</p>
          </div>
          <div className="flex items-center gap-3">
            <AnimatePresence mode="wait">
              {isConfirmingDelete ? (
                <motion.button
                  key="confirm"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={handleDeleteData}
                  className="px-4 py-2 bg-rose-accent text-white text-[10px] font-black uppercase tracking-widest rounded-xl"
                >
                  Confirm?
                </motion.button>
              ) : (
                <button 
                  onClick={() => setIsConfirmingDelete(true)}
                  className="p-3 bg-rose-accent/10 text-rose-accent rounded-2xl hover:bg-rose-accent/20 transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              )}
            </AnimatePresence>
            <button onClick={onClose} className="p-3 bg-white/5 rounded-full text-text-muted hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-10 overflow-y-auto flex-1 scrollbar-hide">
          {/* Status Selection */}
          <section className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Presence Status</label>
            <div className="grid grid-cols-5 gap-2">
              {statuses.map(s => (
                <button
                  key={s.id}
                  onClick={() => handleStatusChange(s.id)}
                  className={`py-6 rounded-2xl flex flex-col items-center justify-center space-y-2 transition-all active:scale-95 border ${status === s.id ? s.active + ' border-transparent shadow-xl' : `bg-black/20 ${s.color}`}`}
                >
                  <span className="text-xs font-black tracking-widest">{s.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Overtime Section */}
          <section className="space-y-6 pt-8 border-t border-white/5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Overtime Matrix</label>
              <div className="text-[10px] font-black text-emerald-accent uppercase tracking-widest bg-emerald-accent/10 px-3 py-1 rounded-full">
                Yield: {job.currency} {calculatedEarning.toFixed(2)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-bold text-text-muted uppercase tracking-widest pl-1">Hours</label>
                <input
                  type="number"
                  step="0.1"
                  className={`w-full p-5 bg-black/40 text-amber-500 placeholder:text-white/5 rounded-3xl border outline-none font-mono font-black text-2xl transition-all text-center shadow-inner ${errors.hours ? 'border-rose-accent/50' : 'border-white/5 focus:border-amber-500'}`}
                  value={otHours}
                  onChange={(e) => setOtHours(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-bold text-text-muted uppercase tracking-widest pl-1">Rate / H</label>
                 <input
                  type="number"
                  className={`w-full p-5 bg-black/40 text-white placeholder:text-white/5 rounded-3xl border outline-none font-mono font-black text-2xl transition-all text-center shadow-inner ${errors.rate ? 'border-rose-accent/50' : 'border-white/5 focus:border-blue-accent'}`}
                  value={otRate}
                  onChange={(e) => setOtRate(e.target.value)}
                />
              </div>
            </div>

            <button
              onClick={() => setExtraDuty(!extraDuty)}
              className={`w-full p-6 rounded-[32px] border transition-all flex items-center justify-between ${extraDuty ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-xl shadow-amber-500/5' : 'bg-black/20 border-white/5 text-text-muted'}`}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${extraDuty ? 'bg-amber-500 text-black' : 'bg-white/5'}`}>
                  <Star size={20} fill={extraDuty ? 'currentColor' : 'none'} />
                </div>
                <div className="text-left">
                  <div className="text-[10px] font-black uppercase tracking-widest">Extra Duty Factor</div>
                  <div className="text-[8px] font-bold opacity-50 uppercase mt-0.5">X{job.extraDutyMultiplier} Multiplier Active</div>
                </div>
              </div>
              <div className={`w-3 h-3 rounded-full ${extraDuty ? 'bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'border-2 border-white/10'}`} />
            </button>
          </section>
        </div>

        <div className="p-8 bg-black/40 border-t border-white/5">
          <button
            onClick={handleSave}
            disabled={!isValid}
            className={`w-full py-6 rounded-[32px] transition-all active:scale-95 flex items-center justify-center gap-4 font-black uppercase tracking-[0.3em] text-xs shadow-2xl ${isValid ? 'bg-blue-accent text-white shadow-blue-accent/20' : 'bg-white/5 text-text-muted opacity-40 cursor-not-allowed'}`}
          >
            <Save size={20} />
            <span>Update Node</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

