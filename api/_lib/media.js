// Photos and voice clips. What may be uploaded, and how big.
export const KINDS = {
  photo: ['image/jpeg', 'image/png', 'image/webp'], // a photo card, as it was taken
  strip: ['image/jpeg', 'image/png', 'image/webp'], // the four-frame photo booth strip
  reading: ['image/jpeg'], // them, while they read their personal note (shown to them after)
  voice: ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'], // their voice while recording a video
};
export const MAX_FILE = 4 * 1024 * 1024; // Vercel Functions take request bodies up to 4.5 MB
// stops uploads before the free database fills up (Neon free: 0.5 GB per project)
export const totalLimit = () => (Number(process.env.MEDIA_LIMIT_MB) || 350) * 1024 * 1024;

export const baseMime = (t) => String(t || '').split(';')[0].trim().toLowerCase();

export function publicMedia(m) {
  return {
    id: Number(m.id), userId: m.user_id, username: m.username, kind: m.kind, mime: m.mime,
    size: Number(m.size), durationMs: m.duration_ms == null ? null : Number(m.duration_ms), createdAt: m.created_at,
    url: `/api/admin/media-file?id=${m.id}`,
  };
}
