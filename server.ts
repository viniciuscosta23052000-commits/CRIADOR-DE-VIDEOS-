import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Lazy initialization of Gemini API client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY not configured. Running in offline fallback mode.');
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Fallback data for a few popular songs to ensure the app works instantly without keys
const FALLBACK_SONGS: Record<string, { title: string; artist: string; album?: string; lyrics: any[] }> = {
  'sei la': {
    title: 'Sei Lá',
    artist: 'Solaria Song',
    album: 'TikTok Hits',
    lyrics: [
      { startTime: 1.0, endTime: 3.5, text: 'sei lá', highlightedWords: ['sei lá'] },
      { startTime: 3.5, endTime: 5.5, text: 'o que será que você tem', highlightedWords: ['você'] },
      { startTime: 5.5, endTime: 8.0, text: 'só sei que isso me faz tão bem', highlightedWords: ['tão bem'] },
      { startTime: 8.0, endTime: 11.5, text: 'não canso de te admirar', highlightedWords: ['admirar'] },
      { startTime: 11.5, endTime: 14.5, text: 'reparar, sem parar', highlightedWords: ['sem parar'] },
      { startTime: 14.5, endTime: 17.5, text: 'sei lá', highlightedWords: ['sei lá'] },
      { startTime: 17.5, endTime: 21.0, text: 'será que é só um sonho bom', highlightedWords: ['sonho'] },
      { startTime: 21.0, endTime: 24.5, text: 'quem sabe você tem um dom', highlightedWords: ['dom'] },
      { startTime: 24.5, endTime: 28.0, text: 'o que há de bom em me amplificar', highlightedWords: ['amplificar'] },
      { startTime: 28.0, endTime: 31.0, text: 'o jeito que você me olha', highlightedWords: ['olha'] },
      { startTime: 31.0, endTime: 34.0, text: 'o nosso ritmo perfeito', highlightedWords: ['ritmo'] },
      { startTime: 34.0, endTime: 38.0, text: 'e quando você vai embora', highlightedWords: ['embora'] },
      { startTime: 38.0, endTime: 42.0, text: 'mas volta pra me dar um beijo', highlightedWords: ['beijo'] },
    ],
  },
  'química': {
    title: 'Química Perfeita',
    artist: 'Gui Bza',
    album: 'Status Premium',
    lyrics: [
      { startTime: 0.0, endTime: 4.5, text: 'Eu não sei explicar', highlightedWords: ['explicar'] },
      { startTime: 4.5, endTime: 8.0, text: 'que química é essa', highlightedWords: ['química'] },
      { startTime: 8.0, endTime: 10.0, text: 'Não consigo parar', highlightedWords: ['parar'] },
      { startTime: 10.0, endTime: 13.5, text: 'Quando cê começa', highlightedWords: ['começa'] },
      { startTime: 13.5, endTime: 18.0, text: 'Beijar a minha boca', highlightedWords: ['boca'] },
      { startTime: 18.0, endTime: 21.5, text: 'Fico sem controle', highlightedWords: ['controle'] },
      { startTime: 21.5, endTime: 25.0, text: 'Louco pra tirar a roupa', highlightedWords: ['louco', 'roupa'] },
      { startTime: 25.0, endTime: 29.0, text: 'Se a gente fica longe', highlightedWords: ['longe'] },
      { startTime: 29.0, endTime: 33.0, text: 'Nem que seja um segundo', highlightedWords: ['segundo'] },
      { startTime: 33.0, endTime: 36.5, text: 'A saudade bate forte', highlightedWords: ['saudade'] },
      { startTime: 36.5, endTime: 41.5, text: 'E começa a pisar fundo', highlightedWords: ['pisar fundo'] },
    ],
  },
};

// 1. IDENTIFY SONG & SYNC LYRICS ENDPOINT
app.post('/api/identify-song', async (req, res) => {
  try {
    const { filename, duration, query, manualLyrics } = req.body;
    const ai = getGeminiClient();

    let cleanQuery = (query || filename || 'sei la')
      .toLowerCase()
      .replace(/\.(mp3|wav|m4a|aac|mp4)$/i, '')
      .replace(/[-_]/g, ' ')
      .trim();

    // If Gemini client is offline, check if we have matching fallbacks
    if (!ai) {
      const match = Object.keys(FALLBACK_SONGS).find((key) => cleanQuery.includes(key));
      const fallback = match ? FALLBACK_SONGS[match] : FALLBACK_SONGS['sei la'];
      return res.json({
        title: fallback.title,
        artist: fallback.artist,
        album: fallback.album || 'Single',
        duration: duration || 30,
        lyrics: manualLyrics
          ? generateManualTimestamps(manualLyrics, duration || 30)
          : fallback.lyrics,
        offline: true,
      });
    }

    // Call Gemini API to sync lyrics or transcribe
    const prompt = manualLyrics
      ? `A song with query "${cleanQuery}" has a duration of ${duration || 30} seconds. The user provided these lyrics:
"${manualLyrics}"

Please parse, clean, and split these lyrics into elegant, short TikTok-style phrases (ideally 2 to 5 words, max 6 words each so they fit perfectly in a vertical 9:16 layout without cluttering).
Estimate precise sequential start and end times in seconds distributed across the ${duration || 30} second duration.
Provide 1 or 2 highlighted words for each phrase.`
      : `Identify the song related to "${cleanQuery}" (duration: ${duration || 180} seconds).
Generate the full accurate lyrics and split them into short, elegant TikTok-style segments/phrases (max 4-6 words each).
Add sequential, synchronized timestamps (startTime and endTime in seconds) distributed across the duration of the song.
Suggest 1 or 2 key words to highlight for each line to enhance visual interest.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are a professional music captioning assistant. Your job is to format lyrics for vertical short-form lyric status videos. Always split text into very short, impactful poetic lines (avoid long lines). Ensure timings are chronological and do not overlap.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Correct song title' },
            artist: { type: Type.STRING, description: 'Correct artist name' },
            album: { type: Type.STRING, description: 'Album name' },
            lyrics: {
              type: Type.ARRAY,
              description: 'Short chronological segments of lyrics with times',
              items: {
                type: Type.OBJECT,
                properties: {
                  startTime: { type: Type.NUMBER, description: 'Start time in seconds' },
                  endTime: { type: Type.NUMBER, description: 'End time in seconds' },
                  text: { type: Type.STRING, description: 'Lyric phrase' },
                  highlightedWords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Important words in this line to highlight',
                  },
                },
                required: ['startTime', 'endTime', 'text'],
              },
            },
          },
          required: ['title', 'artist', 'lyrics'],
        },
      },
    });

    const data = JSON.parse(response.text || '{}');
    res.json(data);
  } catch (error: any) {
    console.error('Error identifying song:', error);
    res.status(500).json({ error: error.message || 'Error processing request' });
  }
});

// Helper for generating timestamps for manual lyrics when in offline fallback
function generateManualTimestamps(text: string, duration: number) {
  const lines = text
    .split(/[\n,;.]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const segmentDuration = duration / lines.length;
  return lines.map((line, i) => {
    const start = parseFloat((i * segmentDuration).toFixed(1));
    const end = parseFloat(((i + 1) * segmentDuration - 0.2).toFixed(1));
    const words = line.split(/\s+/).filter((w) => w.length > 3);
    return {
      id: `manual-${i}-${Date.now()}`,
      startTime: start,
      endTime: end,
      text: line.toLowerCase(),
      highlightedWords: words.slice(0, 1),
    };
  });
}

// 2. SUGGEST SOCIAL POST CAPTIONS ENDPOINT
app.post('/api/suggest-captions', async (req, res) => {
  try {
    const { title, artist, lyrics } = req.body;
    const ai = getGeminiClient();

    const textLyrics = Array.isArray(lyrics)
      ? lyrics.map((l: any) => l.text).join('\n')
      : lyrics;

    if (!ai) {
      return res.json({
        captions: [
          {
            caption: 'algumas músicas simplesmente dizem aquilo que a gente não consegue falar. 🎧',
            hashtags: ['lyricstatus', 'music', artist.replace(/\s+/g, '').toLowerCase()],
            cta: 'Qual trecho dessa música mais combina com seu dia?',
          },
          {
            caption: `sentindo a vibe de "${title}" hoje... ✨`,
            hashtags: ['viral', 'statusvideo', 'lyricvideo'],
            cta: 'Marque alguém que precisa ouvir isso hoje.',
          },
          {
            caption: 'aquela letra que toca direto na alma 🖤',
            hashtags: ['letras', 'tiktokstatus', 'reelsmusic'],
            cta: 'Salve para ouvir mais tarde!',
          },
        ],
        offline: true,
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: `Create 3 modern, engaging, and minimal captions for TikTok and Instagram Status based on the song "${title}" by "${artist}". Lyrics:\n${textLyrics}`,
      config: {
        systemInstruction: 'You are a social media copywriter specializing in minimalist music accounts. Write captions in Portuguese, lowercase, elegant, with relevant hashtags and call-to-actions (CTAs). Avoid excessive emojis or spammy words.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            captions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  caption: { type: Type.STRING, description: 'Post caption, poetic and short' },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  cta: { type: Type.STRING, description: 'Call to action' },
                },
                required: ['caption', 'hashtags', 'cta'],
              },
            },
          },
          required: ['captions'],
        },
      },
    });

    const data = JSON.parse(response.text || '{}');
    res.json(data);
  } catch (error: any) {
    console.error('Error suggesting captions:', error);
    res.status(500).json({ error: error.message || 'Error suggesting captions' });
  }
});

// 3. CHOOSE BEST SONG SEGMENTS ENDPOINT
app.post('/api/suggest-segments', async (req, res) => {
  try {
    const { title, artist, lyrics, duration } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      // Default offline segment recommendations
      const totalSec = duration || 30;
      return res.json({
        segments: [
          {
            id: 'seg-1',
            title: 'Refrão Principal (15s)',
            start: 0,
            end: Math.min(15, totalSec),
            keyPhrase: lyrics[0]?.text || 'Início da música',
          },
          {
            id: 'seg-2',
            title: 'Vibe Intensa (20s)',
            start: Math.max(0, Math.floor(totalSec * 0.2)),
            end: Math.min(totalSec, Math.floor(totalSec * 0.2) + 20),
            keyPhrase: lyrics[Math.floor(lyrics.length * 0.3)]?.text || 'Desenvolvimento',
          },
          {
            id: 'seg-3',
            title: 'Clímax da Música (30s)',
            start: Math.max(0, Math.floor(totalSec * 0.4)),
            end: Math.min(totalSec, Math.floor(totalSec * 0.4) + 30),
            keyPhrase: lyrics[Math.floor(lyrics.length * 0.6)]?.text || 'Clímax',
          },
        ],
        offline: true,
      });
    }

    const lyricsText = lyrics.map((l: any) => `[${l.startTime}s - ${l.endTime}s] ${l.text}`).join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: `Recommend the 3 best short segments (from 15s to 30s) from "${title}" by "${artist}" for a TikTok lyric video. Analyze the rhythm and timestamps below to suggest catchy drops, intros, or chorus moments:\n${lyricsText}`,
      config: {
        systemInstruction: 'You are an AI music supervisor. Analyze the lyrical rhythm and propose 3 highly engaging segments for viral short videos. Return timestamps within the range of existing lyrics.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING, description: 'Short title like "Chorus drop" or "Emotional intro"' },
                  start: { type: Type.NUMBER, description: 'Suggested start time in seconds' },
                  end: { type: Type.NUMBER, description: 'Suggested end time in seconds' },
                  keyPhrase: { type: Type.STRING, description: 'The most powerful lyric phrase in this segment' },
                },
                required: ['id', 'title', 'start', 'end', 'keyPhrase'],
              },
            },
          },
          required: ['segments'],
        },
      },
    });

    const data = JSON.parse(response.text || '{}');
    res.json(data);
  } catch (error: any) {
    console.error('Error suggesting segments:', error);
    res.status(500).json({ error: error.message || 'Error suggestions' });
  }
});

// Setup Vite Dev server or production build
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
