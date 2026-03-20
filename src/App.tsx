/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  FolderOpen, 
  PlayCircle, 
  ListMusic, 
  Settings as SettingsIcon,
  LogOut,
  User,
  Lock,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
  Users as UsersIcon,
  Battery,
  Zap,
  Activity,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import NASExplorer from './components/NASExplorer';
import MediaPlayer from './components/MediaPlayer';
import Playlists from './components/Playlists';
import Settings from './components/Settings';
import AdminDashboard from './components/AdminDashboard';
import { api, UserProfile, Settings as AppSettings } from './services/api';
import socket from './lib/socket';

type Tab = 'files' | 'media' | 'playlists' | 'settings' | 'admin';

interface ServerActivity {
  type: 'idle' | 'uploading' | 'streaming' | 'downloading';
  details: string;
  timestamp: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('files');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentFile, setCurrentFile] = useState<string | null>(null);
  const [activity, setActivity] = useState<ServerActivity | null>(null);
  const [darkMode, setDarkMode] = useState(true);
  
  // Battery State
  const [battery, setBattery] = useState<{
    level: number;
    charging: boolean;
    dischargingTime: number;
  }>({ level: 1, charging: false, dischargingTime: 0 });

  useEffect(() => {
    socket.on('connect', () => {
      setIsConnected(true);
      // Notify server start
      setActivity({ type: 'idle', details: 'Servidor Xmedia PRO Iniciado', timestamp: Date.now() });
      setTimeout(() => setActivity(null), 5000);
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('server-activity', (data: ServerActivity) => {
      setActivity(data);
      if (data.type === 'idle') {
        setTimeout(() => setActivity(null), 3000);
      }
    });
    
    checkAuth();
    fetchSettings();

    // Battery API
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((bat: any) => {
        const updateBattery = () => {
          setBattery({
            level: bat.level,
            charging: bat.charging,
            dischargingTime: bat.dischargingTime
          });
        };
        updateBattery();
        bat.addEventListener('levelchange', updateBattery);
        bat.addEventListener('chargingchange', updateBattery);
        bat.addEventListener('dischargingtimechange', updateBattery);
      });
    }

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('server-activity');
    };
  }, []);

  const checkAuth = async () => {
    try {
      const { user } = await api.auth.me();
      setUserProfile(user);
    } catch (err) {
      setUserProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const settings = await api.settings.get();
      setAppSettings(settings);
    } catch (err) {
      console.error('Failed to fetch settings');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);
    try {
      const { user } = await api.auth.login({ username, password });
      setUserProfile(user);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      setUserProfile(null);
      setActiveTab('files');
    } catch (err) {
      console.error('Logout failed');
    }
  };

  // Simulated Energy Consumption (Watts)
  const energyConsumption = useMemo(() => {
    if (!isConnected) return 0.5;
    switch (activity?.type) {
      case 'streaming': return 7.2;
      case 'uploading': return 5.8;
      case 'downloading': return 6.1;
      default: return 2.4;
    }
  }, [activity, isConnected]);

  const formatBatteryTime = (seconds: number) => {
    if (seconds === Infinity || seconds <= 0) return '--:--';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  if (loading && !userProfile) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-[#111] border border-white/5 rounded-3xl p-8 shadow-2xl"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-4">
              <FolderOpen className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Xmedia PRO</h1>
            <p className="text-white/40 text-sm text-center">
              {appSettings?.networkMode === 'local' 
                ? 'Local Network Mode - No Internet Required' 
                : 'Real Network Mode - Cloud Sync Enabled'}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/40 uppercase tracking-wider ml-1">Username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                  placeholder="Enter username"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-white/40 uppercase tracking-wider ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {loginError && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-3 text-red-500 text-sm">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <p>{loginError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Login to NAS'}
            </button>
          </form>

          <p className="mt-8 text-center text-white/20 text-xs">
            Xmedia PRO v2.5 • Private Network Protocol
          </p>
        </motion.div>
      </div>
    );
  }

  const isAdmin = userProfile.role === 'admin';

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-[#050505] text-white' : 'bg-zinc-50 text-zinc-900'} flex flex-col`}>
      {/* Setup Mode Banner */}
      {userProfile?.isSetup && (
        <div className="bg-amber-500 text-black px-6 py-2 text-center text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-4">
          <ShieldAlert className="w-4 h-4" />
          <span>Modo Configuración: Crea tu primer usuario administrador en el panel de Admin</span>
          <button 
            onClick={() => setActiveTab('admin')}
            className="bg-black text-white px-3 py-1 rounded-full text-[10px] hover:bg-black/80 transition-colors"
          >
            Ir a Admin
          </button>
        </div>
      )}

      {/* Header */}
      <header className={`h-16 border-b flex items-center justify-between px-6 backdrop-blur-xl sticky top-0 z-40 transition-colors duration-300 ${darkMode ? 'bg-[#0a0a0a]/80 border-white/5' : 'bg-white/80 border-zinc-200'}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
            <FolderOpen className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-sm">Xmedia PRO</span>
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-white/40 uppercase tracking-widest font-bold">
                {appSettings?.networkMode === 'local' ? 'Local' : 'Real'}
              </span>
              {isAdmin && (
                <span className="text-emerald-500 text-[8px] font-bold uppercase tracking-wider">Admin</span>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Energy & Battery Info */}
          <div className={`hidden sm:flex items-center gap-4 px-4 py-1.5 rounded-full border transition-colors duration-300 ${darkMode ? 'bg-white/5 border-white/5' : 'bg-zinc-100 border-zinc-200'}`}>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-amber-500" />
              <span className="text-[10px] font-mono font-bold text-amber-500/80">{energyConsumption.toFixed(1)}W/h</span>
            </div>
            <div className="w-px h-3 bg-white/10" />
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end">
                <span className={`text-[10px] font-bold ${darkMode ? 'text-white/80' : 'text-zinc-700'}`}>{Math.round(battery.level * 100)}%</span>
                <span className={`text-[8px] font-mono leading-none ${darkMode ? 'text-white/40' : 'text-zinc-500'}`}>
                  {battery.charging ? 'Cargando' : formatBatteryTime(battery.dischargingTime)}
                </span>
              </div>
              <Battery className={`w-4 h-4 ${battery.level < 0.2 ? 'text-red-500' : 'text-emerald-500'}`} />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isConnected ? (
              <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-wider">
                <Wifi className="w-3 h-3" />
                Online
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-2 py-1 bg-red-500/10 text-red-500 rounded-full text-[10px] font-bold uppercase tracking-wider">
                <WifiOff className="w-3 h-3" />
                Offline
              </div>
            )}
          </div>
          <button 
            onClick={handleLogout}
            className={`w-10 h-10 rounded-xl transition-all flex items-center justify-center group ${darkMode ? 'bg-white/5 hover:bg-red-500/10 hover:text-red-500' : 'bg-zinc-100 hover:bg-red-500/10 hover:text-red-500'}`}
          >
            <LogOut className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </header>

      {/* Notification Banner */}
      <AnimatePresence>
        {activity && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-[#111] border border-emerald-500/20 rounded-2xl p-4 shadow-2xl flex items-center gap-4 backdrop-blur-xl">
              <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center shrink-0">
                {activity.type === 'streaming' ? <PlayCircle className="w-5 h-5 text-emerald-500" /> : 
                 activity.type === 'uploading' ? <Activity className="w-5 h-5 text-emerald-500" /> :
                 <Bell className="w-5 h-5 text-emerald-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Actividad del Servidor</h4>
                <p className="text-sm text-white/60 truncate">{activity.details}</p>
              </div>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {/* Mobile Battery/Energy Info */}
        <div className="sm:hidden flex items-center justify-between px-6 py-2 bg-white/5 border-b border-white/5">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-amber-500" />
            <span className="text-[10px] font-mono font-bold text-amber-500/80">{energyConsumption.toFixed(1)}W/h</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-white/80">{Math.round(battery.level * 100)}%</span>
            <span className="text-[8px] font-mono text-white/40">
              {battery.charging ? 'Cargando' : formatBatteryTime(battery.dischargingTime)}
            </span>
            <Battery className={`w-3 h-3 ${battery.level < 0.2 ? 'text-red-500' : 'text-emerald-500'}`} />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="h-full overflow-y-auto pb-24"
          >
            {activeTab === 'files' && (
              <NASExplorer 
                isAdmin={isAdmin} 
                onPlayFile={(file) => {
                  setCurrentFile(file);
                  setActiveTab('media');
                }} 
                darkMode={darkMode}
              />
            )}
            {activeTab === 'media' && <MediaPlayer file={currentFile} darkMode={darkMode} />}
            {activeTab === 'playlists' && (
              <Playlists 
                onPlayFile={(file) => {
                  setCurrentFile(file);
                  setActiveTab('media');
                }} 
                darkMode={darkMode}
              />
            )}
            {activeTab === 'settings' && (
              <Settings 
                profile={userProfile} 
                onSettingsUpdate={fetchSettings} 
                onLogout={handleLogout}
                darkMode={darkMode}
                onDarkModeToggle={() => setDarkMode(!darkMode)}
              />
            )}
            {activeTab === 'admin' && isAdmin && (
              <AdminDashboard 
                isSetup={userProfile?.isSetup} 
                onUserCreated={() => {
                  if (userProfile?.isSetup) {
                    handleLogout();
                  }
                }} 
                darkMode={darkMode}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className={`fixed bottom-6 left-1/2 -translate-x-1/2 backdrop-blur-2xl border rounded-2xl p-2 flex items-center gap-2 shadow-2xl z-50 transition-all duration-300 ${darkMode ? 'bg-[#111]/90 border-white/10' : 'bg-white/90 border-zinc-200 shadow-zinc-200/50'}`}>
        <NavButton 
          active={activeTab === 'files'} 
          onClick={() => setActiveTab('files')}
          icon={<FolderOpen className="w-5 h-5" />}
          label="Files"
          darkMode={darkMode}
        />
        <NavButton 
          active={activeTab === 'media'} 
          onClick={() => setActiveTab('media')}
          icon={<PlayCircle className="w-5 h-5" />}
          label="Media"
          darkMode={darkMode}
        />
        <NavButton 
          active={activeTab === 'playlists'} 
          onClick={() => setActiveTab('playlists')}
          icon={<ListMusic className="w-5 h-5" />}
          label="Playlists"
          darkMode={darkMode}
        />
        {isAdmin && (
          <NavButton 
            active={activeTab === 'admin'} 
            onClick={() => setActiveTab('admin')}
            icon={<UsersIcon className="w-5 h-5" />}
            label="Admin"
            darkMode={darkMode}
          />
        )}
        <NavButton 
          active={activeTab === 'settings'} 
          onClick={() => setActiveTab('settings')}
          icon={<SettingsIcon className="w-5 h-5" />}
          label="Settings"
          darkMode={darkMode}
        />
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, darkMode }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, darkMode: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all relative
        ${active ? 'text-emerald-500' : darkMode ? 'text-white/40 hover:text-white hover:bg-white/5' : 'text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100'}
      `}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
    </button>
  );
}



