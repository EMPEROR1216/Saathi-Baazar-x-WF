export function trimSilence(
  mono: Float32Array,
  sampleRate = 16000,
  threshold = 0.015,
  paddingSeconds = 0.2
): Float32Array {
  const len = mono.length;
  if (len === 0) return mono;

  const frameSize = Math.max(1, Math.round(sampleRate * 0.01)); // 10ms frames
  let firstActive = -1;
  let lastActive = -1;

  for (let start = 0; start < len; start += frameSize) {
    const end = Math.min(len, start + frameSize);
    let framePeak = 0;
    for (let i = start; i < end; i += 1) {
      const abs = Math.abs(mono[i]);
      if (abs > framePeak) framePeak = abs;
    }
    if (framePeak >= threshold) {
      if (firstActive === -1) firstActive = start;
      lastActive = end;
    }
  }

  if (firstActive === -1 || lastActive === -1) {
    return mono;
  }

  const padSamples = Math.round(sampleRate * paddingSeconds);
  const sliceStart = Math.max(0, firstActive - padSamples);
  const sliceEnd = Math.min(len, lastActive + padSamples);
  return mono.slice(sliceStart, sliceEnd);
}

export async function decodeAudioTo16kMono(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate: 16000 });
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const len = audioBuffer.length;
    const mono = new Float32Array(len);

    if (audioBuffer.numberOfChannels === 1) {
      mono.set(audioBuffer.getChannelData(0));
    } else {
      const channels = audioBuffer.numberOfChannels;
      for (let ch = 0; ch < channels; ch += 1) {
        const data = audioBuffer.getChannelData(ch);
        for (let i = 0; i < len; i += 1) {
          mono[i] += data[i] / channels;
        }
      }
    }

    // Peak-normalize quiet headset recordings so Whisper hears every syllable clearly.
    let maxAbs = 0;
    for (let i = 0; i < len; i += 1) {
      const abs = Math.abs(mono[i]);
      if (abs > maxAbs) maxAbs = abs;
    }
    if (maxAbs > 0.005 && maxAbs < 0.85) {
      const gain = Math.min(8, 0.88 / maxAbs);
      for (let i = 0; i < len; i += 1) {
        mono[i] = Math.max(-1, Math.min(1, mono[i] * gain));
      }
    }

    return trimSilence(mono, 16000);
  } finally {
    await ctx.close().catch(() => {});
  }
}
