'use client';

export async function downloadParticipationCertificate(participantName: string): Promise<void> {
  const cleanName = (participantName || 'Participant').trim();

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = '/images/certificate-template.jpg';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load certificate template'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 1024;
  canvas.height = img.naturalHeight || 723;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // Auto-fit font size so even long names fit cleanly inside the inner frame
  const maxWidth = canvas.width * 0.68;
  let fontSize = Math.round(canvas.height * 0.062); // ~45px on 723px height
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  while (fontSize > 22) {
    ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(cleanName).width <= maxWidth) break;
    fontSize -= 2;
  }

  const centerX = canvas.width / 2;
  const nameY = canvas.height * 0.448;

  // Subtle light backing halo so name stays ultra-crisp over the watermark
  ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(cleanName, centerX, nameY);

  // Crisp second pass without blur
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(cleanName, centerX, nameY);

  const safeFile = cleanName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Participant';
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `CTRL-ALT-ESCAPE-Certificate-${safeFile}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

