import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RefreshCw, Smartphone } from 'lucide-react';
import { Project } from '../types';
import { renderCanvasFrame, formatTime } from '../utils/audio';

interface VideoPreviewProps {
  project: Project;
  currentTime: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onReset: () => void;
  backgroundImageFile: File | null;
}

export default function VideoPreview({
  project,
  currentTime,
  isPlaying,
  onPlayPause,
  onReset,
  backgroundImageFile,
}: VideoPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);

  // Load custom background image file when uploaded or changed
  useEffect(() => {
    if (project.config.backgroundType === 'photo') {
      if (backgroundImageFile) {
        const url = URL.createObjectURL(backgroundImageFile);
        const img = new Image();
        img.src = url;
        img.onload = () => {
          setBgImage(img);
        };
        return () => {
          URL.revokeObjectURL(url);
        };
      } else if (project.config.backgroundUrl) {
        // Fallback or presets
        const img = new Image();
        img.src = project.config.backgroundUrl;
        img.onload = () => {
          setBgImage(img);
        };
      } else {
        setBgImage(null);
      }
    } else {
      setBgImage(null);
    }
  }, [backgroundImageFile, project.config.backgroundType, project.config.backgroundUrl]);

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // We can render at 360 x 640 for crisp local preview on standard screens
    canvas.width = 360;
    canvas.height = 640;

    const draw = () => {
      renderCanvasFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        currentTime,
        project,
        backgroundImage: bgImage,
      });
    };

    draw();

    if (isPlaying) {
      let frameId: number;
      const loop = () => {
        draw();
        frameId = requestAnimationFrame(loop);
      };
      frameId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(frameId);
    }
  }, [currentTime, project, bgImage, isPlaying]);

  return (
    <div className="flex flex-col items-center justify-center h-full space-y-4" id="video-preview-wrapper">
      {/* 9:16 Smartphone Preview Container */}
      <div className="relative aspect-[9/16] h-[480px] md:h-[520px] bg-black border border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.8)] overflow-hidden flex items-center justify-center">
        {/* Dynamic Canvas */}
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover"
          style={{ aspectRatio: '9/16' }}
        />

        {/* TikTok Overlay UI simulation (Subtle, authentic look) */}
        <div className="absolute inset-0 pointer-events-none p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-white/40 text-[9px] tracking-widest uppercase font-bold flex items-center gap-1 bg-black/40 px-2 py-1 border border-white/10">
              <Smartphone className="w-3 h-3 text-[#f27d26]" />
              Safe Area
            </span>
            <div className="flex gap-1.5">
              <span className="w-1.5 h-1.5 bg-white/60"></span>
              <span className="w-1.5 h-1.5 bg-white/20"></span>
              <span className="w-1.5 h-1.5 bg-white/20"></span>
            </div>
          </div>

          {/* Simulated TikTok sidebar interactions for genuine vibe */}
          <div className="flex items-end justify-between text-[10px] text-white/50 tracking-wider">
            <div className="max-w-[70%]">
              <p className="text-white font-bold truncate">@{project.identity.username || 'username'}</p>
              <p className="text-white/40 text-[9px] truncate uppercase">{project.metadata.title} - {project.metadata.artist}</p>
            </div>
            <div className="flex flex-col items-center space-y-3">
              <div className="w-8 h-8 bg-white/5 border border-white/10 flex items-center justify-center text-white/80 text-[10px]">
                ❤
              </div>
              <div className="w-8 h-8 bg-white/5 border border-white/10 flex items-center justify-center text-white/80 text-[10px]">
                💬
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={onReset}
          className="p-3.5 text-white/40 hover:text-[#f27d26] bg-white/5 border border-white/10 transition shadow-md"
          title="Reiniciar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        <button
          onClick={onPlayPause}
          className="bg-white hover:bg-[#f27d26] text-black p-3.5 transition shadow-lg flex items-center justify-center"
          title={isPlaying ? 'Pausar' : 'Play'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-black" />
          ) : (
            <Play className="w-4 h-4 fill-black ml-0.5" />
          )}
        </button>

        <div className="px-4 py-[13px] bg-white/5 border border-white/10 text-white/80 text-xs font-mono tracking-widest">
          {formatTime(currentTime)}
        </div>
      </div>
    </div>
  );
}
