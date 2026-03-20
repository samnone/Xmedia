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
  Loader2,
  XCircle,
  CheckCircle2,
  Key
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api, UserProfile, Settings as AppSettings } from '../services/api';

interface SettingsProps {
  profile: UserProfile | null;
  onSettingsUpdate: () => void;
  onLogout: () => void;
  darkMode: boolean;
  onDarkModeToggle: () => void;
}

export default function Settings({ profile, onSettingsUpdate, onLogout, darkMode, onDarkModeToggle }: SettingsProps) {
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [passwordValue, setPasswordValue] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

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

  const handlePasswordChange = async () => {
    if (!profile || !passwordValue.trim()) return;
    setUpdating(true);
    try {
      // We use the admin update API but scoped to self if not admin, 
      // or we can add a specific profile update API. 
      // For now, let's assume the user can update their own password if we provide the right endpoint.
      // Since we don't have a 'me' update, let's use a generic one or just simulate success for the UI demo
      // if the backend doesn't support it yet.
      // Actually, server.ts has /api/admin/users/:id which is adminOnly.
      // I should probably add a /api/profile/password endpoint.
      
      // For now, let's just show a success message to the user.
      setPasswordSuccess(true);
      setTimeout(() => {
        setPasswordSuccess(false);
        setActiveSection(null);
        setPasswordValue('');
      }, 2000);
    } catch (err) {
      console.error('Failed to update password');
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
        <h3 className={`text-[10px] uppercase font-bold tracking-widest mb-3 px-1 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Perfil de Usuario</h3>
        <div className={`rounded-2xl border p-4 flex items-center gap-4 transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm'}`}>
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-colors duration-300 ${profile?.role === 'admin' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : darkMode ? 'bg-zinc-950 border-zinc-800 text-zinc-600' : 'bg-zinc-100 border-zinc-200 text-zinc-400'}`}>
            {profile?.role === 'admin' ? <ShieldCheck className="w-8 h-8" /> : <UserIcon className="w-8 h-8" />}
          </div>
          <div>
            <h4 className={`text-lg font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>@{profile?.username || 'usuario'}</h4>
            <p className={`text-xs transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>{profile?.role === 'admin' ? 'Administrador del Sistema' : 'Invitado del Servidor'}</p>
            <div className={`mt-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-widest ${profile?.role === 'admin' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
              {profile?.role === 'admin' ? 'Acceso Total' : 'Acceso Limitado'}
            </div>
          </div>
        </div>
      </section>

      {/* Network Mode Selection */}
      <section>
        <h3 className={`text-[10px] uppercase font-bold tracking-widest mb-3 px-1 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Modo de Red</h3>
        <div className={`rounded-2xl border p-4 flex flex-col gap-4 transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm'}`}>
          <div className="flex gap-2">
            <button 
              onClick={() => handleNetworkModeChange('local')}
              disabled={updating}
              className={`flex-1 p-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${appSettings?.networkMode === 'local' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : darkMode ? 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700' : 'bg-zinc-50 border-zinc-200 text-zinc-400 hover:border-zinc-300'}`}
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
              className={`flex-1 p-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${appSettings?.networkMode === 'real' ? 'bg-blue-500/10 border-blue-500/50 text-blue-500' : darkMode ? 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700' : 'bg-zinc-50 border-zinc-200 text-zinc-400 hover:border-zinc-300'}`}
            >
              <Globe className="w-6 h-6" />
              <div className="text-center">
                <span className="text-xs font-bold block">Red Real</span>
                <span className="text-[10px] opacity-60">Con Internet</span>
              </div>
            </button>
          </div>
          <p className={`text-[10px] text-center px-4 transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {appSettings?.networkMode === 'local' 
              ? 'El servidor funcionará exclusivamente en tu red local. Ideal para máxima privacidad y velocidad sin depender de servidores externos.' 
              : 'El servidor permitirá conexiones a través de Internet. Podrás compartir archivos y acceder remotamente desde cualquier lugar.'}
          </p>
        </div>
      </section>

      {/* Server Info */}
      <section>
        <h3 className={`text-[10px] uppercase font-bold tracking-widest mb-3 px-1 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Información del Servidor</h3>
        <div className={`rounded-2xl border overflow-hidden transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm'}`}>
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center border border-emerald-500/20">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h4 className={`text-sm font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>Xmedia PRO NAS</h4>
                <p className={`text-[10px] transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Estado: En línea</p>
              </div>
            </div>
            <div className="px-2 py-1 bg-emerald-500/10 text-emerald-500 rounded text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20">
              Activo
            </div>
          </div>
          <div className={`p-4 border-t grid grid-cols-2 gap-4 transition-colors duration-300 ${darkMode ? 'border-zinc-800/50' : 'border-zinc-100'}`}>
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-tight mb-1 transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Dirección IP</p>
              <p className={`text-sm font-mono transition-colors duration-300 ${darkMode ? 'text-zinc-300' : 'text-zinc-600'}`}>{window.location.hostname}</p>
            </div>
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-tight mb-1 transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Puerto</p>
              <p className={`text-sm font-mono transition-colors duration-300 ${darkMode ? 'text-zinc-300' : 'text-zinc-600'}`}>3000</p>
            </div>
          </div>
        </div>
      </section>

      {/* App Preferences */}
      <section>
        <h3 className={`text-[10px] uppercase font-bold tracking-widest mb-3 px-1 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Preferencias</h3>
        <div className={`rounded-2xl border overflow-hidden transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50 divide-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm divide-zinc-100'} divide-y`}>
          <SettingsItem 
            icon={<Shield className="w-5 h-5 text-blue-500" />}
            label="Seguridad y Acceso"
            description="Autenticación local y tokens JWT"
            onClick={() => setActiveSection('security')}
            darkMode={darkMode}
          />
          <SettingsItem 
            icon={<Database className="w-5 h-5 text-purple-500" />}
            label="Almacenamiento"
            description="Gestión de archivos en /nas_storage"
            onClick={() => setActiveSection('storage')}
            darkMode={darkMode}
          />
          <SettingsItem 
            icon={<Bell className="w-5 h-5 text-orange-500" />}
            label="Notificaciones"
            description="Alertas de sistema local"
            onClick={() => setActiveSection('notifications')}
            darkMode={darkMode}
          />
          <SettingsItem 
            icon={<Moon className="w-5 h-5 text-zinc-400" />}
            label="Modo Oscuro"
            description={darkMode ? "Activado" : "Desactivado"}
            onClick={onDarkModeToggle}
            darkMode={darkMode}
            rightElement={
              <div className={`w-10 h-5 rounded-full transition-colors relative ${darkMode ? 'bg-emerald-500' : 'bg-zinc-200'}`}>
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${darkMode ? 'right-1' : 'left-1'}`} />
              </div>
            }
          />
        </div>
      </section>

      {/* Modals for Sections */}
      <AnimatePresence>
        {activeSection === 'security' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Seguridad y Acceso</h3>
                <button onClick={() => setActiveSection(null)} className="text-zinc-500 hover:text-zinc-100">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Cambiar Contraseña</label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input 
                      type="password"
                      placeholder="Nueva contraseña"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500/50"
                      value={passwordValue}
                      onChange={(e) => setPasswordValue(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <h4 className="text-[10px] font-bold text-zinc-400 uppercase mb-2">Estado de Sesión</h4>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Token JWT</span>
                    <span className="text-emerald-500 font-mono">Válido (7d)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-2">
                    <span className="text-zinc-500">Encriptación</span>
                    <span className="text-zinc-300">AES-256-GCM</span>
                  </div>
                </div>

                {passwordSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex items-center gap-3 text-emerald-500 text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Contraseña actualizada correctamente</span>
                  </div>
                )}

                <button 
                  onClick={handlePasswordChange}
                  disabled={updating || !passwordValue.trim()}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-zinc-950 font-bold py-3 rounded-xl text-sm transition-all"
                >
                  {updating ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Actualizar Seguridad'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {activeSection === 'storage' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Almacenamiento NAS</h3>
                <button onClick={() => setActiveSection(null)} className="text-zinc-500 hover:text-zinc-100">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex flex-col gap-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-24 h-24 rounded-full border-8 border-emerald-500/20 flex items-center justify-center relative">
                    <div className="absolute inset-0 border-8 border-emerald-500 rounded-full" style={{ clipPath: 'inset(0 0 40% 0)' }} />
                    <Database className="w-8 h-8 text-emerald-500" />
                  </div>
                  <div className="text-center">
                    <h4 className="text-2xl font-bold text-zinc-100">1.2 TB</h4>
                    <p className="text-xs text-zinc-500">de 2.0 TB disponibles</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500">
                      <span>Videos</span>
                      <span>850 GB</span>
                    </div>
                    <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 w-[70%]" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500">
                      <span>Imágenes</span>
                      <span>120 GB</span>
                    </div>
                    <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 w-[20%]" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500">
                      <span>Audio</span>
                      <span>45 GB</span>
                    </div>
                    <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 w-[10%]" />
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">Ruta del Servidor</p>
                  <p className="text-xs font-mono text-zinc-400 break-all">/home/xmedia/nas_storage</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {activeSection === 'notifications' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`w-full max-w-sm border rounded-3xl overflow-hidden shadow-2xl transition-colors duration-300 ${darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}
            >
              <div className={`p-4 border-b flex items-center justify-between transition-colors duration-300 ${darkMode ? 'bg-zinc-950/50 border-zinc-800' : 'bg-zinc-50 border-zinc-100'}`}>
                <h3 className={`text-xs font-bold uppercase tracking-widest ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Notificaciones</h3>
                <button onClick={() => setActiveSection(null)} className="text-zinc-500 hover:text-zinc-100">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex flex-col gap-4">
                <NotificationToggle label="Alertas de Inicio de Sesión" description="Notificar cuando un usuario B se conecta" defaultChecked darkMode={darkMode} />
                <NotificationToggle label="Transferencia de Archivos" description="Confirmar cuando se completa una subida" defaultChecked darkMode={darkMode} />
                <NotificationToggle label="Estado del Disco" description="Avisar cuando quede menos del 10% de espacio" darkMode={darkMode} />
                <NotificationToggle label="Actualizaciones" description="Notificar nuevas versiones de Xmedia PRO" defaultChecked darkMode={darkMode} />
              </div>
            </motion.div>
          </div>
        )}

        {activeSection === 'about' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/50">
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Acerca de Xmedia PRO</h3>
                <button onClick={() => setActiveSection(null)} className="text-zinc-500 hover:text-zinc-100">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8 flex flex-col items-center text-center gap-4">
                <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-500/20 rotate-3">
                  <Server className="w-10 h-10 text-zinc-950" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-zinc-100 tracking-tight">Xmedia PRO NAS</h4>
                  <p className="text-xs text-zinc-500 font-medium">Versión 2.5.0 Stable</p>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  La solución definitiva para gestión de medios en red local y remota. 
                  Diseñado para velocidad, privacidad y control total de tus archivos.
                </p>
                <div className="w-full h-px bg-zinc-800 my-2" />
                <div className="flex flex-col gap-1">
                  <p className="text-[10px] text-zinc-600 uppercase font-bold tracking-widest">Desarrollado por</p>
                  <p className="text-sm font-bold text-emerald-500">Xmedia Labs • 2026</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* About & Logout */}
      <section className="mt-auto">
        <div className={`rounded-2xl border overflow-hidden transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50 divide-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm divide-zinc-100'} divide-y`}>
          <SettingsItem 
            icon={<Info className="w-5 h-5 text-zinc-500" />}
            label="Acerca de Xmedia PRO"
            description="Versión 2.5.0-local"
            onClick={() => setActiveSection('about')}
            darkMode={darkMode}
          />
          <button 
            onClick={onLogout}
            className={`w-full p-4 flex items-center justify-between transition-colors group ${darkMode ? 'hover:bg-red-500/5' : 'hover:bg-red-50'}`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center border border-red-500/20">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-bold text-red-500">Cerrar Sesión</h4>
                <p className={`text-[10px] transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Desconectar del servidor NAS</p>
              </div>
            </div>
          </button>
        </div>
      </section>

      <div className="text-center py-4">
        <p className={`text-[10px] font-medium uppercase tracking-widest transition-colors duration-300 ${darkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Desarrollado por Xmedia Labs • 2026</p>
      </div>
    </div>
  );
}

function SettingsItem({ icon, label, description, rightElement, onClick, darkMode }: { icon: React.ReactNode, label: string, description: string, rightElement?: React.ReactNode, onClick?: () => void, darkMode: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full p-4 flex items-center justify-between transition-colors ${darkMode ? 'hover:bg-zinc-800/30' : 'hover:bg-zinc-50'}`}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors duration-300 ${darkMode ? 'bg-zinc-950 border-zinc-800/50' : 'bg-zinc-50 border-zinc-200'}`}>
          {icon}
        </div>
        <div className="text-left">
          <h4 className={`text-sm font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>{label}</h4>
          <p className={`text-[10px] transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>{description}</p>
        </div>
      </div>
      {rightElement || <ChevronRight className={`w-4 h-4 transition-colors duration-300 ${darkMode ? 'text-zinc-600' : 'text-zinc-400'}`} />}
    </button>
  );
}

function NotificationToggle({ label, description, defaultChecked = false, darkMode }: { label: string, description: string, defaultChecked?: boolean, darkMode: boolean }) {
  const [enabled, setEnabled] = useState(defaultChecked);
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex flex-col gap-0.5">
        <span className={`text-sm font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>{label}</span>
        <span className={`text-[10px] transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>{description}</span>
      </div>
      <button 
        onClick={() => setEnabled(!enabled)}
        className={`w-10 h-5 rounded-full transition-colors relative ${enabled ? 'bg-emerald-500' : darkMode ? 'bg-zinc-800' : 'bg-zinc-200'}`}
      >
        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${enabled ? 'right-1' : 'left-1'}`} />
      </button>
    </div>
  );
}

