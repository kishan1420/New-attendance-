import React, { ReactNode, useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Calendar as CalendarIcon, Clock, Banknote, ListTodo, Settings as SettingsIcon, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Screens
import HomeScreen from './presentation/screens/HomeScreen';
import CalendarScreen from './presentation/screens/CalendarScreen';
import OTHistoryScreen from './presentation/screens/OTHistoryScreen';
import SalaryScreen from './presentation/screens/SalaryScreen';
import EventsScreen from './presentation/screens/EventsScreen';
import SettingsScreen from './presentation/screens/SettingsScreen';
import AddJobScreen from './presentation/screens/AddJobScreen';

const SplashScreen = () => (
  <div className="fixed inset-0 bg-bg-dark flex flex-col items-center justify-center text-text-primary z-50">
    <motion.div 
      initial={{ scale: 0, rotate: -45 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', damping: 15 }}
      className="p-8 bg-surface-dark rounded-[40px] mb-8 border border-border-dark shadow-2xl"
    >
      <Clock size={80} className="text-emerald-500 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]" />
    </motion.div>
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="text-center"
    >
      <h1 className="text-4xl font-black tracking-tightest text-text-primary uppercase">Attendance</h1>
      <p className="text-emerald-500 opacity-80 mt-3 text-xs font-black uppercase tracking-[0.4em]">Tracker & Calculator</p>
    </motion.div>
  </div>
);

export default function App() {
  const [isSplashLoaded, setIsSplashLoaded] = useState(true);
  const location = useLocation();
  
  useEffect(() => {
    const timer = setTimeout(() => setIsSplashLoaded(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (isSplashLoaded) return <SplashScreen />;

  const isNavVisible = !['/add-job'].includes(location.pathname);

  return (
    <div className="flex flex-col h-screen bg-bg-dark text-text-primary font-sans selection:bg-emerald-500/20 selection:text-emerald-400 overflow-hidden">
      <main className="flex-1 overflow-y-auto mb-20 scroll-smooth bg-transparent">
        <AnimatePresence mode="wait">
          <Routes location={location}>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/calendar" element={<CalendarScreen />} />
            <Route path="/ot" element={<OTHistoryScreen />} />
            <Route path="/salary" element={<SalaryScreen />} />
            <Route path="/events" element={<EventsScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/add-job" element={<AddJobScreen />} />
          </Routes>
        </AnimatePresence>
      </main>

      {isNavVisible && (
        <nav className="fixed bottom-0 left-0 right-0 bg-[#0f172a]/80 backdrop-blur-2xl border-t border-white/5 h-20 shadow-2xl flex items-center justify-around px-4 z-40">
          <NavItem to="/" icon={<HomeIcon size={20} />} label="Home" />
          <NavItem to="/calendar" icon={<CalendarIcon size={20} />} label="Days" />
          <NavItem to="/ot" icon={<Clock size={20} />} label="OT" />
          <NavItem to="/salary" icon={<Banknote size={20} />} label="Salary" />
          <NavItem to="/settings" icon={<SettingsIcon size={20} />} label="Config" />
        </nav>
      )}
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = location.pathname === to;

  return (
    <button
      onClick={() => navigate(to)}
      className={`flex flex-col items-center justify-center space-y-1 transition-all duration-300 relative flex-1 ${isActive ? 'text-blue-accent' : 'text-text-muted opacity-40 hover:opacity-100'}`}
    >
      <div className={`p-2 transition-all duration-300 ${isActive ? 'scale-110' : ''}`}>
        {icon}
      </div>
      <span className={`text-[8px] font-black uppercase tracking-[0.2em] transition-all duration-300`}>
        {label}
      </span>
      {isActive && (
        <motion.div
          layoutId="nav-glow"
          className="absolute -top-1 w-10 h-8 bg-blue-accent/10 blur-xl rounded-full"
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      )}
    </button>
  );
}
