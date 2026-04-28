import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Plus, Settings, Calendar as CalendarIcon, Wallet, Briefcase, Zap } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay } from 'date-fns';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db/AppDatabase';
import { attendanceRepository } from '../../data/repository/AttendanceRepository';
import { calculateSalaryUseCase } from '../../domain/usecase/CalculateSalaryUseCase';

export default function HomeScreen() {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  
  const jobs = useLiveQuery(() => db.jobs.toArray());
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  
  const selectedJob = jobs?.find(j => j.id === selectedJobId) || jobs?.[0];
  const monthPrefix = format(selectedMonth, 'yyyy-MM');

  const attendance = useLiveQuery(
    () => selectedJob?.id ? attendanceRepository.getAttendanceForMonth(selectedJob.id, monthPrefix) : Promise.resolve([]),
    [selectedJob?.id, monthPrefix]
  );

  const [salaryResult, setSalaryResult] = useState<any>(null);

  useEffect(() => {
    if (selectedJob) {
      if (!selectedJobId) setSelectedJobId(selectedJob.id!);
      
      calculateSalaryUseCase.execute(selectedJob, monthPrefix).then(setSalaryResult);
    }
  }, [selectedJob, monthPrefix]);

  if (!jobs || jobs.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-8 bg-bg-dark min-h-screen">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-surface-dark border border-border-dark text-emerald-accent rounded-3xl flex items-center justify-center shadow-2xl"
        >
          <Wallet size={48} strokeWidth={1.5} />
        </motion.div>
        <div className="space-y-3 max-w-xs">
          <h2 className="text-2xl font-bold text-text-primary tracking-tight font-display">No Profiles Found</h2>
          <p className="text-[10px] text-text-muted leading-relaxed uppercase tracking-widest font-bold opacity-60">
            Create your professional job profile to start tracking your financial journey.
          </p>
        </div>
        <button
          onClick={() => navigate('/add-job')}
          className="bg-emerald-accent text-black px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-accent/20 flex items-center space-x-3 active:scale-95 transition-all"
        >
          <Plus size={20} />
          <span>New Profile</span>
        </button>
      </div>
    );
  }

  const calendarDays = eachDayOfInterval({
    start: startOfMonth(selectedMonth),
    end: endOfMonth(selectedMonth),
  });

  const getDayStatus = (date: Date) => {
    const record = attendance?.find(a => isSameDay(new Date(a.date), date));
    return record?.status;
  };

  const counts = {
    PRESENT: attendance?.filter(a => a.status === 'PRESENT').length || 0,
    ABSENT: attendance?.filter(a => a.status === 'ABSENT').length || 0,
    HALF_DAY: attendance?.filter(a => a.status === 'HALF_DAY').length || 0,
  };

  return (
    <div className="bg-bg-dark min-h-screen flex flex-col text-text-primary font-sans">
      {/* Header Container */}
      <div className="bg-[#0f172a] px-6 pt-12 pb-8 rounded-b-[40px] shadow-2xl space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-accent/5 blur-[100px] -translate-y-1/2 translate-x-1/2 rounded-full" />
        
        <div className="flex items-center justify-between relative z-10">
          <h1 className="text-lg font-bold tracking-[0.2em] font-display text-blue-accent uppercase">
            MY ATTENDANCE
          </h1>
          <div className="w-10 h-10 rounded-full bg-blue-accent flex items-center justify-center text-xs font-black shadow-lg shadow-blue-accent/30">
            RS
          </div>
        </div>

        <div className="text-center relative z-10">
          <p className="text-sm font-medium text-text-muted/80">
            {format(selectedMonth, 'MMMM yyyy')} • {selectedJob?.name}
          </p>
        </div>
      </div>

      <div className="px-6 -mt-4 flex-1 space-y-6 pb-24 max-w-lg mx-auto w-full">
        {/* Calendar Grid Section */}
        <div className="bg-[#121a2e]/60 backdrop-blur-xl border border-white/5 rounded-[32px] p-6 shadow-xl">
          <div className="grid grid-cols-7 gap-1 mb-4">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={`${d}-${i}`} className="text-[10px] font-black text-text-muted/40 text-center pb-2 uppercase tracking-widest">{d}</div>
            ))}
            {Array.from({ length: calendarDays[0].getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}
            {calendarDays.map(day => {
              const status = getDayStatus(day);
              const isToday = isSameDay(day, new Date());
              return (
                <div 
                  key={day.toISOString()}
                  className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-bold transition-all relative
                    ${status === 'PRESENT' ? 'bg-emerald-accent/20 text-emerald-accent border border-emerald-accent/30' : 
                      status === 'ABSENT' ? 'bg-rose-accent/20 text-rose-accent border border-rose-accent/30' : 
                      status === 'HALF_DAY' ? 'bg-blue-accent/20 text-blue-accent border border-blue-accent/30' : 
                      'bg-surface-dark/40 text-text-muted/40 border border-white/5'}
                    ${isToday ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-bg-dark' : ''}
                  `}
                >
                  {format(day, 'd')}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3 mt-6">
            <SummaryTile 
              label="Present" 
              value={counts.PRESENT} 
              color="text-emerald-accent" 
              bgColor="bg-emerald-accent/5" 
            />
            <SummaryTile 
              label="Absent" 
              value={counts.ABSENT} 
              color="text-rose-accent" 
              bgColor="bg-rose-accent/5" 
            />
            <SummaryTile 
              label="Half Day" 
              value={counts.HALF_DAY} 
              color="text-blue-accent" 
              bgColor="bg-blue-accent/5" 
            />
          </div>
        </div>

        {/* Salary Result Card */}
        {salaryResult && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#121a2e] border border-blue-accent/20 rounded-[32px] p-8 shadow-2xl relative overflow-hidden group"
            onClick={() => navigate('/salary')}
          >
            <div className="absolute top-0 right-0 p-4 opacity-20">
              <Zap size={40} className="text-blue-accent" />
            </div>
            
            <div className="text-center space-y-1">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em]">
                Net Payable • {format(selectedMonth, 'MMMM yyyy')}
              </p>
              <h2 className="text-5xl font-mono font-extrabold text-white tracking-tightest mt-2 flex items-center justify-center">
                <span className="text-3xl mr-1 font-sans">{selectedJob?.currency}</span>
                {salaryResult.netPayable.toLocaleString()}
              </h2>
              <div className="flex justify-center items-center gap-3 mt-4">
                <span className="text-[10px] font-bold text-emerald-accent uppercase tracking-wider">
                  + {selectedJob?.currency}{salaryResult.totalOTPay.toLocaleString()} Overtime
                </span>
                <div className="w-1 h-1 rounded-full bg-white/10" />
                <span className="text-[10px] font-bold text-rose-accent uppercase tracking-wider">
                  - {selectedJob?.currency}{salaryResult.totalAdvance.toLocaleString()} Advance
                </span>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-white/5 flex justify-center">
              <button className="text-[10px] font-black text-blue-accent uppercase tracking-[0.4em] hover:scale-110 transition-transform">
                View Full Slip →
              </button>
            </div>
          </motion.div>
        )}

        {/* Floating Action Menu Button (Settings) */}
        <div className="fixed bottom-24 right-6 space-y-4 flex flex-col items-end">
           <button 
             onClick={() => navigate('/settings')}
             className="w-12 h-12 bg-surface-dark border border-border-dark rounded-2xl flex items-center justify-center text-text-muted hover:text-white transition-all shadow-xl"
           >
             <Settings size={20} />
           </button>
           <button 
             onClick={() => navigate('/calendar')}
             className="w-16 h-16 bg-blue-accent text-white rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-accent/40 active:scale-95 transition-all"
           >
             <CalendarIcon size={28} />
           </button>
        </div>
      </div>
    </div>
  );
}

function SummaryTile({ label, value, color, bgColor }: { label: string, value: number, color: string, bgColor: string }) {
  return (
    <div className={`${bgColor} border border-white/5 p-4 rounded-2xl text-center flex flex-col items-center justify-center`}>
      <div className={`${color} font-mono font-black text-2xl leading-none mb-1`}>{value}</div>
      <div className="text-[8px] text-text-muted uppercase font-black tracking-widest">{label}</div>
    </div>
  );
}

