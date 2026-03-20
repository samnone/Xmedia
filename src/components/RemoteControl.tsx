import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Monitor, 
  Smartphone,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle
} from 'lucide-react';
import socket from '../lib/socket';

interface RemoteState {
  playing: boolean;
  currentTime: number;
  duration: number;
  currentFile: string | null;
  volume: number;
}

export default function RemoteControl() {
  const [state, setState] = useState<RemoteState>({
    playing: false,
    currentTime: 0,
    duration: 0,
    currentFile: null,
    volume: 100,
  });

  useEffect(() => {
    socket.on('remote-state', (newState) => {
      setState(newState);
    });

    return () => {
      socket.off('remote-state');
    };
  }, []);

  const sendCommand = (type: string, data: any = {}) => {
    socket.emit('remote-command', { type, ...data });
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full gap-6">
      {/* Target Device Info */}
      <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-500/20">
            <Monitor className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-200">Xmedia Server PC</h4>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-medium">Dispositivo Activo</p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono text-emerald-500">192.168.1.45</span>
          <span className="text-[10px] text-zinc-500">Puerto 3000</span>
        </div>
      </div>

      {/* Now Playing Info */}
      <div className="flex flex-col items-center text-center gap-2">
        <div className="w-48 h-48 bg-zinc-900 rounded-3xl border border-zinc-800 flex items-center justify-center shadow-2xl relative overflow-hidden group">
          {state.currentFile ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4">
                <Play className={`w-8 h-8 ${state.playing ? 'text-emerald-500 animate-pulse' : 'text-zinc-500'}`} />
              </div>
              <p className="text-xs font-medium text-zinc-400 truncate w-full">{state.currentFile.split('/').pop()}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 text-zinc-600">
              <Smartphone className="w-12 h-12 opacity-20" />
              <p className="text-[10px] uppercase font-bold tracking-widest">Sin Contenido</p>
            </div>
          )}
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex flex-col gap-6">
        {/* Progress */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-[10px] font-mono text-zinc-500">
            <span>{formatTime(state.currentTime)}</span>
            <span>{formatTime(state.duration)}</span>
          </div>
          <input 
            type="range"
            min={0}
            max={state.duration || 0}
            value={state.currentTime}
            onChange={(e) => sendCommand('seek', { time: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>

        {/* Main Buttons */}
        <div className="flex items-center justify-around">
          <button 
            onClick={() => sendCommand('seek', { time: Math.max(0, state.currentTime - 10) })}
            className="p-4 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <SkipBack className="w-8 h-8 fill-current" />
          </button>
          <button 
            onClick={() => sendCommand(state.playing ? 'pause' : 'play')}
            className="w-20 h-20 bg-emerald-500 text-zinc-950 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-transform"
          >
            {state.playing ? <Pause className="w-10 h-10 fill-current" /> : <Play className="w-10 h-10 fill-current ml-1" />}
          </button>
          <button 
            onClick={() => sendCommand('seek', { time: Math.min(state.duration, state.currentTime + 10) })}
            className="p-4 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <SkipForward className="w-8 h-8 fill-current" />
          </button>
        </div>

        {/* Volume & Stop */}
        <div className="flex items-center gap-6 p-4 bg-zinc-900/30 rounded-2xl border border-zinc-800/30">
          <button 
            onClick={() => sendCommand('volume', { volume: state.volume === 0 ? 100 : 0 })}
            className="text-zinc-500 hover:text-zinc-100 transition-colors"
          >
            {state.volume === 0 ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
          <input 
            type="range"
            min={0}
            max={100}
            value={state.volume}
            onChange={(e) => sendCommand('volume', { volume: parseInt(e.target.value) })}
            className="flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-400"
          />
          <button 
            onClick={() => sendCommand('pause')}
            className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-colors"
          >
            <Square className="w-5 h-5 fill-current" />
          </button>
        </div>

        {/* D-Pad Simulation (For TV Navigation) */}
        <div className="flex flex-col items-center gap-2 mt-4">
          <button className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 hover:bg-zinc-800 transition-colors">
            <ChevronUp className="w-6 h-6" />
          </button>
          <div className="flex gap-2">
            <button className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 hover:bg-zinc-800 transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button className="p-4 bg-emerald-500/20 text-emerald-500 rounded-xl border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors">
              <Circle className="w-6 h-6 fill-current" />
            </button>
            <button className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 hover:bg-zinc-800 transition-colors">
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <button className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 hover:bg-zinc-800 transition-colors">
            <ChevronDown className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
