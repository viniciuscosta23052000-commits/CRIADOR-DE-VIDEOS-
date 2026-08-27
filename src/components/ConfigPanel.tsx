import React, { useState } from 'react';
import { Type, Sparkles, Image as ImageIcon, Award, Palette, Check, AlertCircle } from 'lucide-react';
import { Project, CategoryFont, PresetStyle, DecorativeElement, BackgroundType } from '../types';

interface ConfigPanelProps {
  project: Project;
  onUpdateConfig: (newConfig: Partial<Project['config']>) => void;
  onUpdateIdentity: (newIdentity: Partial<Project['identity']>) => void;
  onApplyReferenceStyle: () => void;
  onUploadBackground: (file: File) => void;
  backgroundImageFile: File | null;
}

const FONTS: { name: string; family: string; category: CategoryFont }[] = [
  // Serif
  { name: 'Cormorant Garamond (Serif)', family: 'Cormorant Garamond, Georgia, serif', category: 'serif' },
  { name: 'Playfair Display (Serif)', family: 'Playfair Display, Georgia, serif', category: 'serif' },
  { name: 'Merriweather (Serif)', family: 'Merriweather, serif', category: 'serif' },
  // Sans-Serif
  { name: 'Inter (Sans)', family: 'Inter, system-ui, sans-serif', category: 'sans-serif' },
  { name: 'Plus Jakarta Sans', family: 'Plus Jakarta Sans, sans-serif', category: 'sans-serif' },
  // Thin
  { name: 'Montserrat Light', family: 'Montserrat, sans-serif', category: 'thin' },
  // Bold
  { name: 'Impact Bold', family: 'Impact, Haettenschweiler, sans-serif', category: 'bold' },
  // Handwritten
  { name: 'Caveat (Written)', family: 'Caveat, cursive', category: 'handwritten' },
];

export default function ConfigPanel({
  project,
  onUpdateConfig,
  onUpdateIdentity,
  onApplyReferenceStyle,
  onUploadBackground,
  backgroundImageFile,
}: ConfigPanelProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'anim' | 'bg' | 'decor' | 'identity'>('text');
  const cfg = project.config;
  const idy = project.identity;

  const handleBackgroundTypeChange = (type: BackgroundType) => {
    onUpdateConfig({ backgroundType: type });
    if (type === 'grain') {
      onUpdateConfig({ backgroundGrain: true, backgroundType: 'black' });
    } else if (type === 'black') {
      onUpdateConfig({ backgroundGrain: false });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadBackground(e.target.files[0]);
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-none h-[480px] md:h-[520px] flex flex-col overflow-hidden shadow-2xl backdrop-blur">
      {/* Top Banner: Reference Style Button */}
      <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <span className="text-[10px] font-bold text-white/50 uppercase tracking-[0.2em] flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-white/40" />
          ESTILOS DO VÍDEO
        </span>
        <button
          onClick={onApplyReferenceStyle}
          className="bg-white text-black text-[10px] font-bold tracking-widest px-3 py-1.5 uppercase hover:bg-[#f27d26] transition-colors rounded-none"
        >
          ✨ ESTILO REF
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 bg-white/5 text-[10px] text-white/40 tracking-wider">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-3 text-center transition font-bold uppercase border-b-2 ${
            activeTab === 'text' ? 'text-white border-[#f27d26] bg-white/5' : 'border-transparent hover:text-white/80'
          }`}
        >
          Letra
        </button>
        <button
          onClick={() => setActiveTab('anim')}
          className={`flex-1 py-3 text-center transition font-bold uppercase border-b-2 ${
            activeTab === 'anim' ? 'text-white border-[#f27d26] bg-white/5' : 'border-transparent hover:text-white/80'
          }`}
        >
          Animação
        </button>
        <button
          onClick={() => setActiveTab('bg')}
          className={`flex-1 py-3 text-center transition font-bold uppercase border-b-2 ${
            activeTab === 'bg' ? 'text-white border-[#f27d26] bg-white/5' : 'border-transparent hover:text-white/80'
          }`}
        >
          Fundo
        </button>
        <button
          onClick={() => setActiveTab('decor')}
          className={`flex-1 py-3 text-center transition font-bold uppercase border-b-2 ${
            activeTab === 'decor' ? 'text-white border-[#f27d26] bg-white/5' : 'border-transparent hover:text-white/80'
          }`}
        >
          Detalhes
        </button>
        <button
          onClick={() => setActiveTab('identity')}
          className={`flex-1 py-3 text-center transition font-bold uppercase border-b-2 ${
            activeTab === 'identity' ? 'text-white border-[#f27d26] bg-white/5' : 'border-transparent hover:text-white/80'
          }`}
        >
          Perfil
        </button>
      </div>

      {/* Tab Content Panel */}
      <div className="flex-grow p-5 overflow-y-auto space-y-5 text-xs text-white/80">
        {/* TEXT OPTIONS */}
        {activeTab === 'text' && (
          <div className="space-y-4 animate-fade-in">
            {/* Font family selection */}
            <div>
              <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">Fonte da Letra</label>
              <select
                value={cfg.fontFamily}
                onChange={(e) => {
                  const selected = FONTS.find((f) => f.family === e.target.value);
                  if (selected) {
                    onUpdateConfig({ fontFamily: selected.family, fontCategory: selected.category });
                  }
                }}
                className="w-full bg-white/5 border border-white/10 rounded-none px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30 transition tracking-wider"
              >
                {FONTS.map((font) => (
                  <option key={font.name} value={font.family} className="bg-[#050505] text-white">
                    {font.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Font properties */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-1.5">Tamanho ({cfg.fontSize}px)</label>
                <input
                  type="range"
                  min={16}
                  max={64}
                  value={cfg.fontSize}
                  onChange={(e) => onUpdateConfig({ fontSize: parseInt(e.target.value) })}
                  className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-1.5">Posição Vertical ({cfg.positionY}%)</label>
                <input
                  type="range"
                  min={20}
                  max={80}
                  value={cfg.positionY}
                  onChange={(e) => onUpdateConfig({ positionY: parseInt(e.target.value) })}
                  className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                />
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">Cor do Texto</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cfg.color}
                    onChange={(e) => onUpdateConfig({ color: e.target.value })}
                    className="w-8 h-8 rounded-none border border-white/10 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] text-white/40 uppercase font-mono tracking-widest">{cfg.color}</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">Destaque IA</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cfg.highlightColor}
                    onChange={(e) => onUpdateConfig({ highlightColor: e.target.value })}
                    className="w-8 h-8 rounded-none border border-white/10 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] text-white/40 uppercase font-mono tracking-widest">{cfg.highlightColor}</span>
                </div>
              </div>
            </div>

            {/* Formatting checkboxes */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-white/40 uppercase">LETRAS EM MAIÚSCULO</span>
                <button
                  onClick={() => onUpdateConfig({ allCaps: !cfg.allCaps })}
                  className={`w-10 h-5 flex items-center rounded-none p-0.5 transition-colors ${
                    cfg.allCaps ? 'bg-[#f27d26]' : 'bg-white/10'
                  }`}
                >
                  <span
                    className={`bg-black w-4 h-4 rounded-none shadow-md transform transition-transform ${
                      cfg.allCaps ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-white/40 uppercase">
                  DESTAQUE PALAVRAS RELEVANTES
                </span>
                <button
                  onClick={() => onUpdateConfig({ highlightWordsEnabled: !cfg.highlightWordsEnabled })}
                  className={`w-10 h-5 flex items-center rounded-none p-0.5 transition-colors ${
                    cfg.highlightWordsEnabled ? 'bg-[#f27d26]' : 'bg-white/10'
                  }`}
                >
                  <span
                    className={`bg-black w-4 h-4 rounded-none shadow-md transform transition-transform ${
                      cfg.highlightWordsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {cfg.highlightWordsEnabled && (
                <div className="bg-white/5 p-3 rounded-none space-y-2 border border-white/10">
                  <label className="text-[9px] font-bold text-white/40 uppercase tracking-widest block">Estilo do Destaque</label>
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    {(['bold', 'italic', 'size', 'underline', 'color'] as const).map((style) => (
                      <button
                        key={style}
                        onClick={() => onUpdateConfig({ highlightStyle: style })}
                        className={`py-1.5 rounded-none border transition uppercase tracking-wider ${
                          cfg.highlightStyle === style
                            ? 'border-white text-white bg-white/10 font-bold'
                            : 'border-white/10 text-white/40 hover:text-white/80'
                        }`}
                      >
                        {style === 'size' ? 'Maior' : style === 'color' ? 'Cor' : style === 'bold' ? 'Negrito' : style === 'italic' ? 'Itálico' : 'Sublinha'}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANIMATION OPTIONS */}
        {activeTab === 'anim' && (
          <div className="space-y-4 animate-fade-in">
            <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block">Transição da Letra</label>
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: 'fade', name: 'Fade Suave', desc: 'As frases aparecem e somem suavemente (Padrão)' },
                { id: 'typewriter', name: 'Máquina de Escrever', desc: 'Letras surgem progressivamente em sequência' },
                { id: 'scale', name: 'Zoom Sutil', desc: 'Texto cresce e surge na tela simultaneamente' },
                { id: 'slide', name: 'Deslizar', desc: 'Frase desliza suavemente de baixo para cima' },
                { id: 'word-by-word', name: 'Palavra por Palavra', desc: 'Cada palavra acende no ritmo cantado' },
                { id: 'none', name: 'Estático', desc: 'Sem animações ou transições de corte' },
              ].map((anim) => (
                <button
                  key={anim.id}
                  onClick={() => onUpdateConfig({ animationPreset: anim.id as PresetStyle })}
                  className={`flex items-center justify-between p-3 rounded-none border text-left transition ${
                    cfg.animationPreset === anim.id
                      ? 'border-[#f27d26] bg-white/5'
                      : 'border-white/10 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-bold text-white uppercase tracking-wider">{anim.name}</p>
                    <p className="text-[9px] text-white/40 uppercase tracking-wide mt-0.5">{anim.desc}</p>
                  </div>
                  {cfg.animationPreset === anim.id && <Check className="w-4 h-4 text-[#f27d26]" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* BACKGROUND OPTIONS */}
        {activeTab === 'bg' && (
          <div className="space-y-4 animate-fade-in">
            <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block">Tipo de Fundo</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'black', name: 'Preto Puro', type: 'black' },
                { id: 'grain', name: 'Filme Grain', type: 'grain' },
                { id: 'dark-gradient', name: 'Gradiente', type: 'dark-gradient' },
                { id: 'photo', name: 'Foto/Arte', type: 'photo' },
              ].map((bg) => {
                const isActive = bg.id === 'grain' 
                  ? (cfg.backgroundType === 'black' && cfg.backgroundGrain)
                  : bg.id === 'black'
                    ? (cfg.backgroundType === 'black' && !cfg.backgroundGrain)
                    : cfg.backgroundType === bg.id;

                return (
                  <button
                    key={bg.id}
                    onClick={() => handleBackgroundTypeChange(bg.type as BackgroundType)}
                    className={`py-3 rounded-none border text-[10px] font-bold uppercase tracking-widest transition ${
                      isActive
                        ? 'border-white text-white bg-white/10'
                        : 'border-white/10 text-white/40 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    {bg.name}
                  </button>
                );
              })}
            </div>

            {/* Custom Photo Upload options */}
            {cfg.backgroundType === 'photo' && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-none space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">Enviar Imagem de Fundo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="bg-image-upload"
                  />
                  <button
                    onClick={() => document.getElementById('bg-image-upload')?.click()}
                    className="w-full bg-white/5 border border-white/10 hover:border-white/20 text-white py-2.5 rounded-none text-[10px] font-bold uppercase tracking-widest transition flex items-center justify-center gap-1.5"
                  >
                    <ImageIcon className="w-4 h-4" />
                    {backgroundImageFile ? 'Substituir Imagem' : 'Importar Fotografia'}
                  </button>
                  {backgroundImageFile && (
                    <span className="text-[10px] text-[#f27d26] block mt-1.5 text-center uppercase tracking-widest font-semibold">
                      ✓ {backgroundImageFile.name} carregada
                    </span>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div>
                    <div className="flex justify-between text-[10px] text-white/40 mb-1 uppercase tracking-wider">
                      <span>EFEITO DESFOCAR (BLUR)</span>
                      <span>{cfg.backgroundBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      value={cfg.backgroundBlur}
                      onChange={(e) => onUpdateConfig({ backgroundBlur: parseInt(e.target.value) })}
                      className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-white/40 mb-1 uppercase tracking-wider">
                      <span>ESCURECER (DIM OUT)</span>
                      <span>{cfg.backgroundDim}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cfg.backgroundDim}
                      onChange={(e) => onUpdateConfig({ backgroundDim: parseInt(e.target.value) })}
                      className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">ADICIONAR GRANULAÇÃO</span>
                    <button
                      onClick={() => onUpdateConfig({ backgroundGrain: !cfg.backgroundGrain })}
                      className={`w-10 h-5 flex items-center rounded-none p-0.5 transition-colors ${
                        cfg.backgroundGrain ? 'bg-[#f27d26]' : 'bg-white/10'
                      }`}
                    >
                      <span
                        className={`bg-black w-4 h-4 rounded-none shadow-md transform transition-transform ${
                          cfg.backgroundGrain ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* DECORATIVE OPTIONS */}
        {activeTab === 'decor' && (
          <div className="space-y-4 animate-fade-in">
            <label className="text-[10px] font-bold text-white/50 uppercase tracking-widest block mb-2">Elemento Decorativo Único</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'none', label: 'Nenhum' },
                { id: 'star-filled', label: '★ Estrela Cheia' },
                { id: 'star-outline', label: '☆ Estrela Contorno' },
                { id: 'sparkle-filled', label: '✦ Brilho Cheio' },
                { id: 'sparkle-outline', label: '✧ Brilho Contorno' },
                { id: 'dot', label: '• Pequeno Ponto' },
                { id: 'line', label: '— Linha Divisora' },
                { id: 'custom', label: 'Símbolo Custom' },
              ].map((decor) => (
                <button
                  key={decor.id}
                  onClick={() => onUpdateConfig({ decorativeElement: decor.id as DecorativeElement })}
                  className={`py-2.5 px-3 rounded-none border text-left text-[10px] font-bold uppercase tracking-widest transition flex items-center justify-between ${
                    cfg.decorativeElement === decor.id
                      ? 'border-white text-white bg-white/10'
                      : 'border-white/10 text-white/40 bg-white/5 hover:border-white/20'
                  }`}
                >
                  {decor.label}
                  {cfg.decorativeElement === decor.id && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              ))}
            </div>

            {cfg.decorativeElement === 'custom' && (
              <div className="p-3 bg-white/5 border border-white/10 rounded-none space-y-2">
                <label className="text-[10px] font-bold text-white/45 uppercase tracking-widest block">Inserir Caractere Customizado</label>
                <input
                  type="text"
                  maxLength={5}
                  value={cfg.decorativeCustomSymbol || ''}
                  onChange={(e) => onUpdateConfig({ decorativeCustomSymbol: e.target.value })}
                  placeholder="Ex: 💿, 🖲, ✿, 𓆩♡𓆪"
                  className="w-full bg-[#050505] border border-white/10 rounded-none px-3 py-2 text-xs text-white focus:outline-none focus:border-white/25"
                />
              </div>
            )}
          </div>
        )}

        {/* IDENTITY WATERMARK OPTIONS */}
        {activeTab === 'identity' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest block">Mostrar Identidade do Perfil</span>
              <button
                onClick={() => onUpdateIdentity({ show: !idy.show })}
                className={`w-10 h-5 flex items-center rounded-none p-0.5 transition-colors ${
                  idy.show ? 'bg-[#f27d26]' : 'bg-white/10'
                }`}
              >
                <span
                  className={`bg-black w-4 h-4 rounded-none shadow-md transform transition-transform ${
                    idy.show ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {idy.show && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-none space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1.5">Usuário (@username)</label>
                  <input
                    type="text"
                    value={idy.username}
                    onChange={(e) => onUpdateIdentity({ username: e.target.value })}
                    placeholder="Ex: @meuperfil"
                    className="w-full bg-[#050505] border border-white/10 rounded-none px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Posição</label>
                    <select
                      value={idy.position}
                      onChange={(e) => onUpdateIdentity({ position: e.target.value as 'top' | 'bottom' })}
                      className="w-full bg-[#050505] border border-white/10 rounded-none px-2 py-1.5 text-xs text-white/80"
                    >
                      <option value="bottom" className="bg-black text-white">Canto Inferior</option>
                      <option value="top" className="bg-black text-white">Canto Superior</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Tamanho ({idy.size}px)</label>
                    <input
                      type="range"
                      min={12}
                      max={32}
                      value={idy.size}
                      onChange={(e) => onUpdateIdentity({ size: parseInt(e.target.value) })}
                      className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-white/40 mb-1 uppercase tracking-wider">
                    <span>OPACIDADE DA ASSINATURA</span>
                    <span>{Math.round(idy.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={idy.opacity * 100}
                    onChange={(e) => onUpdateIdentity({ opacity: parseFloat(e.target.value) / 100 })}
                    className="w-full h-[2px] bg-white/10 rounded-none appearance-none cursor-pointer accent-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Safety area helper bottom notice */}
      <div className="p-3 border-t border-white/10 bg-white/5 flex items-center gap-2 text-[9px] text-white/40 uppercase tracking-widest">
        <AlertCircle className="w-4 h-4 text-[#f27d26] flex-shrink-0" />
        <span>Ative "Margar de Segurança" no editor para garantir legibilidade perfeita no TikTok / Status.</span>
      </div>
    </div>
  );
}
