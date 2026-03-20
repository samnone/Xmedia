import React, { useState, useEffect } from 'react';
import { 
  Server, 
  Shield, 
  Database, 
  Bell, 
  Moon, 
  ChevronRight, 
  LogOut, 
  Info,
  RefreshCw,
  User as UserIcon,
  ShieldCheck,
  Wifi,
  Globe,
  Loader2
} from 'lucide-react';
import { api, UserProfile, Settings as AppSettings } from '../services/api';

interface SettingsProps {
  profile: UserProfile | null;
  onSettingsUpdate: () => void;
  onLogout: () => void;
}

export default function Settings({ profile, onSettingsUpdate, onLogout }: SettingsProps) {
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const settings = await api.settings.get();
      setAppSettings(settings);
    } catch (err) {
      console.error('Failed to fetch settings');
    } finally {
      setLoading(false);
    }
  };

  const handleNetworkModeChange = async (mode: 'local' | 'real') => {
    setUpdating(true);
    try {
      await api.settings.update({ networkMode: mode });
      await fetchSettings();
      onSettingsUpdate();
    } catch (err) {
      console.error('Failed to update network mode');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* User Profile */}
      <section>
        <h3 className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-3 px-1">Perfil de Usuario</h3>
        <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 p-4 flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${profile?.role === 'admin' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}`}>
            {profile?.role === 'admin' ? <ShieldCheck className="w-8 h-8" /> : <UserIcon className="w-8 h-8" />}
          </div>
          <div>
            <h4 className="text-lg font-bold text-zinc-100">@{profile?.username || 'usuario'}</h4>
            <p className="text-xs text-zinc-500">{profile?.role === 'admin' ? 'Administrador del Sistema' : 'Invitado del Servidor'}</p>
            <div className={`mt-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-widest ${profile?.role === 'admin' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
              {profile?.role === 'admin' ? 'Acceso Total' : 'Acceso Limitado'}
            </div>
          </div>
        </div>
      </section>

      {/* Network Mode Selection */}
      <section>
        <h3 className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-3 px-1">Modo de Red</h3>
        <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 p-4 flex flex-col gap-4">
          <div className="flex gap-2">
            <button 
              onClick={() => handleNetworkModeChange('local')}
              disabled={updating}
              className={`flex-1 p-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${appSettings?.networkMode === 'local' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
            >
              <Wifi className="w-6 h-6" />
              <div className="text-center">
                <span className="text-xs font-bold block">Red Local</span>
                <span className="text-[10px] opacity-60">Sin Internet</span>
              </div>
            </button>
            <button 
              onClick={() => handleNetworkModeChange('real')}
              disabled={updating}
              className={`flex-1 p-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${appSettings?.networkMode === 'real' ? 'bg-blue-500/10 border-blue-500/50 text-blue-500' : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
            >
              <Globe className="w-6 h-6" />
              <div className="text-center">
                <span className="text-xs font-bold block">Red Real</span>
                <span className="text-[10px] opacity-60">Con Internet</span>
              </div>
            </button>
          </div>
          <p className="text-[10px] text-zinc-500 text-center px-4">
            {appSettings?.networkMode === 'local' 
              ? 'El servidor funcionará exclusivamente en tu red local. Ideal para máxima privacidad y velocidad sin depender de servidores externos.' 
              : 'El servidor permitirá conexiones a través de Internet. Podrás compartir archivos y acceder remotamente desde cualquier lugar.'}
          </p>
        </div>
      </section>

      {/* Server Info */}
      <section>
        <h3 className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-3 px-1">Información del Servidor</h3>
        <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 overflow-hidden">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center border border-emerald-500/20">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-200">Xmedia PRO NAS</h4>
                <p className="text-[10px] text-zinc-500">Estado: En línea</p>
              </div>
            </div>
            <div className="px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20">
              Activo
            </div>
          </div>
          <div className="p-4 border-t border-zinc-800/50 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight mb-1">Dirección IP</p>
              <p className="text-sm font-mono text-zinc-300">{window.location.hostname}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight mb-1">Puerto</p>
              <p className="text-sm font-mono text-zinc-300">3000</p>
            </div>
          </div>
        </div>
      </section>

      {/* App Preferences */}
      <section>
        <h3 className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mb-3 px-1">Preferencias</h3>
        <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 overflow-hidden divide-y divide-zinc-800/50">
          <SettingsItem 
            icon={<Shield className="w-5 h-5 text-blue-500" />}
            label="Seguridad y Acceso"
            description="Autenticación local y tokens JWT"
          />
          <SettingsItem 
            icon={<Database className="w-5 h-5 text-purple-500" />}
            label="Almacenamiento"
            description="Gestión de archivos en /nas_storage"
          />
          <SettingsItem 
            icon={<Bell className="w-5 h-5 text-orange-500" />}
            label="Notificaciones"
            description="Alertas de sistema local"
          />
          <SettingsItem 
            icon={<Moon className="w-5 h-5 text-zinc-400" />}
            label="Modo Oscuro"
            description="Activado permanentemente"
            rightElement={<div className="w-10 h-5 bg-emerald-500 rounded-full relative"><div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" /></div>}
          />
        </div>
      </section>

      {/* About & Logout */}
      <section className="mt-auto">
        <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 overflow-hidden divide-y divide-zinc-800/50">
          <SettingsItem 
            icon={<Info className="w-5 h-5 text-zinc-500" />}
            label="Acerca de Xmedia PRO"
            description="Versión 2.5.0-local"
          />
          <button 
            onClick={onLogout}
            className="w-full p-4 flex items-center justify-between hover:bg-red-500/5 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center border border-red-500/20">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-bold text-red-500">Cerrar Sesión</h4>
                <p className="text-[10px] text-zinc-500">Desconectar del servidor NAS</p>
              </div>
            </div>
          </button>
        </div>
      </section>

      <div className="text-center py-4">
        <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-widest">Desarrollado por Xmedia Labs • 2026</p>
      </div>
    </div>
  );
}

function SettingsItem({ icon, label, description, rightElement }: { icon: React.ReactNode, label: string, description: string, rightElement?: React.ReactNode }) {
  return (
    <button className="w-full p-4 flex items-center justify-between hover:bg-zinc-800/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-zinc-950 rounded-xl flex items-center justify-center border border-zinc-800/50">
          {icon}
        </div>
        <div className="text-left">
          <h4 className="text-sm font-bold text-zinc-200">{label}</h4>
          <p className="text-[10px] text-zinc-500">{description}</p>
        </div>
      </div>
      {rightElement || <ChevronRight className="w-4 h-4 text-zinc-600" />}
    </button>
  );
}

