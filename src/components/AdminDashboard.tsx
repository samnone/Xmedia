import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  Shield, 
  ShieldAlert, 
  CheckCircle2, 
  XCircle,
  Search,
  Loader2,
  Key,
  X
} from 'lucide-react';
import { api, UserProfile } from '../services/api';

export default function AdminDashboard({ isSetup, onUserCreated }: { isSetup?: boolean, onUserCreated?: () => void }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(isSetup || false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>(isSetup ? 'admin' : 'user');
  const [newPermissions, setNewPermissions] = useState({
    images: true,
    videos: true,
    audio: true,
    all: false
  });
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<UserProfile | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserProfile | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  const fetchUsers = async () => {
    try {
      const data = await api.admin.listUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newUsername.trim() || !newPassword.trim()) return;

    try {
      if (users.some(u => u.username.toLowerCase() === newUsername.toLowerCase())) {
        setError('El nombre de usuario ya existe');
        return;
      }

      await api.admin.createUser({
        username: newUsername.toLowerCase().trim(),
        password: newPassword,
        role: newRole,
        permissions: newPermissions
      });

      setNewUsername('');
      setNewPassword('');
      setIsAdding(false);
      if (onUserCreated) onUserCreated();
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStatus = async (user: UserProfile) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    setActionLoading(user.uid);
    try {
      await api.admin.updateUser(user.uid, {
        status: newStatus
      });
      fetchUsers();
    } catch (err) {
      console.error('Failed to update user status', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUser || !resetPasswordValue.trim()) return;
    setActionLoading(resetPasswordUser.uid);
    try {
      await api.admin.updateUser(resetPasswordUser.uid, {
        password: resetPasswordValue.trim()
      });
      setResetPasswordUser(null);
      setResetPasswordValue('');
      fetchUsers();
    } catch (err) {
      console.error('Failed to reset password', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    setActionLoading(uid);
    try {
      await api.admin.deleteUser(uid);
      setDeleteConfirm(null);
      fetchUsers();
    } catch (err) {
      console.error('Failed to delete user', err);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-500" />
            {isSetup ? 'Configuración Inicial' : 'Gestión de Usuarios'}
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            {isSetup 
              ? 'Bienvenido a Xmedia PRO. Crea tu primera cuenta de administrador para comenzar.' 
              : 'Crea y administra cuentas locales para tus invitados.'}
          </p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className={`p-2 rounded-lg transition-colors ${isAdding ? 'bg-zinc-800 text-zinc-100' : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-600'}`}
        >
          {isAdding ? <XCircle className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
        </button>
      </div>

      {isAdding && (
        <motion.form 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleCreateUser} 
          className="bg-zinc-900/50 p-6 rounded-2xl border border-emerald-500/30 flex flex-col gap-4 shadow-2xl"
        >
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <UserPlus className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-widest">Nuevo Usuario Local</h3>
          </div>
          
          <div className="grid gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Nombre de Usuario</label>
              <input 
                type="text"
                autoFocus
                placeholder="ej: invitado_vip"
                className="bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Contraseña</label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  type="password"
                  placeholder="••••••••"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Rol</label>
              <select 
                className="bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors text-white"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'admin' | 'user')}
              >
                <option value="user">Usuario Estándar</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Permisos de Archivos</label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-2 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-emerald-500/30 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={newPermissions.images} 
                    onChange={(e) => setNewPermissions({...newPermissions, images: e.target.checked})}
                    className="accent-emerald-500"
                  />
                  <span className="text-xs text-zinc-300">Imágenes</span>
                </label>
                <label className="flex items-center gap-2 p-2 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-emerald-500/30 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={newPermissions.videos} 
                    onChange={(e) => setNewPermissions({...newPermissions, videos: e.target.checked})}
                    className="accent-emerald-500"
                  />
                  <span className="text-xs text-zinc-300">Videos</span>
                </label>
                <label className="flex items-center gap-2 p-2 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-emerald-500/30 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={newPermissions.audio} 
                    onChange={(e) => setNewPermissions({...newPermissions, audio: e.target.checked})}
                    className="accent-emerald-500"
                  />
                  <span className="text-xs text-zinc-300">Audio</span>
                </label>
                <label className="flex items-center gap-2 p-2 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer hover:border-emerald-500/30 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={newPermissions.all} 
                    onChange={(e) => setNewPermissions({...newPermissions, all: e.target.checked})}
                    className="accent-emerald-500"
                  />
                  <span className="text-xs text-zinc-300">Todo (NAS Total)</span>
                </label>
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

          <div className="flex gap-2 mt-2">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="flex-1 py-3 text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="flex-1 py-3 bg-emerald-500 text-zinc-950 text-xs font-bold rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20"
            >
              Crear Usuario
            </button>
          </div>
        </motion.form>
      )}

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            <span className="text-zinc-500 text-sm">Cargando usuarios...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-zinc-500 border-2 border-dashed border-zinc-900 rounded-3xl">
            <Users className="w-12 h-12 opacity-10" />
            <p className="text-sm">No hay usuarios registrados</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {users.map((u) => (
              <div 
                key={u.uid}
                className={`p-4 rounded-2xl border transition-all ${u.status === 'active' ? 'bg-zinc-900/30 border-zinc-800/50' : 'bg-zinc-950 border-red-500/10 opacity-60'}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${u.role === 'admin' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}>
                      {u.role === 'admin' ? <Shield className="w-6 h-6" /> : <Users className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-zinc-100">{u.username}</h3>
                        {u.status === 'active' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <XCircle className="w-3 h-3 text-red-500" />
                        )}
                      </div>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-medium">
                        {u.role === 'admin' ? 'Administrador' : 'Usuario'} • {u.status === 'active' ? 'Activo' : 'Desactivado'}
                      </p>
                    </div>
                  </div>

                  {u.role !== 'admin' && (
                    <div className="flex items-center gap-2">
                      <button 
                        disabled={actionLoading === u.uid}
                        onClick={() => setResetPasswordUser(u)}
                        className="p-2 text-zinc-500 hover:text-emerald-500 bg-zinc-950 border border-zinc-800 rounded-lg transition-colors"
                        title="Restablecer Contraseña"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button 
                        disabled={actionLoading === u.uid}
                        onClick={() => toggleStatus(u)}
                        className={`p-2 rounded-lg transition-colors ${u.status === 'active' ? 'text-zinc-500 hover:text-red-500 bg-zinc-950 border border-zinc-800' : 'text-emerald-500 hover:bg-emerald-500/10 bg-emerald-500/5 border border-emerald-500/20'}`}
                      >
                        {actionLoading === u.uid ? <Loader2 className="w-4 h-4 animate-spin" /> : (u.status === 'active' ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />)}
                      </button>
                      <button 
                        disabled={actionLoading === u.uid}
                        onClick={() => setDeleteConfirm(u)}
                        className="p-2 text-zinc-600 hover:text-red-500 bg-zinc-950 border border-zinc-800 rounded-lg transition-colors"
                      >
                        {actionLoading === u.uid ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reset Password Modal */}
      {resetPasswordUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Restablecer Contraseña</h3>
              <button onClick={() => setResetPasswordUser(null)} className="text-zinc-500 hover:text-zinc-100">
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex flex-col gap-4">
              <p className="text-xs text-zinc-500">Nueva contraseña para <span className="text-zinc-100 font-bold">{resetPasswordUser.username}</span>:</p>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  type="password"
                  placeholder="••••••••"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500/50"
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setResetPasswordUser(null)}
                  className="flex-1 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleResetPassword}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold py-2 rounded-xl text-sm transition-colors"
                >
                  Actualizar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-zinc-100 mb-2">¿Eliminar usuario?</h3>
              <p className="text-sm text-zinc-500 mb-6">Esta acción no se puede deshacer. Se eliminará a "{deleteConfirm.username}".</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-2.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => handleDeleteUser(deleteConfirm.uid)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
