import { LyricLine, Project } from '../types';

/**
 * Helper to format seconds into mm:ss.d format
 */
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const d = Math.floor((seconds % 1) * 10);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${d}`;
}

/**
 * Minimal movie grain effect generator on canvas context
 */
export function drawGrain(ctx: CanvasRenderingContext2D, width: number, height: number, intensity: number = 0.08) {
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - 0.5) * intensity * 255;
    data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    data[i + 3] = noise > 0 ? noise * 0.4 : 0; // Alpha of noise
  }
  // Create temporary canvas to blend
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const tempCtx = tempCanvas.getContext('2d')!;
  tempCtx.putImageData(imgData, 0, 0);
  
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(tempCanvas, 0, 0);
  ctx.restore();
}

/**
 * Render standard canvas vertical frame (1080 x 1920)
 * We can reuse this function both for the Live Player (scaled down) and the Exporting Renderer (full size)
 */
export function renderCanvasFrame({
  ctx,
  width,
  height,
  currentTime,
  project,
  backgroundImage,
}: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  currentTime: number;
  project: Project;
  backgroundImage?: HTMLImageElement | null;
}) {
  const scale = width / 1080; // proportional scale
  const cfg = project.config;
  const idy = project.identity;

  // 1. Draw Background
  ctx.fillStyle = '#050505'; // dark off-black
  ctx.fillRect(0, 0, width, height);

  if (cfg.backgroundType === 'dark-gradient') {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#101216');
    gradient.addColorStop(1, '#050506');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  } else if (cfg.backgroundType === 'photo' && backgroundImage) {
    ctx.save();
    // Blur & Dim
    if (cfg.backgroundBlur > 0) {
      ctx.filter = `blur(${cfg.backgroundBlur * scale}px) saturate(${cfg.backgroundSaturation}%)`;
    } else {
      ctx.filter = `saturate(${cfg.backgroundSaturation}%)`;
    }
    
    // Draw centered cover or photo
    const imgRatio = backgroundImage.width / backgroundImage.height;
    const canvasRatio = width / height;
    let dw, dh, dx, dy;
    if (imgRatio > canvasRatio) {
      dh = height;
      dw = height * imgRatio;
      dx = (width - dw) / 2;
      dy = 0;
    } else {
      dw = width;
      dh = width / imgRatio;
      dx = 0;
      dy = (height - dh) / 2;
    }
    ctx.drawImage(backgroundImage, dx, dy, dw, dh);
    ctx.restore();

    // Dim Overlay
    if (cfg.backgroundDim > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${cfg.backgroundDim / 100})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Draw safe area border lines if safeArea is enabled
  if (cfg.safeArea) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1 * scale;
    ctx.setLineDash([5 * scale, 5 * scale]);
    const marginX = 80 * scale;
    const marginY = 150 * scale;
    ctx.strokeRect(marginX, marginY, width - marginX * 2, height - marginY * 2);
    ctx.setLineDash([]);
  }

  // Draw Grain if enabled
  if (cfg.backgroundGrain) {
    // We add a subtle grain overlay depending on time to make it dynamic
    const grainIntensity = 0.05 + (Math.sin(currentTime * 100) * 0.01);
    drawGrain(ctx, width, height, grainIntensity);
  }

  // 2. Identify Current Lyric Line
  const currentLine = project.lyrics.find(
    (l) => currentTime >= l.startTime && currentTime <= l.endTime
  );

  // 3. Render Lyric text
  if (currentLine) {
    ctx.save();
    ctx.textAlign = cfg.alignment;
    ctx.textBaseline = 'middle';

    // Parse Font styling
    let styleStr = cfg.fontStyle === 'italic' ? 'italic ' : '';
    let weightStr = cfg.fontWeight === '300' ? '300 ' : cfg.fontWeight === '600' ? '600 ' : cfg.fontWeight === '800' ? '800 ' : '400 ';
    let baseFontSize = cfg.fontSize * scale;
    ctx.font = `${styleStr}${weightStr}${baseFontSize}px ${cfg.fontFamily || 'sans-serif'}`;

    // Text position
    let x = width / 2;
    if (cfg.alignment === 'left') {
      x = 100 * scale;
    } else if (cfg.alignment === 'right') {
      x = width - 100 * scale;
    }
    const y = (cfg.positionY / 100) * height;

    const lineText = cfg.allCaps ? currentLine.text.toUpperCase() : currentLine.text;
    const words = lineText.split(' ');

    // Calculate word bounding boxes for highlighting or word-by-word animation
    ctx.fillStyle = cfg.color;
    ctx.globalAlpha = cfg.opacity;

    // Apply Animations
    let lineOpacity = 1;
    let yOffset = 0;
    let scaleFactor = 1;

    const lineDuration = currentLine.endTime - currentLine.startTime;
    const elapsed = currentTime - currentLine.startTime;

    if (cfg.animationPreset === 'fade') {
      const fadeInterval = 0.3; // seconds
      if (elapsed < fadeInterval) {
        lineOpacity = elapsed / fadeInterval;
      } else if (currentLine.endTime - currentTime < fadeInterval) {
        lineOpacity = (currentLine.endTime - currentTime) / fadeInterval;
      }
    } else if (cfg.animationPreset === 'scale') {
      const scaleInterval = 0.4;
      if (elapsed < scaleInterval) {
        scaleFactor = 0.95 + (elapsed / scaleInterval) * 0.05;
        lineOpacity = elapsed / scaleInterval;
      }
    } else if (cfg.animationPreset === 'slide') {
      const slideInterval = 0.3;
      if (elapsed < slideInterval) {
        yOffset = (20 * scale) * (1 - elapsed / slideInterval);
        lineOpacity = elapsed / slideInterval;
      }
    }

    ctx.globalAlpha = cfg.opacity * lineOpacity;

    // Word highlighting / spacing calculation
    const spaceWidth = ctx.measureText(' ').width;
    let totalWidth = 0;
    const wordWidths = words.map((w) => ctx.measureText(w).width);
    totalWidth = wordWidths.reduce((sum, w) => sum + w, 0) + spaceWidth * (words.length - 1);

    // Multiline helper if text exceeds safe margins
    const maxTextWidth = width - 200 * scale;
    if (totalWidth > maxTextWidth && words.length > 2) {
      // Split line into two parts for cleaner layout
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(' ');
      const line2 = words.slice(mid).join(' ');
      
      const drawTextLine = (txt: string, yPos: number) => {
        ctx.fillStyle = cfg.color;
        
        // Highlight logic for line parts
        const parts = txt.split(' ');
        let startX = x;
        if (cfg.alignment === 'center') {
          startX = x - ctx.measureText(txt).width / 2;
        } else if (cfg.alignment === 'right') {
          startX = x - ctx.measureText(txt).width;
        }

        parts.forEach((w) => {
          const isHighlighted = cfg.highlightWordsEnabled && 
            currentLine.highlightedWords?.some(h => 
              w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").includes(h.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,""))
            );

          ctx.save();
          if (isHighlighted) {
            ctx.fillStyle = cfg.highlightColor;
            if (cfg.highlightStyle === 'bold') {
              ctx.font = `italic 800 ${baseFontSize * 1.1}px ${cfg.fontFamily || 'sans-serif'}`;
            } else if (cfg.highlightStyle === 'italic') {
              ctx.font = `italic ${ctx.font}`;
            } else if (cfg.highlightStyle === 'size') {
              ctx.font = `${baseFontSize * 1.25}px ${cfg.fontFamily || 'sans-serif'}`;
            }
          }
          ctx.fillText(w, startX, yPos);
          
          if (isHighlighted && cfg.highlightStyle === 'underline') {
            const wWidth = ctx.measureText(w).width;
            ctx.strokeStyle = cfg.highlightColor;
            ctx.lineWidth = 2 * scale;
            ctx.beginPath();
            ctx.moveTo(startX, yPos + baseFontSize * 0.6);
            ctx.lineTo(startX + wWidth, yPos + baseFontSize * 0.6);
            ctx.stroke();
          }
          
          ctx.restore();
          startX += ctx.measureText(w).width + spaceWidth;
        });
      };

      const lineSpacing = baseFontSize * (cfg.lineHeight || 1.4);
      drawTextLine(line1, y + yOffset - lineSpacing / 2);
      drawTextLine(line2, y + yOffset + lineSpacing / 2);
    } else {
      // Single line drawing
      let startX = x;
      if (cfg.alignment === 'center') {
        startX = x - totalWidth / 2;
      } else if (cfg.alignment === 'right') {
        startX = x - totalWidth;
      }

      words.forEach((w, idx) => {
        const isHighlighted = cfg.highlightWordsEnabled && 
          currentLine.highlightedWords?.some(h => 
            w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").includes(h.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,""))
          );

        // Word-by-word fade in animation option
        let wordAlpha = 1;
        if (cfg.animationPreset === 'word-by-word') {
          const wordInterval = lineDuration / words.length;
          const wordStart = idx * wordInterval;
          const wordElapsed = elapsed - wordStart;
          if (wordElapsed < 0) {
            wordAlpha = 0.2; // dim future words
          } else if (wordElapsed < 0.2) {
            wordAlpha = 0.2 + (wordElapsed / 0.2) * 0.8;
          }
        }

        ctx.save();
        ctx.globalAlpha = cfg.opacity * lineOpacity * wordAlpha;

        if (isHighlighted) {
          ctx.fillStyle = cfg.highlightColor;
          if (cfg.highlightStyle === 'bold') {
            ctx.font = `800 ${baseFontSize * 1.1}px ${cfg.fontFamily || 'sans-serif'}`;
          } else if (cfg.highlightStyle === 'italic') {
            ctx.font = `italic ${ctx.font}`;
          } else if (cfg.highlightStyle === 'size') {
            ctx.font = `${baseFontSize * 1.2}px ${cfg.fontFamily || 'sans-serif'}`;
          }
        }

        // Apply scale effect matrix
        if (scaleFactor !== 1) {
          ctx.translate(startX + wordWidths[idx] / 2, y + yOffset);
          ctx.scale(scaleFactor, scaleFactor);
          ctx.fillText(w, -wordWidths[idx] / 2, 0);
        } else {
          ctx.fillText(w, startX, y + yOffset);
        }

        // Underline highlight detail
        if (isHighlighted && cfg.highlightStyle === 'underline') {
          const wWidth = ctx.measureText(w).width;
          ctx.strokeStyle = cfg.highlightColor;
          ctx.lineWidth = 2 * scale;
          ctx.beginPath();
          ctx.moveTo(startX, y + yOffset + baseFontSize * 0.6);
          ctx.lineTo(startX + wWidth, y + yOffset + baseFontSize * 0.6);
          ctx.stroke();
        }

        ctx.restore();
        startX += wordWidths[idx] + spaceWidth;
      });
    }

    ctx.restore();
  }

  // 4. Render Decorative Element (Centered relative to coordinates)
  if (cfg.decorativeElement !== 'none') {
    ctx.save();
    ctx.fillStyle = cfg.color;
    ctx.strokeStyle = cfg.color;
    ctx.globalAlpha = cfg.opacity * 0.6; // subtle aesthetic opac
    ctx.lineWidth = 2 * scale;

    const decorY = (cfg.positionY / 100) * height + 100 * scale; // draw below lyrics
    const decorX = width / 2;

    const size = 16 * scale;

    if (cfg.decorativeElement === 'star-filled') {
      drawStar(ctx, decorX, decorY, 5, size, size / 2, true);
    } else if (cfg.decorativeElement === 'star-outline') {
      drawStar(ctx, decorX, decorY, 5, size, size / 2, false);
    } else if (cfg.decorativeElement === 'sparkle-filled') {
      drawSparkle(ctx, decorX, decorY, size, true);
    } else if (cfg.decorativeElement === 'sparkle-outline') {
      drawSparkle(ctx, decorX, decorY, size, false);
    } else if (cfg.decorativeElement === 'dot') {
      ctx.beginPath();
      ctx.arc(decorX, decorY, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.decorativeElement === 'circle') {
      ctx.beginPath();
      ctx.arc(decorX, decorY, 6 * scale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cfg.decorativeElement === 'line') {
      ctx.beginPath();
      ctx.moveTo(decorX - 40 * scale, decorY);
      ctx.lineTo(decorX + 40 * scale, decorY);
      ctx.stroke();
    } else if (cfg.decorativeElement === 'custom' && cfg.decorativeCustomSymbol) {
      ctx.font = `${18 * scale}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.decorativeCustomSymbol, decorX, decorY);
    }

    ctx.restore();
  }

  // 5. Render Profile Identity Watermark
  if (idy.show && idy.username) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = idy.opacity;
    ctx.fillStyle = cfg.color;

    const idyFontSize = (idy.size || 20) * scale;
    ctx.font = `${idyFontSize}px ${idy.fontFamily || cfg.fontFamily || 'sans-serif'}`;

    const idyY = idy.position === 'top' ? 100 * scale : height - 100 * scale;
    const idyX = width / 2;

    const watermarkText = `♪ ${idy.username}`;
    ctx.fillText(watermarkText, idyX, idyY);
    ctx.restore();
  }
}

/**
 * Canvas drawing helpers
 */
function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number, fill: boolean) {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  let step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  if (fill) {
    ctx.fill();
  } else {
    ctx.stroke();
  }
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: boolean) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  if (fill) {
    ctx.fill();
  } else {
    ctx.stroke();
  }
}

/**
 * High-quality client-side MP4 / WebM exporter using Canvas Capture + Web Audio API
 */
export async function exportVideoFile({
  project,
  audioBlob,
  backgroundImage,
  onProgress,
}: {
  project: Project;
  audioBlob: Blob | null;
  backgroundImage: HTMLImageElement | null;
  onProgress: (p: number) => void;
}): Promise<Blob> {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Create a hidden high-res canvas (1080 x 1920)
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 1080;
      exportCanvas.height = 1920;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) throw new Error('Could not create Canvas 2D context');

      const duration = project.selectedEnd - project.selectedStart;
      const fps = 30;
      const totalFrames = Math.floor(duration * fps);
      let currentFrame = 0;

      // 2. Setup audio capture if blob is present
      const audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      let audioTrack: MediaStreamTrack | null = null;

      if (audioBlob) {
        const audioBuffer = await audioBlob.arrayBuffer();
        const decodedBuffer = await audioCtx.decodeAudioData(audioBuffer);
        const sourceNode = audioCtx.createBufferSource();
        sourceNode.buffer = decodedBuffer;
        sourceNode.connect(dest);
        
        // Offset starting segment
        sourceNode.start(0, project.selectedStart, duration);
        audioTrack = dest.stream.getAudioTracks()[0];
      }

      // 3. Create canvas stream and merge audio
      const canvasStream = exportCanvas.captureStream(fps);
      const combinedStream = new MediaStream();
      canvasStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));
      if (audioTrack) {
        combinedStream.addTrack(audioTrack);
      }

      // 4. Setup MediaRecorder
      const options = { mimeType: 'video/webm;codecs=vp9,opus' };
      let finalMime = 'video/webm';
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(combinedStream, options);
      } catch (e) {
        // Fallback for Safari/unsupported formats
        recorder = new MediaRecorder(combinedStream, { mimeType: 'video/mp4' });
        finalMime = 'video/mp4';
      }

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalBlob = new Blob(chunks, { type: finalMime });
        audioCtx.close();
        resolve(finalBlob);
      };

      // Start recording
      recorder.start();

      // Start audio playback nodes
      audioCtx.resume();

      // 5. High speed render frame-by-frame loop
      const renderNextFrame = () => {
        if (currentFrame >= totalFrames) {
          recorder.stop();
          return;
        }

        const relativeTime = project.selectedStart + (currentFrame / fps);
        renderCanvasFrame({
          ctx,
          width: 1080,
          height: 1920,
          currentTime: relativeTime,
          project,
          backgroundImage,
        });

        currentFrame++;
        onProgress(Math.floor((currentFrame / totalFrames) * 100));

        // Use requestAnimationFrame or setTimeout to let frames encode smoothly
        setTimeout(renderNextFrame, 1000 / fps);
      };

      renderNextFrame();
    } catch (e) {
      reject(e);
    }
  });
}
