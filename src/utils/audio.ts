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

    return mono;
  } finally {
    await ctx.close().catch(() => {});
  }
}
