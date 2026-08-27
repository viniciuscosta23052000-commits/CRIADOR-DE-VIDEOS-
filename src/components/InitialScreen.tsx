import React, { useState, useRef } from 'react';
import { Music, Link2, Upload, Play, Pause, Trash2, Sparkles, FolderOpen } from 'lucide-react';
import { formatTime } from '../utils/audio';

interface InitialScreenProps {
  onAudioSelected: (file: File | null, url: string, manualText?: string) => void;
  savedProjects: any[];
  onLoadProject: (project: any) => void;
  onDeleteProject: (id: string) => void;
}

export default function InitialScreen({
  onAudioSelected,
  savedProjects,
  onLoadProject,
  onDeleteProject,
}: InitialScreenProps) {
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [songLink, setSongLink] = useState<string>('');
  const [manualLyrics, setManualLyrics] = useState<string>('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processAudioFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processAudioFile(e.target.files[0]);
    }
  };

  const processAudioFile = (file: File) => {
    const validTypes = ['audio/mp3', 'audio/wav', 'audio/mpeg', 'audio/m4a', 'audio/x-m4a', 'audio/aac'];
    const url = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioUrl(url);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleRemoveAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setAudioFile(null);
    setAudioUrl('');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  const handleProceed = () => {
    if (audioFile || songLink) {
      onAudioSelected(audioFile, audioUrl || songLink, manualLyrics);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 md:py-20 flex flex-col items-center justify-center min-h-[85vh]">
      {/* Lyric Status AI Header */}
      <div className="text-center mb-12 animate-fade-in" id="branding-header">
        <h1 className="text-xs font-bold tracking-[0.4em] uppercase text-white mb-3">
          LYRIC STATUS AI
        </h1>
        <p className="text-[11px] text-white/40 tracking-widest italic">
          Transforme suas músicas em vídeos curtos de letras sincronizados.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
        {/* Left column: Add Music methods */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="bg-white/5 border border-white/10 rounded-none p-6 shadow-2xl backdrop-blur">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/70 mb-4 flex items-center gap-2">
              <Music className="w-4 h-4 text-white/50" />
              1. Escolha a Música
            </h2>

            {/* Drag & Drop Upload Zone */}
            {!audioFile ? (
              <div
                className={`border border-dashed rounded-none p-8 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-white bg-white/10'
                    : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="audio/*"
                  onChange={handleFileChange}
                />
                <div className="bg-white/5 w-12 h-12 rounded-none flex items-center justify-center mx-auto mb-3 border border-white/10">
                  <Upload className="w-5 h-5 text-white/50" />
                </div>
                <p className="text-white text-[11px] font-bold tracking-widest mb-1">🎵 OPÇÃO 1 — ENVIAR ÁUDIO</p>
                <p className="text-white/40 text-[10px] mb-3 uppercase tracking-wider">Arraste seu arquivo ou clique para buscar</p>
                <span className="inline-block bg-white/5 text-white/40 text-[9px] px-2.5 py-1 rounded-none uppercase tracking-widest border border-white/5">
                  MP3, WAV, M4A, AAC
                </span>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-none p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 truncate pr-4">
                    <div className="bg-white/5 w-10 h-10 rounded-none flex items-center justify-center flex-shrink-0 border border-white/10">
                      <Music className="w-5 h-5 text-white/50" />
                    </div>
                    <div className="truncate">
                      <p className="text-white text-xs font-medium truncate">{audioFile.name}</p>
                      <p className="text-white/40 text-[10px] font-mono">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleRemoveAudio}
                    className="p-2 text-white/40 hover:text-[#f27d26] transition"
                    title="Remover áudio"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress & Controls */}
                <div className="space-y-3">
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                  />
                  <div className="flex justify-center">
                    <button
                      onClick={handlePlayPause}
                      className="bg-white hover:bg-[#f27d26] text-black w-10 h-10 rounded-none flex items-center justify-center transition shadow-lg"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-black ml-0.5" />}
                    </button>
                  </div>
                </div>

                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={() => setIsPlaying(false)}
                />
              </div>
            )}

            {/* Separator */}
            <div className="relative my-6 text-center">
              <hr className="border-white/10" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#050505] px-3 text-white/30 text-[10px] tracking-[0.3em] font-light uppercase">
                OU
              </span>
            </div>

            {/* Option 2: Song Link */}
            <div>
              <p className="text-white text-[11px] font-bold tracking-widest mb-1.5 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-white/40" />
                🔗 OPÇÃO 2 — LINK DA MÚSICA
              </p>
              <input
                type="text"
                placeholder="Cole o link da música (Spotify, YouTube...)"
                value={songLink}
                onChange={(e) => setSongLink(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:border-white/30 transition tracking-wider"
              />
              <p className="text-white/30 text-[9px] mt-1.5 leading-relaxed uppercase tracking-wider">
                *O aplicativo respeita os direitos autorais. Se o link não permitir stream direto, utilizaremos apenas metadados para sincronizar.
              </p>
            </div>
          </div>

          {/* Action button */}
          <button
            onClick={handleProceed}
            disabled={!audioFile && !songLink}
            className={`w-full py-4 rounded-none text-[11px] font-bold tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 ${
              audioFile || songLink
                ? 'bg-white hover:bg-[#f27d26] text-black cursor-pointer shadow-lg'
                : 'bg-white/5 text-white/20 border border-white/10 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            GERAR LETRA COM IA
          </button>
        </div>

        {/* Right column: Optional manual lyrics / Guidelines or Saved projects */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="bg-white/5 border border-white/10 rounded-none p-6 shadow-2xl backdrop-blur flex-grow flex flex-col">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/70 mb-4 flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-white/50" />
              2. Letras Próprias (Opcional)
            </h2>
            <textarea
              placeholder="Cole a letra da música aqui caso queira agilizar ou se a música for autoral / independente... (Uma frase por linha recomendada)"
              value={manualLyrics}
              onChange={(e) => setManualLyrics(e.target.value)}
              className="w-full flex-grow bg-white/5 border border-white/10 rounded-none p-4 text-xs text-white placeholder-white/20 focus:outline-none focus:border-white/30 transition resize-none min-h-[140px] tracking-wider"
            />
            <p className="text-white/30 text-[9px] mt-2 leading-relaxed uppercase tracking-wider">
              *Se inserida, a IA apenas fatiará, alinhará em timestamps e sugerirá os destaques ideais para o TikTok.
            </p>
          </div>

          {/* Saved Projects History Archive */}
          {savedProjects.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-none p-5 shadow-2xl backdrop-blur max-h-[220px] overflow-y-auto">
              <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3">
                Histórico de Projetos ({savedProjects.length})
              </h3>
              <div className="space-y-2">
                {savedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-2.5 rounded-none bg-white/5 border border-white/10 hover:border-white/30 transition"
                  >
                    <div
                      className="flex-grow flex items-center gap-3 cursor-pointer truncate"
                      onClick={() => onLoadProject(project)}
                    >
                      <div className="bg-white/5 w-8 h-8 rounded-none flex items-center justify-center border border-white/10 flex-shrink-0">
                        <Music className="w-4 h-4 text-white/40" />
                      </div>
                      <div className="truncate">
                        <p className="text-white text-xs font-medium truncate">{project.name}</p>
                        <p className="text-white/40 text-[9px] uppercase tracking-wider truncate">
                          {project.metadata.artist} • {formatTime(project.metadata.duration)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteProject(project.id)}
                      className="p-1.5 text-white/30 hover:text-[#f27d26] rounded-none transition"
                      title="Excluir projeto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
