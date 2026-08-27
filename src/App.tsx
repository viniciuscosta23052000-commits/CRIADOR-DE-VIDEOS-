import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowLeft, Download, Scissors, Share2, Eye, EyeOff, Save, Smartphone, Volume2, AlertCircle } from 'lucide-react';
import InitialScreen from './components/InitialScreen';
import VideoPreview from './components/VideoPreview';
import ConfigPanel from './components/ConfigPanel';
import Timeline from './components/Timeline';
import ExportModal from './components/ExportModal';
import { Project, LyricLine, CaptionOption, BestSegment } from './types';
import { exportVideoFile, formatTime } from './utils/audio';

const STORAGE_KEY = 'lyric-status-ai-projects';

const DEFAULT_PROJECT = (): Omit<Project, 'id' | 'name' | 'metadata'> => ({
  lyrics: [],
  config: {
    fontFamily: 'Playfair Display, Georgia, serif',
    fontCategory: 'serif',
    fontSize: 28,
    fontWeight: '400',
    fontStyle: 'normal',
    fontTracking: 'tracking-normal',
    lineHeight: 1.5,
    alignment: 'center',
    positionY: 45,
    color: '#ffffff',
    highlightColor: '#fef08a', // soft yellow
    opacity: 1,
    allCaps: false,
    animationPreset: 'fade',
    highlightWordsEnabled: true,
    highlightStyle: 'italic',
    decorativeElement: 'star-filled',
    backgroundType: 'black',
    backgroundBlur: 2,
    backgroundDim: 50,
    backgroundGrain: true,
    backgroundSaturation: 100,
    safeArea: true,
  },
  identity: {
    show: true,
    username: '@status.lyric',
    profileName: 'Lyric Status AI',
    position: 'bottom',
    size: 16,
    opacity: 0.5,
    fontFamily: 'Inter, system-ui, sans-serif',
  },
  selectedStart: 0,
  selectedEnd: 15,
  lastSaved: Date.now(),
});

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'initial' | 'editor'>('initial');
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedBlob, setExportedBlob] = useState<Blob | null>(null);
  const [captionOptions, setCaptionOptions] = useState<CaptionOption[]>([]);
  const [bestSegments, setBestSegments] = useState<BestSegment[]>([]);
  const [showSegmentModal, setShowSegmentModal] = useState(false);
  const [isLoadingSegments, setIsLoadingSegments] = useState(false);
  const [backgroundImageFile, setBackgroundImageFile] = useState<File | null>(null);
  const [savedProjects, setSavedProjects] = useState<Project[]>([]);
  const [isGeneratingLyrics, setIsGeneratingLyrics] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load projects from history on mount
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setSavedProjects(JSON.parse(raw));
      } catch (e) {
        console.error('Error loading projects from history:', e);
      }
    }
  }, []);

  // Sync current playback position
  useEffect(() => {
    if (!audioRef.current) return;
    let frameId: number;
    const update = () => {
      if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime);
        // Loop audio if playing within selected segment range in editor
        if (activeProject) {
          if (audioRef.current.currentTime >= activeProject.selectedEnd) {
            audioRef.current.currentTime = activeProject.selectedStart;
            setCurrentTime(activeProject.selectedStart);
          }
        }
      }
      frameId = requestAnimationFrame(update);
    };

    if (isPlaying) {
      frameId = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, activeProject]);

  const saveProjectsToLocalStorage = (list: Project[]) => {
    setSavedProjects(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const handleAudioSelected = async (file: File | null, inputUrl: string, manualText?: string) => {
    setIsGeneratingLyrics(true);
    let title = 'Música Desconhecida';
    let artist = 'Artista Desconhecido';
    let duration = 30;

    if (file) {
      title = file.name.replace(/\.[^/.]+$/, '');
      duration = 30; // Will update on metadata load
    } else if (inputUrl) {
      title = 'Link Importado';
    }

    try {
      // Call backend to identify song & sync lyrics
      const response = await fetch('/api/identify-song', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file ? file.name : '',
          duration,
          query: inputUrl,
          manualLyrics: manualText || undefined,
        }),
      });

      const data = await response.json();
      
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        name: `${data.title} - ${data.artist}`,
        metadata: {
          title: data.title,
          artist: data.artist,
          album: data.album,
          duration: data.duration || 45,
        },
        lyrics: data.lyrics || [],
        ...DEFAULT_PROJECT(),
        selectedEnd: Math.min(data.duration || 45, 15),
      };

      // Set audio
      if (file) {
        const url = URL.createObjectURL(file);
        setAudioUrl(url);
      } else {
        // Simulated procedural audio if only using metadata
        setAudioUrl('');
      }

      setActiveProject(newProj);
      setCurrentTime(0);
      setIsPlaying(false);
      setCurrentScreen('editor');

      // Autosave to history list
      const updatedList = [newProj, ...savedProjects.filter((p) => p.id !== newProj.id)];
      saveProjectsToLocalStorage(updatedList);
    } catch (e) {
      console.error('Error fetching lyrics from AI:', e);
      alert('Houve um erro ao sincronizar com o servidor. Executando em modo offline.');
    } finally {
      setIsGeneratingLyrics(false);
    }
  };

  const handleUpdateLyrics = (newLyrics: LyricLine[]) => {
    if (!activeProject) return;
    const updated = { ...activeProject, lyrics: newLyrics, lastSaved: Date.now() };
    setActiveProject(updated);
    updateProjectInHistory(updated);
  };

  const handleUpdateConfig = (newConfig: Partial<Project['config']>) => {
    if (!activeProject) return;
    const updated = {
      ...activeProject,
      config: { ...activeProject.config, ...newConfig },
      lastSaved: Date.now(),
    };
    setActiveProject(updated);
    updateProjectInHistory(updated);
  };

  const handleUpdateIdentity = (newIdentity: Partial<Project['identity']>) => {
    if (!activeProject) return;
    const updated = {
      ...activeProject,
      identity: { ...activeProject.identity, ...newIdentity },
      lastSaved: Date.now(),
    };
    setActiveProject(updated);
    updateProjectInHistory(updated);
  };

  const handleApplyReferenceStyle = () => {
    if (!activeProject) return;
    const updated = {
      ...activeProject,
      config: {
        ...activeProject.config,
        fontFamily: 'Playfair Display, Georgia, serif',
        fontCategory: 'serif' as const,
        fontSize: 32,
        fontWeight: '400' as const,
        fontStyle: 'normal' as const,
        alignment: 'center' as const,
        color: '#ffffff',
        opacity: 1,
        animationPreset: 'fade' as const,
        decorativeElement: 'star-filled' as const,
        backgroundType: 'black' as const,
        backgroundGrain: true,
        safeArea: true,
      },
      lastSaved: Date.now(),
    };
    setActiveProject(updated);
    updateProjectInHistory(updated);
  };

  const updateProjectInHistory = (proj: Project) => {
    const list = savedProjects.map((p) => (p.id === proj.id ? proj : p));
    saveProjectsToLocalStorage(list);
  };

  const handleDeleteProject = (id: string) => {
    const list = savedProjects.filter((p) => p.id !== id);
    saveProjectsToLocalStorage(list);
  };

  const handleLoadProject = (proj: Project) => {
    setActiveProject(proj);
    setAudioUrl(''); // Require reupload of file for local audio security
    setCurrentScreen('editor');
    setCurrentTime(0);
    setIsPlaying(false);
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

  const handleReset = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = activeProject ? activeProject.selectedStart : 0;
      setCurrentTime(activeProject ? activeProject.selectedStart : 0);
    }
  };

  const handleSeek = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
    }
    setCurrentTime(seconds);
  };

  const handleLoadBestSegments = async () => {
    if (!activeProject) return;
    setIsLoadingSegments(true);
    setShowSegmentModal(true);

    try {
      const response = await fetch('/api/suggest-segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeProject.metadata.title,
          artist: activeProject.metadata.artist,
          lyrics: activeProject.lyrics,
          duration: activeProject.metadata.duration,
        }),
      });
      const data = await response.json();
      setBestSegments(data.segments || []);
    } catch (e) {
      console.error('Error fetching segments:', e);
    } finally {
      setIsLoadingSegments(false);
    }
  };

  const handleUseSegment = (start: number, end: number) => {
    if (!activeProject) return;
    const updated = { ...activeProject, selectedStart: start, selectedEnd: end };
    setActiveProject(updated);
    if (audioRef.current) {
      audioRef.current.currentTime = start;
    }
    setCurrentTime(start);
    setShowSegmentModal(false);
  };

  const handleExport = async () => {
    if (!activeProject) return;
    setIsExporting(true);
    setExportProgress(0);
    setExportedBlob(null);

    try {
      // 1. Fetch AI Suggested captions in the background
      const capPromise = fetch('/api/suggest-captions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeProject.metadata.title,
          artist: activeProject.metadata.artist,
          lyrics: activeProject.lyrics,
        }),
      })
        .then((res) => res.json())
        .then((data) => setCaptionOptions(data.captions || []));

      // 2. Start frame recorder canvas loop
      let audioBlob: Blob | null = null;
      if (audioUrl) {
        audioBlob = await fetch(audioUrl).then((r) => r.blob());
      }

      const videoBlob = await exportVideoFile({
        project: activeProject,
        audioBlob,
        backgroundImage: null, // Canvas handles image loading internally via file
        onProgress: (p) => setExportProgress(p),
      });

      setExportedBlob(videoBlob);
      await capPromise;
    } catch (e) {
      console.error('Error generating video export:', e);
      alert('Ocorreu um erro ao exportar o vídeo.');
      setIsExporting(false);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current && activeProject) {
      const duration = audioRef.current.duration;
      if (duration !== activeProject.metadata.duration) {
        setActiveProject({
          ...activeProject,
          metadata: { ...activeProject.metadata, duration },
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white selection:text-black">
      {/* Dynamic Background subtle grid */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.02] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />

      {/* Loading overlay for AI lyric extraction */}
      {isGeneratingLyrics && (
        <div className="fixed inset-0 bg-[#050505]/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4">
          <div className="relative mb-6">
            <div className="w-12 h-12 rounded-none border-t-2 border-[#f27d26] animate-spin"></div>
            <Sparkles className="w-5 h-5 text-[#f27d26] absolute inset-0 m-auto" />
          </div>
          <p className="text-white text-xs font-bold uppercase tracking-[0.2em] mb-1">IA Analisando Música</p>
          <p className="text-white/40 text-[9px] uppercase tracking-wider text-center max-w-sm">
            Identificando canção, transcrevendo trechos e fatiando legendas no ritmo ideal para o TikTok...
          </p>
        </div>
      )}

      {/* Screen Routing */}
      {currentScreen === 'initial' ? (
        <InitialScreen
          onAudioSelected={handleAudioSelected}
          savedProjects={savedProjects}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
        />
      ) : (
        <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6">
          {/* Top Navbar */}
          <div className="flex items-center justify-between border-b border-white/10 pb-5">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentScreen('initial')}
                className="p-2.5 bg-white/5 border border-white/10 hover:border-white/20 rounded-none transition text-white/50 hover:text-white"
                title="Voltar"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="text-xs font-bold text-white tracking-widest uppercase truncate max-w-[200px] md:max-w-none">
                  {activeProject?.metadata.title}
                </h2>
                <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">
                  {activeProject?.metadata.artist} • Timestamps Sincronizados
                </p>
              </div>
            </div>

            {/* Editor Action Shortcuts */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleLoadBestSegments}
                className="bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 px-3.5 py-2 rounded-none text-[10px] font-bold tracking-widest uppercase transition flex items-center gap-1.5"
              >
                <Scissors className="w-4 h-4 text-white/40" />
                Melhor Trecho (IA)
              </button>

              <button
                onClick={handleExport}
                className="bg-white hover:bg-[#f27d26] text-black px-4 py-2 rounded-none text-[10px] font-bold tracking-widest uppercase transition flex items-center gap-1.5 shadow-lg shadow-white/5"
              >
                <Share2 className="w-4 h-4" />
                Exportar Vídeo
              </button>
            </div>
          </div>

          {/* Main Workspace Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Styles configurations */}
            <div className="lg:col-span-4 h-full">
              {activeProject && (
                <ConfigPanel
                  project={activeProject}
                  onUpdateConfig={handleUpdateConfig}
                  onUpdateIdentity={handleUpdateIdentity}
                  onApplyReferenceStyle={handleApplyReferenceStyle}
                  onUploadBackground={(file) => setBackgroundImageFile(file)}
                  backgroundImageFile={backgroundImageFile}
                />
              )}
            </div>

            {/* Center Column: vertical 9:16 video player preview */}
            <div className="lg:col-span-4 flex justify-center">
              {activeProject && (
                <VideoPreview
                  project={activeProject}
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  onPlayPause={handlePlayPause}
                  onReset={handleReset}
                  backgroundImageFile={backgroundImageFile}
                />
              )}
            </div>

            {/* Right Column: Mini quick overview guide & Segment timing values */}
            <div className="lg:col-span-4 bg-white/5 border border-white/10 rounded-none p-5 space-y-4">
              <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-[0.2em] flex items-center gap-1">
                <Volume2 className="w-4 h-4 text-white/40" />
                Ajuste de Trecho Ativo
              </h3>
              
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white/5 border border-white/10 rounded-none">
                  <span className="text-white/30 text-[9px] tracking-widest uppercase font-bold block mb-1">Início do Trecho</span>
                  <span className="text-[#f27d26] font-mono font-bold text-sm tracking-widest">
                    {activeProject ? formatTime(activeProject.selectedStart) : '00:00.0'}
                  </span>
                </div>
                <div className="p-3 bg-white/5 border border-white/10 rounded-none">
                  <span className="text-white/30 text-[9px] tracking-widest uppercase font-bold block mb-1">Duração do Status</span>
                  <span className="text-[#f27d26] font-mono font-bold text-sm tracking-widest">
                    {activeProject ? `${(activeProject.selectedEnd - activeProject.selectedStart).toFixed(1)}s` : '15.0s'}
                  </span>
                </div>
              </div>

              {/* Safe margin warning toggling */}
              <div className="p-3.5 bg-white/5 border border-white/10 rounded-none flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-white/30 flex-shrink-0 mt-0.5" />
                <div className="text-[9px] text-white/40 uppercase tracking-wide leading-relaxed">
                  <p className="font-bold text-white/50 mb-0.5">Segurança do TikTok e Status</p>
                  O aplicativo ajusta automaticamente as fontes para garantir que nenhuma legenda seja cortada pelas curtidas, comentários ou a foto de perfil do TikTok.
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Lyric blocks chronological sync timelines */}
          <div className="w-full">
            {activeProject && (
              <Timeline
                project={activeProject}
                currentTime={currentTime}
                onUpdateLyrics={handleUpdateLyrics}
                onSeek={handleSeek}
              />
            )}
          </div>

          {/* Hidden HTML Audio element */}
          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => setIsPlaying(false)}
            />
          )}

          {/* Suggested Best segment modal overlay popup */}
          {showSegmentModal && (
            <div className="fixed inset-0 bg-black/85 backdrop-blur z-50 flex items-center justify-center p-4">
              <div className="max-w-md w-full bg-[#050505] border border-white/10 p-6 rounded-none space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h3 className="text-xs font-bold text-white uppercase tracking-[0.2em] flex items-center gap-1.5">
                    <Scissors className="w-4 h-4 text-white/40" />
                    SUGESTÃO DE MELHORES TRECHOS
                  </h3>
                  <button onClick={() => setShowSegmentModal(false)} className="text-white/40 hover:text-white text-[10px] uppercase tracking-widest font-bold">
                    FECHAR
                  </button>
                </div>

                {isLoadingSegments ? (
                  <div className="py-12 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-none border-t-2 border-[#f27d26] animate-spin mb-3"></div>
                    <p className="text-white/40 text-[9px] uppercase tracking-widest font-bold">IA analisando ritmo e refrão...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bestSegments.map((seg) => (
                      <div
                        key={seg.id}
                        className="p-3 rounded-none bg-white/5 border border-white/10 hover:border-white/20 transition flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-white text-xs font-bold uppercase tracking-wider">{seg.title}</p>
                          <p className="text-white/40 text-[9px] font-mono mt-0.5 tracking-wider">
                            ⏱ {formatTime(seg.start)} — {formatTime(seg.end)}
                          </p>
                          <p className="text-white/60 text-[10px] italic mt-1 max-w-[240px] truncate">
                            "{seg.keyPhrase}"
                          </p>
                        </div>
                        <button
                          onClick={() => handleUseSegment(seg.start, seg.end)}
                          className="bg-white hover:bg-[#f27d26] text-black px-3 py-1.5 rounded-none text-[10px] font-bold uppercase tracking-widest transition flex-shrink-0"
                        >
                          Usar Trecho
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Video Export Modal overlay */}
          {isExporting && (
            <ExportModal
              exportProgress={exportProgress}
              exportedBlob={exportedBlob}
              captionOptions={captionOptions}
              onClose={() => setIsExporting(false)}
              onRestart={() => {
                setIsExporting(false);
                setCurrentScreen('initial');
                setActiveProject(null);
                setAudioUrl('');
              }}
              songTitle={activeProject?.metadata.title || 'song'}
            />
          )}
        </div>
      )}
    </div>
  );
}
