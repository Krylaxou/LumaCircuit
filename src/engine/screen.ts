import type { RGB } from "./color";

const NO_SIGNAL: RGB = { r: 12, g: 16, b: 24 };

const canvases=new Map<string,CanvasRenderingContext2D>()
function getFrame(video: HTMLVideoElement, width: number, height: number) {
  if (!video.videoWidth || !video.videoHeight) return null;
  const key=width+'x'+height
  let ctx=canvases.get(key)
  if(!ctx){const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const c=canvas.getContext("2d",{willReadFrequently:true});if(!c)return null;ctx=c;canvases.set(key,c)}
  ctx.drawImage(video, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

export function sampleAverageColor(video: HTMLVideoElement): RGB | null {
  const pixels = getFrame(video, 32, 18);
  if (!pixels) return null;
  let r = 0, g = 0, b = 0, count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] + pixels[i + 1] + pixels[i + 2] < 18) continue;
    r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2]; count++;
  }
  return count ? { r: r / count, g: g / count, b: b / count } : NO_SIGNAL;
}

/** Maps each virtual key to the matching normalized region of the captured frame. */
export function sampleKeyboardColors(video: HTMLVideoElement, rowLengths: number[][][],span:number,width=240,height=120): RGB[][] | null {
  const pixels = getFrame(video, width, height);
  if (!pixels) return null;
  return rowLengths.map((keys, rowIndex) => {
    const y0 = Math.floor(rowIndex * height / rowLengths.length);
    const y1 = Math.max(y0 + 1, Math.floor((rowIndex + 1) * height / rowLengths.length));
    return keys.map(([left,w]) => {
      const x0 = Math.floor(left * width / span);
      const x1 = Math.max(x0 + 1, Math.floor((left+w) * width / span));
      let r = 0, g = 0, b = 0, count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * width + x) * 4;
          r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2]; count++;
        }
      }
      return count ? { r: r / count, g: g / count, b: b / count } : NO_SIGNAL;
    });
  });
}
