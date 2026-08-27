import React, { useState } from 'react';
import { Plus, Trash2, Split, Clock, ArrowLeftRight, Check, X } from 'lucide-react';
import { Project, LyricLine } from '../types';
import { formatTime } from '../utils/audio';

interface TimelineProps {
  project: Project;
  currentTime: number;
  onUpdateLyrics: (newLyrics: LyricLine[]) => void;
  onSeek: (seconds: number) => void;
}

export default function Timeline({
  project,
  currentTime,
  onUpdateLyrics,
  onSeek,
}: TimelineProps) {
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [editingStart, setEditingStart] = useState<string>('');
  const [editingEnd, setEditingEnd] = useState<string>('');

  const lyrics = [...project.lyrics].sort((a, b) => a.startTime - b.startTime);
  const duration = project.metadata.duration || 60;

  const handleStartEdit = (line: LyricLine) => {
    setEditingLineId(line.id);
    setEditingText(line.text);
    setEditingStart(line.startTime.toString());
    setEditingEnd(line.endTime.toString());
  };

  const handleSaveEdit = () => {
    if (!editingLineId) return;
    const start = parseFloat(editingStart);
    const end = parseFloat(editingEnd);
    if (isNaN(start) || isNaN(end) || start < 0 || end <= start) {
      alert('Valores de tempo inválidos. Garanta que o início seja menor que o fim e não negativos.');
      return;
    }

    const updated = lyrics.map((l) => {
      if (l.id === editingLineId) {
        return {
          ...l,
          text: editingText,
          startTime: start,
          endTime: end,
        };
      }
      return l;
    });

    onUpdateLyrics(updated);
    setEditingLineId(null);
  };

  const handleDeleteLine = (id: string) => {
    const updated = lyrics.filter((l) => l.id !== id);
    onUpdateLyrics(updated);
    if (editingLineId === id) setEditingLineId(null);
  };

  const handleSplitLine = (line: LyricLine) => {
    // Splits the current line in half time-wise and text-wise
    const midTime = parseFloat(((line.startTime + line.endTime) / 2).toFixed(1));
    const words = line.text.split(' ');
    const midWordIdx = Math.ceil(words.length / 2);
    const text1 = words.slice(0, midWordIdx).join(' ');
    const text2 = words.slice(midWordIdx).join(' ');

    const newLine1: LyricLine = {
      id: `${line.id}-split1-${Date.now()}`,
      startTime: line.startTime,
      endTime: midTime - 0.1,
      text: text1,
      highlightedWords: line.highlightedWords?.slice(0, 1),
    };

    const newLine2: LyricLine = {
      id: `${line.id}-split2-${Date.now()}`,
      startTime: midTime,
      endTime: line.endTime,
      text: text2,
      highlightedWords: line.highlightedWords?.slice(1),
    };

    const updated = lyrics.flatMap((l) => {
      if (l.id === line.id) return [newLine1, newLine2];
      return l;
    });

    onUpdateLyrics(updated);
    setEditingLineId(null);
  };

  const handleAddLine = () => {
    const lastLine = lyrics[lyrics.length - 1];
    const nextStart = lastLine ? parseFloat((lastLine.endTime + 0.5).toFixed(1)) : 0;
    const nextEnd = parseFloat((nextStart + 3.0).toFixed(1));

    const newLine: LyricLine = {
      id: `manual-line-${Date.now()}`,
      startTime: nextStart,
      endTime: nextEnd,
      text: 'nova frase da música',
      highlightedWords: ['frase'],
    };

    onUpdateLyrics([...lyrics, newLine]);
    handleStartEdit(newLine);
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-none p-5 shadow-2xl backdrop-blur space-y-4">
      {/* Header and Add Lyric Line Button */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-white/50 uppercase tracking-[0.2em] flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-white/40" />
          TIMELINE E SINCRONIZAÇÃO
        </span>
        <button
          onClick={handleAddLine}
          className="bg-white text-black hover:bg-[#f27d26] hover:text-black text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-none uppercase transition-colors flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          ADICIONAR FRASE
        </button>
      </div>

      {/* Interactive Visual Waveform and Playhead tracking */}
      <div className="relative h-16 bg-white/5 border border-white/10 rounded-none overflow-hidden" id="timeline-scrubber">
        {/* Mock Waveform spikes */}
        <div className="absolute inset-0 flex items-center justify-between px-2 opacity-15 pointer-events-none">
          {Array.from({ length: 90 }).map((_, i) => {
            const h = 20 + Math.sin(i * 0.4) * 20 + Math.cos(i * 1.5) * 10;
            return (
              <div
                key={i}
                className="w-[2px] bg-white rounded-none"
                style={{ height: `${Math.max(4, h)}%` }}
              />
            );
          })}
        </div>

        {/* Chronological Grid markers */}
        <div className="absolute inset-0 flex justify-between px-4 text-[9px] text-white/30 tracking-widest pointer-events-none pt-1 select-none font-bold uppercase">
          <span>00:00.0</span>
          <span>{formatTime(duration * 0.25)}</span>
          <span>{formatTime(duration * 0.5)}</span>
          <span>{formatTime(duration * 0.75)}</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Current Time Playhead Line */}
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-[#f27d26] z-20 pointer-events-none"
          style={{ left: `${(currentTime / duration) * 100}%` }}
        >
          <div className="absolute top-0 -translate-x-1/2 bg-[#f27d26] text-black text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-none shadow">
            {formatTime(currentTime)}
          </div>
        </div>

        {/* Click-to-seek transparent listener overlay */}
        <div
          className="absolute inset-0 cursor-pointer z-10"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            onSeek(percent * duration);
          }}
        />
      </div>

      {/* Visual chronological list of phrase blocks */}
      <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1" id="timeline-lyrics-list">
        {lyrics.map((line) => {
          const isCurrent = currentTime >= line.startTime && currentTime <= line.endTime;
          const isEditing = editingLineId === line.id;

          return (
            <div
              key={line.id}
              className={`p-3 rounded-none border transition flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                isEditing
                  ? 'border-white bg-white/10'
                  : isCurrent
                    ? 'border-white/30 bg-white/5'
                    : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
            >
              {/* Text, Duration and highlight details */}
              {isEditing ? (
                <div className="flex-grow grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-6">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full bg-[#050505] border border-white/15 rounded-none px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center gap-1.5 text-xs text-white/50 font-mono">
                    <span>Início:</span>
                    <input
                      type="number"
                      step="0.1"
                      value={editingStart}
                      onChange={(e) => setEditingStart(e.target.value)}
                      className="w-16 bg-[#050505] border border-white/15 rounded-none px-2 py-1 text-center text-white"
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center gap-1.5 text-xs text-white/50 font-mono">
                    <span>Fim:</span>
                    <input
                      type="number"
                      step="0.1"
                      value={editingEnd}
                      onChange={(e) => setEditingEnd(e.target.value)}
                      className="w-16 bg-[#050505] border border-white/15 rounded-none px-2 py-1 text-center text-white"
                    />
                  </div>
                </div>
              ) : (
                <div
                  className="flex-grow flex items-center gap-3 cursor-pointer"
                  onClick={() => {
                    onSeek(line.startTime);
                    handleStartEdit(line);
                  }}
                >
                  {/* Small play indicator / state */}
                  <div className={`w-1.5 h-1.5 rounded-none ${isCurrent ? 'bg-[#f27d26]' : 'bg-white/10'}`} />
                  
                  <div className="flex-grow">
                    <p className="text-white text-xs font-semibold tracking-wide">{line.text || '...'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] text-white/40 uppercase tracking-widest font-mono flex items-center gap-0.5">
                        <Clock className="w-3 h-3 text-white/30" />
                        {formatTime(line.startTime)} — {formatTime(line.endTime)}
                      </span>
                      {line.highlightedWords && line.highlightedWords.length > 0 && (
                        <span className="text-[9px] bg-white/5 text-[#f27d26] border border-white/10 px-1.5 py-0.5 rounded-none uppercase font-bold tracking-widest">
                          Destaque: {line.highlightedWords.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-1.5">
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSaveEdit}
                      className="p-2 bg-white text-black hover:bg-[#f27d26] rounded-none transition"
                      title="Salvar"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingLineId(null)}
                      className="p-2 bg-white/5 text-white/50 hover:text-white rounded-none transition border border-white/10"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleSplitLine(line)}
                      className="p-2 text-white/40 hover:text-[#f27d26] rounded-none transition"
                      title="Dividir frase em duas"
                    >
                      <Split className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteLine(line.id)}
                      className="p-2 text-white/30 hover:text-[#f27d26] rounded-none transition"
                      title="Excluir frase"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
