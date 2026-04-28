import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Briefcase, 
  Globe, 
  Bell, 
  Moon, 
  Info, 
  ChevronLeft,
  ChevronRight, 
  Trash2,
  AlertTriangle,
  Plus,
  Download,
  Upload
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db/AppDatabase';
import { jobRepository } from '../../data/repository/JobRepository';

export default function SettingsScreen() {
  const navigate = useNavigate();
  const jobs = useLiveQuery(() => db.jobs.toArray());
  const [darkMode, setDarkMode] = useState(true);

  const handleExportData = async () => {
    try {
      const data = {
        jobs: await db.jobs.toArray(),
        attendance: await db.attendance.toArray(),
        overtime: await db.overtime.toArray(),
        advance: await db.advance.toArray(),
        events: await db.events.toArray(),
        exportDate: new Date().toISOString(),
        version: '2.4.0'
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `salary_kernel_dump_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export system data');
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        
        if (!data.jobs || !Array.isArray(data.jobs)) {
          throw new Error('Invalid file structure');
        }

        if (confirm('Importing data will replace all existing local database nodes. Proceed with initialization?')) {
          await db.transaction('rw', [db.jobs, db.attendance, db.overtime, db.advance, db.events], async () => {
            await db.jobs.clear();
            await db.attendance.clear();
            await db.overtime.clear();
            await db.advance.clear();
            await db.events.clear();
            
            // Removing IDs to allow auto-increment if needed, 
            // but bulkAdd usually respects them if they are in the array and the table is empty
            await db.jobs.bulkAdd(data.jobs || []);
            await db.attendance.bulkAdd(data.attendance || []);
            await db.overtime.bulkAdd(data.overtime || []);
            await db.advance.bulkAdd(data.advance || []);
            await db.events.bulkAdd(data.events || []);
          });
          
          alert('System data restored successfully.');
          window.location.reload();
        }
      } catch (err) {
        console.error('Import failed:', err);
        alert('Failed to import data: The file is corrupt or incompatible.');
      } finally {
        e.target.value = ''; 
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteJob = async (id: number) => {
    if (confirm('Delete this job profile? All attendance and overtime data will be lost forever.')) {
      await jobRepository.deleteJob(id);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-dark pb-24">
      <header className="bg-header-dark p-6 sticky top-0 z-20 border-b border-white/5 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-surface-dark border border-white/5 rounded-xl text-text-muted hover:text-white transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-white font-display tracking-tight">Configuration</h2>
            <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mt-1 opacity-60">System & Database</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
        {/* Hidden File Input for Import */}
        <input 
          type="file" 
          id="import-data" 
          className="hidden" 
          accept=".json"
          onChange={handleImportData}
        />

        {/* Profile Card */}
        <div className="bg-[#121a2e] p-8 rounded-[40px] flex items-center gap-6 border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-accent/5 blur-3xl rounded-full" />
          <div className="w-20 h-20 bg-blue-accent/10 border border-blue-accent/20 rounded-3xl flex items-center justify-center text-blue-accent shadow-lg shadow-blue-accent/10">
            <User size={40} strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white font-display tracking-tight">Personal Profile</h3>
            <p className="text-[10px] font-black text-emerald-accent uppercase tracking-[0.2em] mt-1 font-bold">Secure Offline Environment</p>
          </div>
        </div>

        {/* Section: Job Management */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Active Job Entities</label>
          <div className="bg-[#121a2e] rounded-[32px] overflow-hidden border border-white/5 divide-y divide-white/5 shadow-lg">
            {jobs?.map(job => (
              <div key={job.id} className="p-6 flex items-center justify-between group transition-all hover:bg-white/[0.02]">
                <div className="flex items-center gap-5">
                   <div className="p-4 bg-bg-dark rounded-2xl text-text-muted border border-white/5">
                    <Briefcase size={20} />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-white text-base tracking-tight">{job.name}</h4>
                    <p className="text-[10px] font-black text-blue-accent uppercase tracking-widest leading-none">
                      {job.currency} {job.salaryAmount.toLocaleString()} • {job.salaryType}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => job.id && handleDeleteJob(job.id)}
                  className="p-3 text-text-muted hover:text-rose-accent hover:bg-rose-accent/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100 border border-transparent hover:border-rose-accent/20"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
            <button
              onClick={() => navigate('/add-job')}
              className="w-full p-6 flex items-center justify-between text-emerald-accent font-black text-[10px] uppercase tracking-widest hover:bg-emerald-accent/5 transition-all group"
            >
              <div className="flex items-center gap-5">
                <div className="p-4 bg-emerald-accent/10 rounded-2xl text-emerald-accent border border-emerald-accent/20 group-hover:scale-110 transition-transform">
                  <Plus size={20} />
                </div>
                <span>Provision New Entity</span>
              </div>
              <ChevronRight size={20} className="opacity-40" />
            </button>
          </div>
        </div>

        {/* Section: Customization */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Interface & Nodes</label>
          <div className="bg-[#121a2e] rounded-[32px] overflow-hidden border border-white/5 divide-y divide-white/5 shadow-lg">
            <SettingToggleItem 
              icon={<Moon size={20} />} 
              label="Neural Appearance (Dark)" 
              value={darkMode} 
              onToggle={() => setDarkMode(!darkMode)} 
            />
            <SettingLinkItem icon={<Globe size={20} />} label="Regional Database" value="Global / ₹" />
            <SettingLinkItem icon={<Bell size={20} />} label="Service Notifications" value="Active" />
          </div>
        </div>

        {/* Section: Data Migration */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Cloud Sync & Backup</label>
          <div className="bg-[#121a2e] rounded-[32px] overflow-hidden border border-white/5 divide-y divide-white/5 shadow-lg">
            <div 
              onClick={handleExportData}
              className="p-6 flex items-center justify-between group cursor-pointer hover:bg-white/[0.02] transition-all"
            >
              <div className="flex items-center gap-5">
                <div className="p-3 bg-bg-dark border border-white/5 rounded-2xl text-emerald-accent">
                  <Download size={20} />
                </div>
                <span className="font-bold text-white text-sm tracking-tight">Export Recovery File</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black text-emerald-accent uppercase tracking-widest">Generate JSON</span>
              </div>
            </div>

            <label 
              htmlFor="import-data"
              className="p-6 flex items-center justify-between group cursor-pointer hover:bg-white/[0.02] transition-all"
            >
              <div className="flex items-center gap-5">
                <div className="p-3 bg-bg-dark border border-white/5 rounded-2xl text-blue-accent">
                  <Upload size={20} />
                </div>
                <span className="font-bold text-white text-sm tracking-tight">Restore System Data</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black text-blue-accent uppercase tracking-widest">Upload Build</span>
              </div>
            </label>
          </div>
        </div>

        {/* Section: Maintenance */}
        <div className="space-y-4 pb-12">
          <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] pl-1 opacity-50">Terminal Ops</label>
          <div className="bg-[#121a2e] rounded-[32px] overflow-hidden border border-white/5 divide-y divide-white/5 shadow-lg">
            <SettingLinkItem icon={<Info size={20} />} label="Kernel Version" value="v2.4.0-PRO" />
            <button className="w-full p-6 flex items-center gap-5 text-rose-accent font-black text-[10px] uppercase tracking-widest hover:bg-rose-accent/5 transition-all">
                <div className="p-4 bg-rose-accent/10 rounded-2xl">
                  <AlertTriangle size={20} />
                </div>
                <span>Purge All System Data</span>
            </button>
          </div>
        </div>
      </div>
      <div className="text-center py-6">
        <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em]">Neural Interface v2.4</p>
      </div>
    </div>
  );
}

function SettingToggleItem({ icon, label, value, onToggle }: any) {
  return (
    <div className="p-6 flex items-center justify-between group">
      <div className="flex items-center gap-5">
        <div className="p-3 bg-bg-dark border border-white/5 rounded-2xl text-text-muted">
          {icon}
        </div>
        <span className="font-bold text-white text-sm tracking-tight">{label}</span>
      </div>
      <button
        onClick={onToggle}
        className={`w-12 h-7 rounded-full relative transition-all duration-500 ${value ? 'bg-blue-accent' : 'bg-white/10'}`}
      >
        <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-xl transition-all duration-300 ${value ? 'left-6' : 'left-1'}`} />
      </button>
    </div>
  );
}

function SettingLinkItem({ icon, label, value }: any) {
  return (
    <div className="p-6 flex items-center justify-between group cursor-pointer hover:bg-white/[0.02] transition-all">
      <div className="flex items-center gap-5">
        <div className="p-3 bg-bg-dark border border-white/5 rounded-2xl text-text-muted">
          {icon}
        </div>
        <span className="font-bold text-white text-sm tracking-tight">{label}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">{value}</span>
        <ChevronRight size={18} className="text-text-muted opacity-30" />
      </div>
    </div>
  );
}
