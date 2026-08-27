import React, { useState } from 'react';
import { Copy, Check, Download, Video, ArrowLeft, RefreshCw, Smartphone, Share2 } from 'lucide-react';
import { CaptionOption } from '../types';

interface ExportModalProps {
  exportProgress: number;
  exportedBlob: Blob | null;
  captionOptions: CaptionOption[];
  onClose: () => void;
  onRestart: () => void;
  songTitle: string;
}

export default function ExportModal({
  exportProgress,
  exportedBlob,
  captionOptions,
  onClose,
  onRestart,
  songTitle,
}: ExportModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleDownload = () => {
    if (!exportedBlob) return;
    const url = URL.createObjectURL(exportedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyric-status-${songTitle.toLowerCase().replace(/\s+/g, '-')}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyCaption = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const getBlobUrl = () => {
    if (!exportedBlob) return '';
    return URL.createObjectURL(exportedBlob);
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 overflow-y-auto flex items-center justify-center p-4">
      <div className="max-w-4xl w-full bg-[#050505] border border-white/10 rounded-none overflow-hidden shadow-2xl flex flex-col md:flex-row h-auto md:h-[620px]">
        {/* Left Side: Video Preview & Save Button */}
        <div className="w-full md:w-5/12 bg-[#050505] p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-white/10">
          <div className="text-center w-full">
            <h2 className="text-xs font-bold text-white mb-1 uppercase tracking-[0.2em]">Seu Vídeo está Pronto!</h2>
            <p className="text-white/40 text-[10px] uppercase tracking-wider">Assista ao preview de alta fidelidade e faça o download.</p>
          </div>

          {/* Render progress or Video Player */}
          {exportProgress < 100 ? (
            <div className="w-full flex flex-col items-center justify-center py-16 px-4">
              <div className="relative w-24 h-24 mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="6"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="#f27d26"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={Math.PI * 2 * 40}
                    strokeDashoffset={Math.PI * 2 * 40 * (1 - exportProgress / 100)}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-[#f27d26] text-sm font-bold font-mono tracking-widest">
                  {exportProgress}%
                </div>
              </div>
              <p className="text-white text-[11px] font-bold uppercase tracking-wider mb-1">Renderizando Vídeo de Alta Qualidade</p>
              <p className="text-white/40 text-[9px] uppercase tracking-wider text-center">Mixando áudio e gerando frames a 30 FPS...</p>
            </div>
          ) : (
            <div className="w-full my-6 flex flex-col items-center">
              {/* Vertical WebM Player container */}
              <div className="relative aspect-[9/16] h-[340px] bg-black rounded-none border border-white/10 overflow-hidden shadow-2xl mb-4">
                {exportedBlob && (
                  <video
                    src={getBlobUrl()}
                    controls
                    autoPlay
                    loop
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Big Download Button */}
              <button
                onClick={handleDownload}
                className="w-full bg-white hover:bg-[#f27d26] text-black py-3.5 rounded-none font-bold text-[11px] tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-lg"
              >
                <Download className="w-4 h-4" />
                ⬇ EXPORTAR MP4
              </button>
            </div>
          )}

          {/* Footer Back action */}
          <button
            onClick={onClose}
            className="text-white/40 hover:text-[#f27d26] text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5 pt-4 border-t border-white/10 w-full justify-center transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Editor
          </button>
        </div>

        {/* Right Side: TikTok Post Captions suggestions */}
        <div className="w-full md:w-7/12 p-6 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-[0.2em] flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-white/40" />
                Legenda para o TikTok / Status
              </span>
              <span className="bg-white/5 border border-white/10 text-white/40 text-[9px] px-2 py-0.5 rounded-none font-bold uppercase tracking-widest">
                IA POWERED
              </span>
            </div>

            <p className="text-white/40 text-[10px] uppercase tracking-wider mb-4 leading-relaxed">
              Use as legendas abaixo sugeridas pela IA com base nas emoções e na letra da música para aumentar seu engajamento:
            </p>

            <div className="space-y-4">
              {captionOptions.map((opt, idx) => {
                const combinedText = `${opt.caption}\n\n${opt.cta}\n\n${opt.hashtags.map((h) => `#${h}`).join(' ')}`;

                return (
                  <div
                    key={idx}
                    className="p-4 bg-white/5 border border-white/10 rounded-none space-y-3 relative group"
                  >
                    <div className="pr-10">
                      <p className="text-white text-xs leading-relaxed font-light italic">
                        "{opt.caption}"
                      </p>
                      <p className="text-[#f27d26] text-[11px] uppercase tracking-wider mt-1.5 font-bold">
                        👉 {opt.cta}
                      </p>
                      <p className="text-white/40 text-[9px] font-mono mt-2 tracking-wider">
                        {opt.hashtags.map((h) => `#${h}`).join(' ')}
                      </p>
                    </div>

                    <button
                      onClick={() => handleCopyCaption(combinedText, idx)}
                      className="absolute top-4 right-4 p-2 text-white/50 hover:text-black bg-white/5 hover:bg-[#f27d26] border border-white/10 rounded-none transition"
                      title="Copiar Legenda"
                    >
                      {copiedIdx === idx ? (
                        <Check className="w-3.5 h-3.5 text-green-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Platform Quick Guides */}
          <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-white/5 border border-white/10 rounded-none space-y-1">
              <p className="text-white font-bold uppercase tracking-wider flex items-center gap-1 text-[10px]">
                <Smartphone className="w-4 h-4 text-white/40" />
                Dica TikTok
              </p>
              <p className="text-white/40 text-[9px] uppercase tracking-wider leading-relaxed">
                Adicione o áudio original do vídeo diretamente no TikTok ao postar para otimizar o alcance viral.
              </p>
            </div>
            <div className="p-3 bg-white/5 border border-white/10 rounded-none space-y-1">
              <p className="text-white font-bold uppercase tracking-wider flex items-center gap-1 text-[10px]">
                <RefreshCw className="w-4 h-4 text-white/40" />
                Novos Vídeos
              </p>
              <p className="text-white/40 text-[9px] uppercase tracking-wider leading-relaxed">
                Quer recomeçar do zero ou criar outro status minimalista? Clique para iniciar um novo projeto instantaneamente.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
