import React, { useState, useEffect } from 'react';
import { 
  ListMusic, 
  Plus, 
  Play, 
  Trash2, 
  Music, 
  ChevronRight, 
  MoreVertical,
  X,
  Loader2
} from 'lucide-react';
import { api, Playlist } from '../services/api';

interface PlaylistsProps {
  onPlayFile: (path: string) => void;
  darkMode: boolean;
}

export default function Playlists({ onPlayFile, darkMode }: PlaylistsProps) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);

  const fetchPlaylists = async () => {
    try {
      const data = await api.playlists.list();
      setPlaylists(data);
    } catch (err) {
      console.error('Failed to fetch playlists', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlaylists();
  }, []);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;

    try {
      await api.playlists.create({
        name: newPlaylistName,
        files: []
      });
      setNewPlaylistName('');
      setIsCreating(false);
      fetchPlaylists();
    } catch (error) {
      console.error('Failed to create playlist', error);
    }
  };

  const handleDeletePlaylist = async (id: string) => {
    if (!confirm('¿Eliminar esta lista de reproducción?')) return;
    try {
      await api.playlists.delete(id);
      if (selectedPlaylist?.id === id) setSelectedPlaylist(null);
      fetchPlaylists();
    } catch (error) {
      console.error('Failed to delete playlist', error);
    }
  };

  const handleRemoveFile = async (playlist: Playlist, fileIndex: number) => {
    const newFiles = [...playlist.files];
    newFiles.splice(fileIndex, 1);
    try {
      await api.playlists.update(playlist.id, {
        files: newFiles
      });
      const updatedPlaylist = { ...playlist, files: newFiles };
      setPlaylists(prev => prev.map(p => p.id === playlist.id ? updatedPlaylist : p));
      if (selectedPlaylist?.id === playlist.id) {
        setSelectedPlaylist(updatedPlaylist);
      }
    } catch (error) {
      console.error('Failed to remove file from playlist', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (selectedPlaylist) {
    return (
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => setSelectedPlaylist(null)}
            className={`flex items-center gap-1 text-sm font-medium transition-colors ${darkMode ? 'text-zinc-500 hover:text-zinc-100' : 'text-zinc-400 hover:text-zinc-900'}`}
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            Volver
          </button>
          <button 
            onClick={() => handleDeletePlaylist(selectedPlaylist.id)}
            className="p-2 text-zinc-600 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-zinc-800/50' : 'bg-white border-zinc-200 shadow-sm'}`}>
          <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-500/20">
            <ListMusic className="w-8 h-8" />
          </div>
          <div>
            <h2 className={`text-xl font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{selectedPlaylist.name}</h2>
            <p className={`text-xs uppercase tracking-widest font-medium transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
              {selectedPlaylist.files.length} Archivos
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {selectedPlaylist.files.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4 text-zinc-500">
              <Music className="w-12 h-12 opacity-20" />
              <p className="text-sm">Esta lista está vacía</p>
              <p className="text-[10px] uppercase tracking-wider">Añade archivos desde el explorador</p>
            </div>
          ) : (
            <div className="grid gap-1">
              {selectedPlaylist.files.map((file, index) => (
                <div 
                  key={index}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-colors cursor-pointer group ${darkMode ? 'hover:bg-zinc-900/50' : 'hover:bg-zinc-100'}`}
                  onClick={() => onPlayFile(file)}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${darkMode ? 'bg-zinc-900 border-zinc-800 group-hover:bg-emerald-500 group-hover:text-zinc-950' : 'bg-zinc-50 border-zinc-200 group-hover:bg-emerald-500 group-hover:text-zinc-950'}`}>
                    <Play className="w-4 h-4 fill-current" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-sm font-medium truncate transition-colors duration-300 ${darkMode ? 'text-zinc-200' : 'text-zinc-900'}`}>{file.split('/').pop()}</h3>
                    <p className={`text-[10px] truncate transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>{file}</p>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(selectedPlaylist, index);
                    }}
                    className="p-2 text-zinc-600 hover:text-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex items-center justify-between">
        <h2 className={`text-xl font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>Mis Listas</h2>
        <button 
          onClick={() => setIsCreating(true)}
          className="p-2 bg-emerald-500 text-zinc-950 rounded-lg hover:bg-emerald-600 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreatePlaylist} className={`p-4 rounded-2xl border flex flex-col gap-3 transition-colors duration-300 ${darkMode ? 'bg-zinc-900/50 border-emerald-500/30' : 'bg-white border-emerald-500/30 shadow-sm'}`}>
          <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-500">Nueva Lista</h3>
          <input 
            type="text"
            autoFocus
            placeholder="Nombre de la lista..."
            className={`border rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors ${darkMode ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-zinc-50 border-zinc-200 text-zinc-900'}`}
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
          />
          <div className="flex gap-2">
            <button 
              type="button"
              onClick={() => setIsCreating(false)}
              className="flex-1 py-2 text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="flex-1 py-2 bg-emerald-500 text-zinc-950 text-xs font-bold rounded-xl hover:bg-emerald-600 transition-colors"
            >
              Crear
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto">
        {playlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-zinc-500">
            <ListMusic className="w-12 h-12 opacity-20" />
            <p className="text-sm">No tienes listas de reproducción</p>
            <button 
              onClick={() => setIsCreating(true)}
              className="text-xs text-emerald-500 font-bold uppercase tracking-widest hover:underline"
            >
              Crear la primera
            </button>
          </div>
        ) : (
          <div className="grid gap-2">
            {playlists.map((playlist) => (
              <div 
                key={playlist.id}
                onClick={() => setSelectedPlaylist(playlist)}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-colors cursor-pointer group ${darkMode ? 'bg-zinc-900/30 border-zinc-800/50 hover:bg-zinc-900/50' : 'bg-white border-zinc-200 hover:bg-zinc-50 shadow-sm'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-colors ${darkMode ? 'bg-zinc-950 border-zinc-800 group-hover:border-emerald-500/50' : 'bg-zinc-50 border-zinc-200 group-hover:border-emerald-500/50'}`}>
                    <ListMusic className={`w-6 h-6 transition-colors ${darkMode ? 'text-zinc-500 group-hover:text-emerald-500' : 'text-zinc-400 group-hover:text-emerald-500'}`} />
                  </div>
                  <div>
                    <h3 className={`text-sm font-bold transition-colors duration-300 ${darkMode ? 'text-zinc-200' : 'text-zinc-900'}`}>{playlist.name}</h3>
                    <p className={`text-[10px] uppercase tracking-widest font-medium transition-colors duration-300 ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
                      {playlist.files.length} Archivos
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 transition-colors ${darkMode ? 'text-zinc-700 group-hover:text-zinc-300' : 'text-zinc-300 group-hover:text-zinc-600'}`} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
