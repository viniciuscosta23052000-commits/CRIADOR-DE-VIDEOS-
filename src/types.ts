export interface SongMetadata {
  title: string;
  artist: string;
  album?: string;
  duration: number; // in seconds
  coverUrl?: string;
}

export interface LyricLine {
  id: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  text: string;
  highlightedWords?: string[];
}

export type PresetStyle = 'fade' | 'typewriter' | 'slide' | 'scale' | 'word-by-word' | 'line-by-line' | 'none';

export type CategoryFont = 'serif' | 'sans-serif' | 'handwritten' | 'thin' | 'bold';

export type DecorativeElement = 'none' | 'star-filled' | 'star-outline' | 'sparkle-filled' | 'sparkle-outline' | 'dot' | 'line' | 'circle' | 'custom';

export type BackgroundType = 'black' | 'grain' | 'dark-gradient' | 'photo' | 'video';

export interface IdentityConfig {
  show: boolean;
  username: string;
  profileName: string;
  avatarUrl?: string;
  position: 'bottom' | 'top';
  size: number; // in pixels or slider scale
  opacity: number; // 0 to 1
  fontFamily: string;
}

export interface VideoConfig {
  fontFamily: string;
  fontCategory: CategoryFont;
  fontSize: number; // in pixels
  fontWeight: '300' | '400' | '600' | '800';
  fontStyle: 'normal' | 'italic';
  fontTracking: string; // letter spacing, e.g. 'tracking-wider' or custom spacing
  lineHeight: number; // multiplier, e.g. 1.5
  alignment: 'left' | 'center' | 'right';
  positionY: number; // percentage from top (e.g., 50)
  color: string;
  highlightColor: string;
  opacity: number; // 0 to 1
  allCaps: boolean;
  animationPreset: PresetStyle;
  highlightWordsEnabled: boolean;
  highlightStyle: 'bold' | 'size' | 'italic' | 'color' | 'underline';
  decorativeElement: DecorativeElement;
  decorativeCustomSymbol?: string;
  backgroundType: BackgroundType;
  backgroundUrl?: string;
  backgroundBlur: number; // in pixels (0-20)
  backgroundDim: number; // percentage opacity of overlay (0-100)
  backgroundGrain: boolean; // overlay grain effect
  backgroundSaturation: number; // percentage (0-100)
  safeArea: boolean; // Safe Area margins for TikTok / Status
}

export interface Project {
  id: string;
  name: string;
  metadata: SongMetadata;
  lyrics: LyricLine[];
  config: VideoConfig;
  identity: IdentityConfig;
  selectedStart: number; // segment start
  selectedEnd: number; // segment end
  lastSaved: number;
}

export interface CaptionOption {
  caption: string;
  hashtags: string[];
  cta: string;
}

export interface BestSegment {
  id: string;
  title: string;
  start: number;
  end: number;
  keyPhrase: string;
}
