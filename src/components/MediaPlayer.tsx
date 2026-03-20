import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize,
  Tv,
  Cast
} from 'lucide-react';
import socket from '../lib/socket';

interface MediaPlayerProps {
  file: string | null;
}

export default function MediaPlayer({ file }: MediaPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      
      const updateTime = () => setCurrentTime(video.currentTime);
      const updateDuration = () => setDuration(video.duration);
      
      video.addEventListener('timeupdate', updateTime);
      video.addEventListener('loadedmetadata', updateDuration);
      
      return () => {
        video.removeEventListener('timeupdate', updateTime);
        video.removeEventListener('loadedmetadata', updateDuration);
      };
    }
  }, [file]);

  // Sync with Remote Control
  useEffect(() => {
    const handleRemoteCommand = (command: any) => {
      if (!videoRef.current) return;
      
      switch (command.type) {
        case 'play':
          videoRef.current.play();
          setIsPlaying(true);
          break;
        case 'pause':
          videoRef.current.pause();
          setIsPlaying(false);
          break;
        case 'seek':
          videoRef.current.currentTime = command.time;
          break;
        case 'volume':
          videoRef.current.volume = command.volume / 100;
          setVolume(command.volume / 100);
          break;
      }
    };

    socket.on('remote-command', handleRemoteCommand);
    
    // Send state updates to server
    const interval = setInterval(() => {
      if (videoRef.current) {
        socket.emit('player-update', {
          playing: !videoRef.current.paused,
          currentTime: videoRef.current.currentTime,
          duration: videoRef.current.duration,
          currentFile: file,
          volume: videoRef.current.volume * 100,
        });
      }
    }, 1000);

    return () => {
      socket.off('remote-command', handleRemoteCommand);
      clearInterval(interval);
    };
  }, [file]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  if (!file) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 text-zinc-500 p-8 text-center">
        <div className="w-24 h-24 bg-zinc-900 rounded-full flex items-center justify-center border border-zinc-800 animate-pulse">
          <Play className="w-10 h-10 opacity-20" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-zinc-200 mb-2">Reproductor Listo</h2>
          <p className="text-sm max-w-xs">Selecciona un archivo multimedia desde el explorador para comenzar la reproducción.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Video Container */}
      <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 group">
        <video 
          ref={videoRef}
          src={`/api/stream?path=${encodeURIComponent(file)}`}
          className="w-full h-full object-contain"
          onClick={togglePlay}
          autoPlay
        />
        
        {/* Overlay Controls (Mobile Style) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-medium truncate max-w-[70%]">{file.split('/').pop()}</h3>
            <div className="flex gap-2">
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <Cast className="w-4 h-4" />
              </button>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <Tv className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {/* Progress Bar */}
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono w-10 text-right">{formatTime(currentTime)}</span>
              <input 
                type="range"
                min={0}
                max={duration || 0}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1 bg-zinc-600 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <span className="text-[10px] font-mono w-10">{formatTime(duration)}</span>
            </div>

            {/* Bottom Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => videoRef.current && (videoRef.current.currentTime -= 10)}>
                  <SkipBack className="w-5 h-5 fill-white" />
                </button>
                <button 
                  onClick={togglePlay}
                  className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                </button>
                <button onClick={() => videoRef.current && (videoRef.current.currentTime += 10)}>
                  <SkipForward className="w-5 h-5 fill-white" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 group/vol">
                  <button onClick={() => setIsMuted(!isMuted)}>
                    {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </button>
                  <input 
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="w-0 group-hover/vol:w-20 transition-all h-1 bg-zinc-600 rounded-lg appearance-none cursor-pointer accent-white"
                  />
                </div>
                <button onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Info & Details */}
      <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-zinc-100">{file.split('/').pop()}</h2>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-medium">Reproduciendo ahora</p>
          </div>
          <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold border border-emerald-500/20">
            1080P • H.264
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/50">
            <span className="text-[10px] text-zinc-500 uppercase block mb-1">Bitrate</span>
            <span className="text-sm font-mono text-zinc-200">12.4 Mbps</span>
          </div>
          <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/50">
            <span className="text-[10px] text-zinc-500 uppercase block mb-1">Audio</span>
            <span className="text-sm font-mono text-zinc-200">AAC 5.1</span>
          </div>
        </div>
      </div>

      {/* Casting Options */}
      <div className="mt-auto p-4 border-t border-zinc-800/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center border border-zinc-800">
            <Tv className="w-5 h-5 text-zinc-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-200">Transmitir a TV</h4>
            <p className="text-[10px] text-zinc-500">Samsung QLED 65"</p>
          </div>
        </div>
        <button className="px-4 py-2 bg-zinc-100 text-zinc-950 text-xs font-bold rounded-lg hover:bg-white transition-colors">
          Conectar
        </button>
      </div>
    </div>
  );
}
