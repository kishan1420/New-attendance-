import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, isToday } from 'date-fns';
import { 
  ChevronLeft, 
  Clock, 
  Star, 
  ChevronRight, 
  Trash2,
  AlertCircle,
  Plus,
  X,
  Save,
  TrendingUp,
  Banknote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db/AppDatabase';
import { overtimeRepository } from '../../data/repository/OvertimeRepository';
import { overtimeCalculator } from '../../util/OvertimeCalculator';

export default function OTHistoryScreen() {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [isAdding, setIsAdding] = useState(false);

  const jobs = useLiveQuery(() => db.jobs.toArray());
  const selectedJob = jobs?.[0]; // Default to first job for now, can be improved with a selector
  const monthPrefix = format(selectedMonth, 'yyyy-MM');

  const overtime = useLiveQuery(
    () => selectedJob?.id ? overtimeRepository.getOvertimeForMonth(selectedJob.id, monthPrefix) : Promise.resolve([]),
    [selectedJob?.id, monthPrefix]
  );

  const sortedOT = useMemo(() => overtime?.sort((a, b) => b.date.localeCompare(a.date)), [overtime]);

  const totals = useMemo(() => ({
    hours: sortedOT?.reduce((sum, o) => sum + o.hours, 0) || 0,
    amount: sortedOT?.reduce((sum, o) => sum + o.calculatedAmount, 0) || 0,
    extraDutyPay: sortedOT?.filter(o => o.isExtraDuty).reduce((sum, o) => sum + o.calculatedAmount, 0) || 0,
  }), [sortedOT]);

  const handleDelete = async (id: number) => {
    if (confirm('Irreversibly purge this OT entry from the ledger?')) {
      await db.overtime.delete(id);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-dark pb-32">
      <header className="bg-header-dark p-6 sticky top-0 z-20 border-b border-white/5 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-surface-dark border border-white/5 rounded-xl text-text-muted hover:text-white transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-white font-display tracking-tight">OT Record Ledger</h2>
            <p className="text-[10px] font-black text-blue-accent uppercase tracking-widest mt-1 opacity-60">System Audit Trail</p>
          </div>
        </div>
        <div className="flex items-center bg-[#121a2e] border border-white/5 rounded-xl overflow-hidden shadow-inner">
          <button onClick={() => setSelectedMonth(p => new Date(p.setMonth(p.getMonth() - 1)))} className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted">
            <ChevronLeft size={16} />
          </button>
          <span className="px-4 py-2 border-x border-white/5 text-[10px] font-black text-white uppercase tracking-widest min-w-[80px] text-center">
            {format(selectedMonth, 'MMM yy')}
          </span>
          <button onClick={() => setSelectedMonth(n => new Date(n.setMonth(n.getMonth() + 1)))} className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-lg mx-auto w-full">
        <div className="flex justify-between items-center mb-2">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Temporal Log Nodes</label>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 text-[10px] font-black text-blue-accent uppercase tracking-widest bg-blue-accent/10 px-4 py-2 rounded-xl border border-blue-accent/20 hover:bg-blue-accent/20 transition-all"
          >
            <Plus size={14} />
            Initialize Log
          </button>
        </div>

        {(!sortedOT || sortedOT.length === 0) ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-6">
            <div className="p-8 bg-[#121a2e] border border-white/5 rounded-[40px] text-text-muted shadow-2xl">
              <Clock size={60} strokeWidth={1} className="opacity-20" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">No active OT streams detected.</p>
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-widest">Awaiting manual initialization or clock-in data.</p>
            </div>
          </div>
        ) : (
          sortedOT.map(entry => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#121a2e] border border-white/5 rounded-[32px] p-6 flex items-center justify-between group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <TrendingUp size={60} strokeWidth={1} />
              </div>

              <div className="flex items-center gap-5 relative z-10">
                <div className="w-14 h-14 bg-bg-dark border border-white/5 rounded-2xl flex flex-col items-center justify-center shadow-inner">
                  <span className="text-lg font-black text-white leading-none">{format(new Date(entry.date), 'dd')}</span>
                  <span className="text-[8px] font-black text-text-muted uppercase leading-none mt-1.5 tracking-widest">{format(new Date(entry.date), 'EEE')}</span>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-mono font-black text-white">{entry.hours}h</span>
                    {entry.isExtraDuty && (
                      <span className="bg-amber-500/10 text-amber-500 text-[8px] px-2 py-0.5 rounded-full font-black border border-amber-500/20 uppercase tracking-widest">
                        X{selectedJob?.extraDutyMultiplier || 2} Multipler
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest mt-1 opacity-60">
                    {entry.note || 'Operational Maintenance'}
                  </p>
                </div>
              </div>
              <div className="text-right flex items-center gap-5 relative z-10">
                <div className="space-y-0.5">
                  <div className="text-lg font-mono font-black text-emerald-accent">+{selectedJob?.currency}{entry.calculatedAmount.toLocaleString()}</div>
                  <div className="text-[8px] font-black text-text-muted uppercase tracking-widest opacity-40">@{selectedJob?.currency}{entry.ratePerHour}/h</div>
                </div>
                <button
                  onClick={() => entry.id && handleDelete(entry.id)}
                  className="p-3 text-text-muted hover:text-rose-accent hover:bg-rose-accent/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100 border border-transparent hover:border-rose-accent/20"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {isAdding && selectedJob && (
          <AddOTManualSheet 
            job={selectedJob} 
            onClose={() => setIsAdding(false)} 
          />
        )}
      </AnimatePresence>

      {/* Modern Totals Banner */}
      {totals.hours > 0 && selectedJob && (
        <div className="fixed bottom-24 left-0 right-0 px-6 z-30 pointer-events-none">
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-[#121a2e]/80 backdrop-blur-3xl border border-white/10 p-6 rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-between max-w-lg mx-auto w-full pointer-events-auto"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-accent/10 rounded-2xl text-emerald-accent">
                <Banknote size={24} />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted opacity-50">Aggregate Yield</div>
                <div className="text-2xl font-mono font-black text-white tracking-tightest">
                  <span className="text-sm mr-1 opacity-40 font-sans">{selectedJob.currency}</span>
                  {totals.amount.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="text-right border-l border-white/5 pl-6">
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted opacity-50">Total Nodes</div>
              <div className="text-2xl font-mono font-black text-blue-accent tracking-widest uppercase">
                {totals.hours}H
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function AddOTManualSheet({ job, onClose }: { job: any, onClose: () => void }) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [hours, setHours] = useState('');
  const [rate, setRate] = useState(job.overtimeRatePerHour.toString());
  const [isExtra, setIsExtra] = useState(false);
  const [note, setNote] = useState('');
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    const h = parseFloat(hours);
    const r = parseFloat(rate);
    setIsValid(!isNaN(h) && h > 0 && !isNaN(r) && r > 0 && date !== '');
  }, [hours, rate, date]);

  const handleSave = async () => {
    if (!isValid) return;

    const amount = overtimeCalculator.calculatePay({
      hours: parseFloat(hours),
      ratePerHour: parseFloat(rate),
      isExtraDuty: isExtra,
      extraDutyMultiplier: job.extraDutyMultiplier
    });

    await overtimeRepository.saveOvertime({
      jobId: job.id,
      date,
      hours: parseFloat(hours),
      ratePerHour: parseFloat(rate),
      isExtraDuty: isExtra,
      calculatedAmount: amount,
      note: note.trim() || undefined
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center px-4 pb-4">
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
        className="bg-[#0f172a] w-full max-w-md rounded-[40px] overflow-hidden shadow-2xl relative z-10 flex flex-col border border-white/10"
      >
        <div className="p-8 flex items-center justify-between bg-black/20">
          <div>
            <h3 className="text-2xl font-bold text-white font-display tracking-tight">Log OT Module</h3>
            <p className="text-[10px] font-black text-blue-accent uppercase tracking-widest mt-1 opacity-60">Manual Record Initialization</p>
          </div>
          <button onClick={onClose} className="p-3 bg-white/5 rounded-full text-text-muted hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh] scrollbar-hide">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Temporal Node</label>
            <input
              type="date"
              className="w-full p-5 bg-black/40 text-white font-mono font-black text-lg rounded-[32px] border border-white/5 focus:border-blue-accent outline-none shadow-inner transition-all invert brightness-200 contrast-100"
              style={{ colorScheme: 'dark' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Hours (H)</label>
              <input
                type="number"
                step="0.1"
                placeholder="0.0"
                className="w-full p-5 bg-black/40 text-amber-500 font-mono font-black text-2xl rounded-[32px] border border-white/5 focus:border-amber-500 outline-none text-center shadow-inner"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Rate / H</label>
              <input
                type="number"
                className="w-full p-5 bg-black/40 text-white font-mono font-black text-2xl rounded-[32px] border border-white/5 focus:border-blue-accent outline-none text-center shadow-inner"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </div>
          </div>

          <button
            onClick={() => setIsExtra(!isExtra)}
            className={`w-full p-6 rounded-[32px] border transition-all flex items-center justify-between ${isExtra ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-xl' : 'bg-black/20 border-white/5 text-text-muted'}`}
          >
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl ${isExtra ? 'bg-amber-500 text-black' : 'bg-white/5'}`}>
                <Star size={20} fill={isExtra ? 'currentColor' : 'none'} />
              </div>
              <div className="text-left">
                <div className="text-[10px] font-black uppercase tracking-widest">Extra Duty Multiplier</div>
                <div className="text-[8px] font-bold opacity-50 uppercase mt-0.5">X{job.extraDutyMultiplier} Factor Active</div>
              </div>
            </div>
            <div className={`w-3 h-3 rounded-full ${isExtra ? 'bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'border-2 border-white/10'}`} />
          </button>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Context Note</label>
            <textarea
              placeholder="Operational details..."
              className="w-full p-5 bg-black/40 text-white rounded-[32px] border border-white/5 focus:border-blue-accent outline-none font-bold text-sm min-h-[100px] resize-none shadow-inner"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="p-8 bg-black/40 border-t border-white/5">
          <button
            onClick={handleSave}
            disabled={!isValid}
            className={`w-full py-6 rounded-[32px] transition-all active:scale-95 flex items-center justify-center gap-4 font-black uppercase tracking-[0.3em] text-xs shadow-2xl ${isValid ? 'bg-blue-accent text-white shadow-blue-accent/20' : 'bg-white/5 text-text-muted opacity-40 cursor-not-allowed'}`}
          >
            <Save size={20} />
            <span>Store OT Record</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
