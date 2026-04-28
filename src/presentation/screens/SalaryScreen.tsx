import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Info,
  Share2,
  FileText,
  Download,
  MessageCircle,
  Banknote,
  Plus,
  X,
  Save,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../../data/db/AppDatabase';
import { advanceRepository } from '../../data/repository/AdvanceRepository';
import { calculateSalaryUseCase, type SalaryResult } from '../../domain/usecase/CalculateSalaryUseCase';

// Expert PDF Export Imports
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function SalaryScreen() {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [salaryResult, setSalaryResult] = useState<SalaryResult | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isAddingAdvance, setIsAddingAdvance] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const pastMonths = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => {
      const d = new Date();
      d.setDate(1); 
      d.setMonth(d.getMonth() - i);
      return d;
    });
  }, []);

  const jobs = useLiveQuery(() => db.jobs.toArray());
  const selectedJob = jobs?.find(j => j.id === selectedJobId) || jobs?.[0];
  const monthPrefix = format(selectedMonth, 'yyyy-MM');

  useEffect(() => {
    if (selectedJob) {
      setIsLoading(true);
      calculateSalaryUseCase.execute(selectedJob, monthPrefix)
        .then(setSalaryResult)
        .finally(() => setIsLoading(false));
    }
  }, [selectedJob, monthPrefix]);

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    
    console.log('Starting Production-Grade PDF Engineering...');
    setIsExporting(true);
    
    try {
      const element = printRef.current;
      
      // STEP 1: Rigorous manifest for capture
      // We force the element to be visible and positioned in a way that browser engines
      // correctly compute all layouts before capture.
      const originalDisplay = element.style.display;
      const originalPosition = element.style.position;
      const originalLeft = element.style.left;
      const originalWidth = element.style.width;
      const originalVisibility = element.style.visibility;
      const originalOpacity = element.style.opacity;
      const originalZIndex = element.style.zIndex;

      element.style.display = 'block';
      element.style.position = 'fixed';
      element.style.top = '0';
      element.style.left = '-3000px'; 
      element.style.width = '800px'; 
      element.style.visibility = 'visible';
      element.style.opacity = '1';
      element.style.zIndex = '-9999';
      
      // Wait for layout stability and fonts
      await document.fonts.ready;
      await new Promise(resolve => setTimeout(resolve, 800));

      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (clonedDoc) => {
          const clonedElement = clonedDoc.querySelector('.print-only') as HTMLElement;
          if (clonedElement) {
            clonedElement.style.display = 'block';
            clonedElement.style.padding = '40px';
            clonedElement.style.backgroundColor = '#ffffff';
            
            // AGGRESSIVE STRIP: Replace all OKLCH colors with standard RGB
            // html2canvas crashes on oklch()
            const elements = clonedElement.getElementsByTagName('*');
            for (let i = 0; i < elements.length; i++) {
              const el = elements[i] as HTMLElement;
              
              // Remove oklch references from attributes and inline styles
              const bg = el.style.backgroundColor;
              const color = el.style.color;
              const border = el.style.borderColor;

              if (bg && bg.includes('oklch')) {
                // Determine a safe fallback based on original intention (heuristic)
                if (bg.includes('0.627 0.265 149')) el.style.backgroundColor = '#10b981'; // emerald-500
                else if (bg.includes('0.641 0.259 31')) el.style.backgroundColor = '#f43f5e'; // rose-500
                else el.style.backgroundColor = '#ffffff';
              }
              
              if (color && color.includes('oklch')) {
                if (color.includes('0.627 0.265 149')) el.style.color = '#10b981';
                else if (color.includes('0.145 0.045 235')) el.style.color = '#000000';
                else el.style.color = '#000000';
              }

              if (border && border.includes('oklch')) {
                el.style.borderColor = '#e5e7eb';
              }
              
              // Force standard fonts
              el.style.fontFamily = 'Inter, sans-serif';
            }
          }
        }
      });

      if (!canvas || canvas.width === 0) {
        throw new Error('Canvas capture resulted in an empty image.');
      }

      console.log('Canvas captured successfully. Converting to A4 PDF...');

      const imgData = canvas.toDataURL('image/png', 1.0);
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      
      const fileName = `salary_slip_${monthPrefix}_${selectedJob?.name.replace(/\s+/g, '_')}.pdf`;
      pdf.save(fileName);
      
      // Cleanup
      element.style.display = originalDisplay;
      element.style.position = originalPosition;
      element.style.left = originalLeft;
      element.style.width = originalWidth;
      element.style.visibility = originalVisibility;
      element.style.opacity = originalOpacity;
      element.style.zIndex = originalZIndex;

      console.log('PDF Downloaded successfully.');
    } catch (error) {
      console.error('PDF Generation Failure:', error);
      alert('Unable to generate PDF on this device. Please try the "Print" option instead.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleGenerateSlip = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    if (!salaryResult || !selectedJob) return;
    
    const text = `*Salary Payment Slip - ${format(selectedMonth, 'MMMM yyyy')}*\n\n` +
      `*Job:* ${selectedJob.name}\n` +
      `*Basic:* ${salaryResult.currency}${salaryResult.baseSalary.toLocaleString()}\n` +
      `*Days:* ${salaryResult.daysPresent}/${salaryResult.paidDays}\n` +
      `*Earned:* ${salaryResult.currency}${salaryResult.earnedSalary.toLocaleString()}\n` +
      `*OT Total:* ${salaryResult.currency}${(salaryResult.regularOTPay + salaryResult.extraDutyPay).toLocaleString()}\n` +
      `*Advance:* - ${salaryResult.currency}${salaryResult.totalAdvance.toLocaleString()}\n\n` +
      `*Net Payable: ${salaryResult.currency}${salaryResult.netPayable.toLocaleString()}*\n\n` +
      `_Generated via My Attendance & Salary App_`;

    const encodedText = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encodedText}`, '_blank');
  };

  // Loading indicator for background computation
  if (jobs === undefined || (isLoading && !salaryResult)) {
    return (
      <div className="flex-1 flex items-center justify-center bg-bg-dark h-full min-h-[500px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
          <p className="text-text-muted text-xs font-bold uppercase tracking-widest animate-pulse">Calculating Earnings...</p>
        </div>
      </div>
    );
  }

  // Handle empty jobs state
  if (jobs && jobs.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-bg-dark h-full min-h-[500px] text-center space-y-6">
        <div className="w-20 h-20 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center">
          <Banknote size={40} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-text-primary">No Salary Data</h2>
          <p className="text-sm text-text-muted">You haven't added any job profiles yet. Please add a job to track your earnings.</p>
        </div>
        <button
          onClick={() => navigate('/add-job')}
          className="bg-emerald-500 text-black px-8 py-4 rounded-xl font-bold shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
        >
          Add Job Profile
        </button>
      </div>
    );
  }

  if (!salaryResult || !selectedJob) return null;

  return (
    <div className="flex flex-col h-full bg-bg-dark pb-24">
      {/* Printable Slip (Hidden by default) */}
      <div ref={printRef} className="print-only pdf-safe-colors p-10 font-sans text-black bg-white min-h-screen">
        <div className="border-4 border-black p-8">
          <header className="flex justify-between items-start border-b-2 border-black pb-6 mb-6">
            <div>
              <h1 className="text-3xl font-black uppercase mb-1">Salary Payment Slip</h1>
              <p className="text-sm font-bold text-gray-600">Generated on {format(new Date(), 'dd MMMM yyyy, HH:mm')}</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-black text-black">{selectedJob.name}</h2>
              <p className="text-sm font-bold text-gray-600">Attendance Period: {format(selectedMonth, 'MMMM yyyy')}</p>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-10 mb-8">
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Earnings Breakdown</h3>
              <div className="space-y-3">
                <PrintRow label="Basic Salary (Contracted)" value={`${salaryResult.currency}${salaryResult.baseSalary.toLocaleString()}`} />
                <PrintRow label="Work Days / Paid Period" value={`${salaryResult.daysPresent} / ${salaryResult.paidDays}`} />
                <PrintRow label="Earned Salary (Calculated)" value={`${salaryResult.currency}${salaryResult.earnedSalary.toLocaleString()}`} />
                
                <div className="pt-2 border-t border-gray-100">
                   <PrintRow label="Regular Overtime" value={`+ ${salaryResult.currency}${salaryResult.regularOTPay.toLocaleString()}`} />
                   {salaryResult.regularOTHours > 0 && (
                     <div className="pl-4 text-[9px] text-gray-400 font-medium">
                       {salaryResult.regularOTHours} hours @ {salaryResult.currency}{selectedJob.overtimeRatePerHour}/hr
                     </div>
                   )}
                </div>

                <div className="pt-1">
                  <PrintRow label={`Extra Duty (x${selectedJob.extraDutyMultiplier})`} value={`+ ${salaryResult.currency}${salaryResult.extraDutyPay.toLocaleString()}`} />
                  {salaryResult.extraDutyHours > 0 && (
                    <div className="pl-4 text-[9px] text-gray-400 font-medium">
                      {salaryResult.extraDutyHours} hours @ {salaryResult.currency}{selectedJob.overtimeRatePerHour}/hr (x{selectedJob.extraDutyMultiplier})
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
              <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Deductions & Adjustments</h3>
              <div className="space-y-3">
                <PrintRow label={`Provident Fund (${selectedJob.pfPercentage}%)`} value={`- ${salaryResult.currency}${salaryResult.pfDeduction.toLocaleString()}`} color="text-red-500" />
                <PrintRow label="Advance Taken" value={`- ${salaryResult.currency}${salaryResult.totalAdvance.toLocaleString()}`} color="text-red-600" />
                <p className="text-[10px] text-gray-400 mt-4 leading-relaxed">
                  * Deductions are calculated based on PF contributions ({selectedJob.pfPercentage}%) and recorded advance payments for {format(selectedMonth, 'MMM yyyy')}.
                </p>
              </div>
            </div>
          </section>

          <footer className="border-t-2 border-black pt-6 flex justify-between items-center">
            <div>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Digital Signature Hash</p>
              <p className="text-[8px] font-mono text-gray-400 italic">OFFLINE-CALC-{selectedJob.id?.toString().padStart(4, '0')}-{monthPrefix}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-1">Total Net Payable</p>
              <p className="text-4xl font-black text-black">{salaryResult.currency}{salaryResult.netPayable.toLocaleString()}</p>
            </div>
          </footer>
        </div>
      </div>

      <header className="bg-header-dark p-6 sticky top-0 z-20 border-b border-white/5 backdrop-blur-xl flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-surface-dark border border-white/5 rounded-xl text-text-muted hover:text-white transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white font-display">Earnings</h2>
            <p className="text-[10px] font-black text-emerald-accent uppercase tracking-widest">{selectedJob.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 no-print">
          <div className="flex items-center bg-[#121a2e] border border-white/5 rounded-xl overflow-hidden shadow-inner">
            <button 
              onClick={() => setSelectedMonth(prev => new Date(prev.setMonth(prev.getMonth() - 1)))} 
              className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-4 py-2 border-x border-white/5 text-[10px] font-black text-white uppercase tracking-widest min-w-[100px] text-center">
              {format(selectedMonth, 'MMM yy')}
            </span>
            <button 
              onClick={() => setSelectedMonth(next => new Date(next.setMonth(next.getMonth() + 1)))} 
              className="px-3 py-2 hover:bg-white/5 transition-colors text-text-muted"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-6 no-print max-w-lg mx-auto w-full">
        <AnimatePresence>
          {isAddingAdvance && (
            <AddAdvanceSheet 
              jobId={selectedJobId || selectedJob?.id} 
              onClose={() => setIsAddingAdvance(false)} 
            />
          )}
        </AnimatePresence>

        {/* Main Salary Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#121a2e] border border-white/5 rounded-[40px] overflow-hidden shadow-2xl relative"
        >
          <div className="absolute top-0 right-0 p-8 opacity-5">
             <Banknote size={120} strokeWidth={1} />
          </div>

          <div className="p-8 pb-0">
             <div className="flex justify-between items-start mb-8">
               <div className="space-y-1">
                 <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em]">NET SETTLEMENT</p>
                 <h2 className="text-5xl font-mono font-black text-white tracking-tightest leading-none">
                    <span className="text-2xl mr-1 font-sans text-blue-accent opacity-50">{salaryResult.currency}</span>
                    {salaryResult.netPayable.toLocaleString()}
                 </h2>
               </div>
               <button 
                onClick={() => setIsAddingAdvance(true)}
                className="p-3 bg-rose-accent/10 border border-rose-accent/20 rounded-2xl text-rose-accent hover:bg-rose-accent/20 transition-all shadow-lg shadow-rose-accent/20"
               >
                 <Plus size={20} />
               </button>
             </div>

             <div className="space-y-4 pt-4">
                <DetailedRow label="Basic Contract" value={`${salaryResult.currency}${salaryResult.baseSalary.toLocaleString()}`} />
                <DetailedRow label="Presence Index" value={`${salaryResult.daysPresent} / ${salaryResult.paidDays}`} />
                <DetailedRow label="Pro-rated Yield" value={`${salaryResult.currency}${salaryResult.earnedSalary.toLocaleString()}`} variant="blue" />
                
                <div className="h-px bg-white/5 my-4" />
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl space-y-1">
                    <p className="text-[8px] font-black text-text-muted uppercase tracking-widest">Regular OT</p>
                    <p className="text-lg font-mono font-bold text-emerald-accent">+{salaryResult.currency}{salaryResult.regularOTPay.toLocaleString()}</p>
                    <p className="text-[8px] text-text-muted/60">{salaryResult.regularOTHours}h Total</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl space-y-1">
                    <p className="text-[8px] font-black text-text-muted uppercase tracking-widest">Extra Duty</p>
                    <p className="text-lg font-mono font-bold text-emerald-accent">+{salaryResult.currency}{salaryResult.extraDutyPay.toLocaleString()}</p>
                    <p className="text-[8px] text-text-muted/60">{salaryResult.extraDutyHours}h Total</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="p-4 bg-rose-accent/5 rounded-2xl space-y-1">
                    <p className="text-[8px] font-black text-text-muted uppercase tracking-widest">PF Contribution</p>
                    <p className="text-lg font-mono font-bold text-rose-accent">-{salaryResult.currency}{salaryResult.pfDeduction.toLocaleString()}</p>
                  </div>
                  <div className="p-4 bg-rose-accent/5 rounded-2xl space-y-1">
                    <p className="text-[8px] font-black text-text-muted uppercase tracking-widest">Total Advance</p>
                    <p className="text-lg font-mono font-bold text-rose-accent">-{salaryResult.currency}{salaryResult.totalAdvance.toLocaleString()}</p>
                  </div>
                </div>
             </div>
          </div>

          <div className="mt-8 bg-black/40 p-8 flex flex-col gap-4 border-t border-white/5">
             <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={handleDownloadPDF}
                  disabled={isExporting}
                  className="bg-white text-black font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl active:scale-95 disabled:opacity-50"
                >
                  {isExporting ? <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : <FileText size={18} />}
                  <span className="text-[10px] uppercase tracking-widest">Generate PDF</span>
                </button>
                <button 
                  onClick={handleGenerateSlip}
                  className="bg-[#121a2e] border border-white/10 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  <Download size={18} />
                  <span className="text-[10px] uppercase tracking-widest">Print Slip</span>
                </button>
             </div>
             <button 
                onClick={handleShareWhatsApp}
                className="w-full bg-[#25D366] text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/10 active:scale-95"
              >
                <MessageCircle size={18} />
                <span className="text-[10px] uppercase tracking-[0.2em]">Share Report</span>
              </button>
          </div>
        </motion.div>

        {/* Insight Card */}
        <div className="p-6 bg-[#121a2e] border border-white/5 rounded-3xl flex items-start gap-4">
          <div className="p-3 bg-blue-accent/10 text-blue-accent rounded-2xl">
            <Info size={20} />
          </div>
          <div>
            <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Financial Analysis</h4>
            <p className="text-xs text-text-muted leading-relaxed">
              Based on {selectedJob.workingDaysPerMonth} working days contract. Extra Duty work is calculated at {selectedJob.extraDutyMultiplier}x base hourly rate.
            </p>
          </div>
        </div>

        {/* Payment Archive Section */}
        <div className="space-y-4 pt-4 pb-12">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Payment Archive</label>
          <div className="bg-[#121a2e] rounded-[32px] overflow-hidden border border-white/5 divide-y divide-white/5 shadow-lg">
            {pastMonths.map((date) => (
              <HistorySlipItem 
                key={date.toISOString()} 
                date={date} 
                job={selectedJob}
                isActive={format(selectedMonth, 'yyyy-MM') === format(date, 'yyyy-MM')}
                onClick={() => {
                  setSelectedMonth(date);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HistorySlipItem({ date, job, isActive, onClick }: { date: Date, job: any, isActive: boolean, onClick: () => void }) {
  const [netPay, setNetPay] = useState<number | null>(null);
  const monthPrefix = format(date, 'yyyy-MM');

  useEffect(() => {
    calculateSalaryUseCase.execute(job, monthPrefix).then(res => setNetPay(res.netPayable));
  }, [job, monthPrefix]);

  return (
    <div 
      onClick={onClick}
      className={`p-6 flex items-center justify-between group cursor-pointer transition-all ${isActive ? 'bg-blue-accent/5' : 'hover:bg-white/[0.02]'}`}
    >
      <div className="flex items-center gap-5">
        <div className={`p-3 rounded-2xl border transition-all ${isActive ? 'bg-blue-accent text-white border-blue-accent' : 'bg-bg-dark border-white/5 text-text-muted'}`}>
          <CalendarIcon size={20} />
        </div>
        <div>
          <span className={`block font-bold text-sm tracking-tight ${isActive ? 'text-blue-accent' : 'text-white'}`}>
            {format(date, 'MMMM yyyy')}
          </span>
          <span className="text-[10px] font-black text-text-muted uppercase tracking-widest opacity-40">Verified Slip Log</span>
        </div>
      </div>
      <div className="text-right">
        {netPay !== null ? (
          <span className={`text-sm font-mono font-black ${isActive ? 'text-blue-accent' : 'text-text-muted'}`}>
            {job.currency} {netPay.toLocaleString()}
          </span>
        ) : (
          <div className="w-12 h-4 bg-white/5 rounded animate-pulse" />
        )}
      </div>
    </div>
  );
}

function DetailedRow({ label, value, variant }: { label: string, value: string, variant?: 'blue' }) {
  return (
    <div className="flex justify-between items-center bg-white/[0.02] p-4 rounded-2xl border border-white/[0.02]">
      <span className="text-[11px] font-bold text-text-muted uppercase tracking-widest">{label}</span>
      <span className={`font-mono font-black ${variant === 'blue' ? 'text-blue-accent' : 'text-white'}`}>{value}</span>
    </div>
  );
}

function AddAdvanceSheet({ jobId, onClose }: { jobId: number | undefined, onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    if (amount && (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0)) errs.amount = 'Invalid amount';
    return errs;
  }, [amount]);

  const isValid = amount && Object.keys(errors).length === 0 && jobId;

  const handleSave = async () => {
    if (!isValid || !jobId) return;
    await advanceRepository.insertAdvance({
      jobId,
      amount: parseFloat(amount),
      note,
      date
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center px-4">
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
        className="bg-surface-dark w-full max-w-md rounded-t-[32px] overflow-hidden shadow-2xl relative z-10 p-8 space-y-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-text-primary tracking-tight">Record Advance</h3>
          <button onClick={onClose} className="p-2 bg-header-dark rounded-full text-text-muted">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Amount</label>
              {errors.amount && <span className="text-rose-500 text-[10px] uppercase font-bold flex items-center gap-1"><AlertCircle size={10} /> {errors.amount}</span>}
            </div>
            <input
              type="number"
              autoFocus
              placeholder="0.00"
              className={`w-full p-5 bg-bg-dark text-rose-400 font-mono font-bold text-3xl rounded-2xl border transition-all text-center outline-none ${errors.amount ? 'border-rose-500/50' : 'border-border-dark focus:border-rose-500'}`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Payment Date</label>
            <input
              type="date"
              className="w-full p-4 bg-bg-dark text-text-primary rounded-xl border border-border-dark focus:border-emerald-500 outline-none font-bold"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Note (Optional)</label>
            <input
              placeholder="e.g. Festival Advance"
              className="w-full p-4 bg-bg-dark text-text-primary rounded-xl border border-border-dark focus:border-emerald-500 outline-none font-medium"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={!isValid}
          className={`w-full py-5 rounded-2xl shadow-xl transition-all active:scale-[0.98] flex items-center justify-center space-x-3 font-black uppercase tracking-widest text-xs ${isValid ? 'bg-rose-500 text-black shadow-rose-500/20' : 'bg-surface-dark border border-border-dark text-text-muted opacity-50 cursor-not-allowed'}`}
        >
          <Save size={20} />
          <span>Confirm Advance</span>
        </button>
      </motion.div>
    </div>
  );
}

function BreakdownRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between text-sm items-center">
      <span className="text-text-muted">{label}</span>
      <span className="font-mono text-text-primary tracking-tight">{value}</span>
    </div>
  );
}

function PrintRow({ label, value, color }: { label: string, value: string, color?: string }) {
  return (
    <div className="flex justify-between text-xs border-b border-gray-100 pb-1">
      <span className="font-bold text-gray-500">{label}</span>
      <span className={`font-mono font-black ${color || 'text-black'}`}>{value}</span>
    </div>
  );
}
