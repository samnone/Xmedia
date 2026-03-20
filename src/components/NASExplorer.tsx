import React, { useState, useEffect, useRef } from 'react';
import { 
  Folder, 
  File, 
  FileVideo, 
  FileAudio, 
  FileImage, 
  MoreVertical, 
  Upload, 
  Plus, 
  ChevronRight, 
  Trash2, 
  Download,
  Search,
  ListPlus,
  X
} from 'lucide-react';
import { api, FileItem, Playlist } from '../services/api';

interface NASExplorerProps {
  onPlayFile: (path: string) => void;
  isAdmin?: boolean;
}

export default function NASExplorer({ onPlayFile, isAdmin }: NASExplorerProps) {
  const [path, setPath] = useState('');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showPlaylistMenu, setShowPlaylistMenu] = useState<{ file: string; x: number; y: number } | null>(null);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const data = await api.nas.list(path);
      setFiles(data);
    } catch (err) {
      console.error('Failed to fetch files', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const data = await api.playlists.list();
      setPlaylists(data);
    } catch (err) {
      console.error('Failed to fetch playlists', err);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [path]);

  useEffect(() => {
    fetchPlaylists();
  }, []);

  const handleFolderClick = (folderName: string) => {
    setPath(prev => prev ? `${prev}/${folderName}` : folderName);
  };

  const handleBack = () => {
    const parts = path.split('/');
    parts.pop();
    setPath(parts.join('/'));
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await api.nas.upload(path, file);
      fetchFiles();
    } catch (err) {
      console.error('Upload failed', err);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      await api.nas.mkdir(path, newFolderName.trim());
      setNewFolderName('');
      setShowNewFolderModal(false);
      fetchFiles();
    } catch (err) {
      console.error('Failed to create folder', err);
    }
  };

  const handleDelete = async (fileName: string) => {
    try {
      await api.nas.delete(path ? `${path}/${fileName}` : fileName);
      setDeleteConfirm(null);
      fetchFiles();
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const addToPlaylist = async (playlistId: string, filePath: string) => {
    try {
      const playlist = playlists.find(p => p.id === playlistId);
      if (!playlist) return;
      
      const updatedFiles = [...playlist.files];
      if (!updatedFiles.includes(filePath)) {
        updatedFiles.push(filePath);
        await api.playlists.update(playlistId, { files: updatedFiles });
      }
      setShowPlaylistMenu(null);
    } catch (error) {
      console.error('Failed to add to playlist', error);
    }
  };

  const getFileIcon = (item: FileItem) => {
    if (item.isDirectory) return <Folder className="text-emerald-500 fill-emerald-500/20" />;
    if (item.type.startsWith('video/')) return <FileVideo className="text-blue-500" />;
    if (item.type.startsWith('audio/')) return <FileAudio className="text-purple-500" />;
    if (item.type.startsWith('image/')) return <FileImage className="text-pink-500" />;
    return <File className="text-zinc-400" />;
  };

  const filteredFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="flex flex-col gap-4 h-full relative">
      {/* Breadcrumbs & Search */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button 
            onClick={() => setPath('')}
            className="text-xs font-medium text-zinc-500 hover:text-emerald-500 shrink-0"
          >
            ROOT
          </button>
          {path.split('/').filter(Boolean).map((part, i, arr) => (
            <div key={i} className="flex items-center gap-2 shrink-0">
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <button 
                onClick={() => setPath(arr.slice(0, i + 1).join('/'))}
                className="text-xs font-medium text-zinc-300 hover:text-emerald-500"
              >
                {part}
              </button>
            </div>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input 
            type="text"
            placeholder="Buscar archivos..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Actions */}
      {isAdmin && (
        <div className="flex gap-2">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Subir
          </button>
          <button 
            onClick={() => setShowNewFolderModal(true)}
            className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold py-2.5 rounded-xl border border-zinc-800 flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nueva Carpeta
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleUpload} 
          />
        </div>
      )}

      {/* File List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-zinc-500 text-sm">Cargando archivos...</span>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-zinc-500">
            <Folder className="w-12 h-12 opacity-20" />
            <span className="text-sm">No se encontraron archivos</span>
          </div>
        ) : (
          <div className="grid gap-1">
            {filteredFiles.map((file) => (
              <div 
                key={file.name}
                className="group flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-900/50 active:bg-zinc-900 transition-colors cursor-pointer"
                onClick={() => file.isDirectory ? handleFolderClick(file.name) : (file.type.startsWith('video/') || file.type.startsWith('audio/')) && onPlayFile(path ? `${path}/${file.name}` : file.name)}
              >
                <div className="shrink-0">
                  {getFileIcon(file)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium truncate text-zinc-200">{file.name}</h3>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-tight">
                    {file.isDirectory ? 'Carpeta' : `${(file.size / (1024 * 1024)).toFixed(2)} MB`} • {new Date(file.mtime).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {isAdmin && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(file.name);
                      }}
                      className="p-2 text-zinc-600 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  {!file.isDirectory && (file.type.startsWith('video/') || file.type.startsWith('audio/')) && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setShowPlaylistMenu({ 
                          file: path ? `${path}/${file.name}` : file.name,
                          x: rect.left,
                          y: rect.top
                        });
                      }}
                      className="p-2 text-zinc-600 hover:text-emerald-500 transition-colors"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  )}
                  <button className="p-2 text-zinc-600 hover:text-zinc-300 transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Nueva Carpeta</h3>
              <button onClick={() => setShowNewFolderModal(false)} className="text-zinc-500 hover:text-zinc-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex flex-col gap-4">
              <input 
                type="text"
                placeholder="Nombre de la carpeta"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 px-4 text-sm focus:outline-none focus:border-emerald-500/50"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowNewFolderModal(false)}
                  className="flex-1 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleCreateFolder}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold py-2 rounded-xl text-sm transition-colors"
                >
                  Crear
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
              <h3 className="text-lg font-bold text-zinc-100 mb-2">¿Eliminar archivo?</h3>
              <p className="text-sm text-zinc-500 mb-6">Esta acción no se puede deshacer. Se eliminará "{deleteConfirm}".</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-2.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => handleDelete(deleteConfirm)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Playlist Selection Menu */}
      {showPlaylistMenu && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Añadir a lista</h3>
              <button onClick={() => setShowPlaylistMenu(null)} className="text-zinc-500 hover:text-zinc-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto p-2">
              {playlists.length === 0 ? (
                <p className="text-center py-4 text-xs text-zinc-600">No tienes listas creadas</p>
              ) : (
                playlists.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => addToPlaylist(p.id, showPlaylistMenu.file)}
                    className="w-full text-left p-3 rounded-xl hover:bg-zinc-800 text-sm font-medium transition-colors"
                  >
                    {p.name}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

