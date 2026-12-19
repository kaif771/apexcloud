export function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `$${amount}`;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function createGiftIllustrationDataUri(
  title: string,
  accentColor: string,
  secondaryColor: string,
): string {
  const label = title.slice(0, 18).replace(/[<>&'"]/g, '');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0B132B"/>
          <stop offset="60%" stop-color="#101C3B"/>
          <stop offset="100%" stop-color="#060B19"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="480" height="300" fill="url(#bg)"/>
      <circle cx="240" cy="135" r="120" fill="url(#glow)"/>
      <circle cx="95" cy="52" r="1.5" fill="#FBF4E4" fill-opacity="0.6"/>
      <circle cx="388" cy="70" r="2" fill="#E5C17B" fill-opacity="0.7"/>
      <circle cx="410" cy="215" r="1.5" fill="#FBF4E4" fill-opacity="0.5"/>
      <circle cx="72" cy="230" r="2" fill="#E5C17B" fill-opacity="0.45"/>
      <g transform="translate(192, 76)">
        <rect x="0" y="34" width="96" height="78" rx="10" fill="#17274E" stroke="${accentColor}" stroke-opacity="0.55" stroke-width="2"/>
        <rect x="-6" y="20" width="108" height="22" rx="6" fill="#1E3160" stroke="${accentColor}" stroke-opacity="0.75" stroke-width="2"/>
        <rect x="42" y="20" width="12" height="92" fill="${secondaryColor}" fill-opacity="0.88"/>
        <rect x="0" y="64" width="96" height="10" fill="${secondaryColor}" fill-opacity="0.75"/>
        <path d="M48 20 C34 2, 16 10, 26 20 Z" fill="none" stroke="${accentColor}" stroke-width="2.5"/>
        <path d="M48 20 C62 2, 80 10, 70 20 Z" fill="none" stroke="${accentColor}" stroke-width="2.5"/>
      </g>
      <text x="240" y="246" text-anchor="middle" fill="#FBF4E4" fill-opacity="0.82" font-family="Georgia, serif" font-size="16" letter-spacing="0.5">${label}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
