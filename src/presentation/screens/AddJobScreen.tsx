import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { jobRepository } from '../../data/repository/JobRepository';

export default function AddJobScreen() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [salaryType, setSalaryType] = useState<'MONTHLY' | 'PER_DAY'>('MONTHLY');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [workingDays, setWorkingDays] = useState('26');
  const [currency, setCurrency] = useState('₹');
  const [otRate, setOtRate] = useState('');
  const [extraDutyMultiplier, setExtraDutyMultiplier] = useState('2.0');
  const [pfPercentage, setPfPercentage] = useState('12');

  const currencies = ['₹', '$', '€', '£', 'AED'];

  // Real-time validation
  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    if (name.length > 0 && name.length < 3) errs.name = 'Profile name too short';
    if (salaryAmount && parseFloat(salaryAmount) <= 0) errs.salary = 'Invalid amount';
    if (workingDays && (parseInt(workingDays) < 1 || parseInt(workingDays) > 31)) errs.days = 'Must be 1-31';
    if (otRate && parseFloat(otRate) < 0) errs.ot = 'Invalid rate';
    if (pfPercentage && (parseFloat(pfPercentage) < 0 || parseFloat(pfPercentage) > 50)) errs.pf = 'Invalid % (0-50)';
    return errs;
  }, [name, salaryAmount, workingDays, otRate, pfPercentage]);

  const isValid = name.length >= 3 && salaryAmount && otRate && Object.keys(errors).length === 0;

  const handleSave = async () => {
    if (!isValid) return;

    await jobRepository.insertJob({
      name,
      salaryType,
      salaryAmount: parseFloat(salaryAmount),
      workingDaysPerMonth: parseInt(workingDays),
      currency,
      overtimeRatePerHour: parseFloat(otRate),
      extraDutyMultiplier: parseFloat(extraDutyMultiplier),
      pfPercentage: parseFloat(pfPercentage) || 0,
      createdAt: Date.now()
    });

    navigate('/');
  };

  return (
    <div className="flex flex-col h-full bg-bg-dark min-h-screen">
      <header className="bg-header-dark p-6 sticky top-0 z-20 border-b border-white/5 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-surface-dark border border-white/5 rounded-xl text-text-muted hover:text-white transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-white font-display tracking-tight">Provision Entity</h2>
            <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mt-1 opacity-60">Job Parameters & Rules</p>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-8 flex-1 max-w-lg mx-auto w-full">
        {/* Profile Name */}
        <section className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em]">Module Identifier</label>
            {name.length >= 3 && <CheckCircle2 size={14} className="text-emerald-accent" />}
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="e.g. Senior Security Specialist"
              className={`w-full p-5 bg-[#121a2e] text-white placeholder:text-white/10 rounded-[32px] border transition-all outline-none font-bold text-lg shadow-inner ${errors.name ? 'border-rose-accent/50' : 'border-white/5 focus:border-blue-accent/50'}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && (
              <p className="mt-2 ml-4 text-[9px] font-black text-rose-accent uppercase tracking-widest flex items-center gap-1">
                <AlertCircle size={10} /> {errors.name}
              </p>
            )}
          </div>
        </section>

        {/* Salary Type & Currency */}
        <div className="grid grid-cols-2 gap-6">
          <section className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1">Earnings Basis</label>
            <div className="flex bg-[#121a2e] border border-white/5 p-1.5 rounded-[24px]">
              <button
                className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[18px] transition-all ${salaryType === 'MONTHLY' ? 'bg-blue-accent text-white shadow-xl shadow-blue-accent/20' : 'text-text-muted hover:text-white'}`}
                onClick={() => setSalaryType('MONTHLY')}
              >
                Monthly
              </button>
              <button
                className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-[18px] transition-all ${salaryType === 'PER_DAY' ? 'bg-blue-accent text-white shadow-xl shadow-blue-accent/20' : 'text-text-muted hover:text-white'}`}
                onClick={() => setSalaryType('PER_DAY')}
              >
                Daily
              </button>
            </div>
          </section>
          <section className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1">Currency Unit</label>
            <div className="relative">
              <select
                className="w-full p-4 bg-[#121a2e] text-white border border-white/5 rounded-[24px] focus:border-blue-accent outline-none font-black text-lg appearance-none text-center transition-all cursor-pointer shadow-inner"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </section>
        </div>

        {/* Salary Amount & Days */}
        <div className="grid grid-cols-2 gap-6">
          <section className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1">Base Yield</label>
            <div className="relative">
              <input
                type="number"
                placeholder="0.00"
                className={`w-full p-5 bg-black/40 text-emerald-accent font-mono font-black text-2xl rounded-[32px] border transition-all text-center outline-none shadow-inner ${errors.salary ? 'border-rose-accent/50' : 'border-white/5 focus:border-emerald-accent'}`}
                value={salaryAmount}
                onChange={(e) => setSalaryAmount(e.target.value)}
              />
              {errors.salary && <AlertCircle size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-rose-accent" />}
            </div>
          </section>
          <section className="space-y-4">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1">Duty Cycle (Days)</label>
            <input
              type="number"
              placeholder="26"
              className={`w-full p-5 bg-black/40 text-white font-mono font-black text-2xl rounded-[32px] border transition-all text-center outline-none shadow-inner ${errors.days ? 'border-rose-accent/50' : 'border-white/5 focus:border-blue-accent'}`}
              value={workingDays}
              onChange={(e) => setWorkingDays(e.target.value)}
            />
          </section>
        </div>

        {/* Overtime & PF Settings */}
        <div className="p-8 bg-[#121a2e] border border-white/5 rounded-[40px] space-y-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
             <Save size={100} strokeWidth={1} />
          </div>

          <h3 className="text-[10px] font-black text-white uppercase tracking-[0.4em] border-b border-white/5 pb-6">Advanced Algorithms</h3>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-[9px] font-black text-text-muted uppercase tracking-widest pl-1">OT Rate / Hour</label>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 font-mono font-black text-text-muted/40">{currency}</span>
                <input
                  type="number"
                  placeholder="0.00"
                  className={`w-full pl-12 pr-4 py-5 bg-black/40 text-blue-accent rounded-[24px] border border-white/5 focus:border-blue-accent outline-none font-mono font-black transition-all shadow-inner ${errors.ot ? 'border-rose-accent/50' : ''}`}
                  value={otRate}
                  onChange={(e) => setOtRate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[9px] font-black text-text-muted uppercase tracking-widest pl-1">PF Factor (%)</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  placeholder="12"
                  className={`w-full p-5 bg-black/40 text-rose-accent rounded-[24px] border border-white/5 focus:border-rose-accent outline-none font-mono font-black transition-all text-center shadow-inner ${errors.pf ? 'border-rose-accent/50' : ''}`}
                  value={pfPercentage}
                  onChange={(e) => setPfPercentage(e.target.value)}
                />
                {errors.pf && <AlertCircle size={12} className="absolute right-3 top-3 text-rose-accent" />}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[9px] font-black text-text-muted uppercase tracking-widest pl-1">Extra Duty Multiplier (X)</label>
            <input
              type="number"
              step="0.1"
              placeholder="2.0"
              className="w-full p-5 bg-black/40 text-white font-mono font-black text-2xl rounded-[24px] border border-white/5 focus:border-blue-accent outline-none transition-all text-center shadow-inner"
              value={extraDutyMultiplier}
              onChange={(e) => setExtraDutyMultiplier(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="p-6 pb-12 bg-transparent sticky bottom-0 z-20">
        <button
          onClick={handleSave}
          disabled={!isValid}
          className={`w-full py-6 rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all active:scale-95 flex items-center justify-center space-x-4 font-black uppercase tracking-[0.3em] text-xs ${isValid ? 'bg-blue-accent text-white shadow-blue-accent/20 hover:scale-[1.02]' : 'bg-[#121a2e] border border-white/5 text-text-muted opacity-40 cursor-not-allowed'}`}
        >
          <Save size={20} />
          <span>INITIALIZE JOB MODULE</span>
        </button>
      </div>
    </div>
  );
}
