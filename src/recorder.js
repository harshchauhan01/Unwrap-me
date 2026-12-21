export function pickMime() {
  const opts = [
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ];
  return opts.find((m) => window.MediaRecorder?.isTypeSupported?.(m)) ?? '';
}

// their voice alone (the microphone), while they record a video: small Opus clips
export function startVoiceRecorder(stream) {
  const opts = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];
  const mime = opts.find((m) => window.MediaRecorder?.isTypeSupported?.(m)) ?? '';
  const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 48_000 });
  const chunks = [];
  const started = performance.now();
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start(500);
  const type = (rec.mimeType || mime || 'audio/webm').split(';')[0];
  return {
    stop: () => new Promise((resolve) => {
      rec.onstop = () => resolve({ blob: new Blob(chunks, { type }), ms: Math.round(performance.now() - started) });
      rec.stop();
    }),
  };
}

export const extFor = (mime) => (mime.includes('mp4') ? 'mp4' : 'webm');

export function startRecorder(stream) {
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 12_000_000 } : {});
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start(250);
  const type = rec.mimeType || mime || 'video/webm';
  return {
    type,
    stop: () => new Promise((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type }));
      rec.stop();
    }),
  };
}
