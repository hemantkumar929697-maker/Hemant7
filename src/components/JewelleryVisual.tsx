import { useState } from 'react';
import type { PlateSilhouette } from '../types';

interface JewelleryVisualProps {
  imageUrl: string;
  silhouette: PlateSilhouette;
  accentTone?: 'champagne' | 'platinum' | 'rose' | 'obsidian';
  alt: string;
  sku?: string;
  className?: string;
  viewMode?: 'primary' | 'blueprint' | 'hallmark';
  metalLabel?: string;
  purityLabel?: string;
  weightGrams?: number;
  hallmarkCode?: string;
  diamondCarats?: string;
}

const TONE_COLORS = {
  champagne: {
    metalLight: '#F3E3BE',
    metalMid: '#C6A467',
    metalDark: '#7C5D29',
    bgFrom: '#F7F3EB',
    bgTo: '#EAE1D2',
    ink: '#1C1915',
  },
  platinum: {
    metalLight: '#F4F6F8',
    metalMid: '#B9C0C9',
    metalDark: '#5B626D',
    bgFrom: '#F3F4F6',
    bgTo: '#E3E6EA',
    ink: '#15171A',
  },
  rose: {
    metalLight: '#F7E1DA',
    metalMid: '#C88D7B',
    metalDark: '#7D4B3D',
    bgFrom: '#F8F2EF',
    bgTo: '#ECE0DA',
    ink: '#1E1715',
  },
  obsidian: {
    metalLight: '#E8D3A8',
    metalMid: '#B89352',
    metalDark: '#6A4E22',
    bgFrom: '#161619',
    bgTo: '#0B0B0D',
    ink: '#FAF7F2',
  },
};

function renderSilhouetteSvg(silhouette: PlateSilhouette, tone: keyof typeof TONE_COLORS, isBlueprint: boolean) {
  const c = TONE_COLORS[tone];
  const strokeMain = isBlueprint ? '#C6A467' : c.metalDark;
  const fillMetal = isBlueprint ? 'none' : 'url(#metalGrad)';
  const fillGem = isBlueprint ? 'none' : 'url(#gemGrad)';

  return (
    <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="metalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c.metalLight} />
          <stop offset="50%" stopColor={c.metalMid} />
          <stop offset="100%" stopColor={c.metalDark} />
        </linearGradient>
        <linearGradient id="gemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#E6EEF5" />
          <stop offset="100%" stopColor="#B8C7D6" />
        </linearGradient>
        <radialGradient id="plinthShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={tone === 'obsidian' ? '#000000' : '#4A3E2A'} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {isBlueprint && (
        <g opacity="0.22" stroke="#C6A467" strokeWidth="0.6">
          <line x1="20" y1="120" x2="300" y2="120" strokeDasharray="3 3" />
          <line x1="160" y1="20" x2="160" y2="220" strokeDasharray="3 3" />
          <circle cx="160" cy="120" r="78" fill="none" strokeDasharray="2 4" />
        </g>
      )}

      {!isBlueprint && <ellipse cx="160" cy="192" rx="74" ry="12" fill="url(#plinthShadow)" />}

      {silhouette === 'solitaire-ring' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.3' : '1.1'}>
          <ellipse cx="160" cy="144" rx="54" ry="38" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="9" />
          <ellipse cx="160" cy="144" rx="50" ry="34" fill="none" stroke={c.metalLight} strokeWidth="1" opacity="0.6" />
          <polygon points="160,54 186,74 176,104 144,104 134,74" fill={fillGem} />
          <polygon points="160,62 178,76 171,97 149,97 142,76" fill="none" stroke={isBlueprint ? '#C6A467' : '#94A3B8'} strokeWidth="0.8" />
          <line x1="160" y1="54" x2="160" y2="62" />
          <line x1="186" y1="74" x2="178" y2="76" />
          <line x1="134" y1="74" x2="142" y2="76" />
          <circle cx="139" cy="99" r="3" fill={fillMetal} />
          <circle cx="181" cy="99" r="3" fill={fillMetal} />
        </g>
      )}

      {silhouette === 'eternity-band' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '0.9'}>
          <ellipse cx="160" cy="124" rx="58" ry="42" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="12" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x = 160 + Math.cos(rad) * 58;
            const y = 124 + Math.sin(rad) * 42;
            return <circle key={deg} cx={x} cy={y} r="4.5" fill={fillGem} />;
          })}
        </g>
      )}

      {silhouette === 'signet-ring' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '1'}>
          <path d="M108 130 C108 175, 212 175, 212 130 L198 92 L122 92 Z" fill={fillMetal} />
          <ellipse cx="160" cy="144" rx="38" ry="22" fill={tone === 'obsidian' ? '#0E0E10' : '#FAF7F2'} />
          <polygon points="134,74 186,74 196,90 186,106 134,106 124,90" fill={isBlueprint ? 'none' : '#18181B'} />
          <polygon points="138,78 182,78 190,90 182,102 138,102 130,90" fill="none" stroke={c.metalLight} strokeWidth="0.9" />
        </g>
      )}

      {(silhouette === 'collar-necklace' || silhouette === 'bridal-choker') && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.1' : '0.9'}>
          <path d="M74 68 C74 155, 246 155, 246 68" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="8" strokeLinecap="round" />
          {[-60, -45, -30, -15, 0, 15, 30, 45, 60].map((offset, idx) => {
            const x = 160 + offset * 1.3;
            const y = 138 - Math.abs(offset) * 0.48;
            const dropH = 18 - Math.abs(offset) * 0.16;
            return (
              <g key={idx}>
                <circle cx={x} cy={y} r="4" fill={fillGem} />
                <polygon points={`${x},${y + 6} ${x + 4.5},${y + 6 + dropH} ${x},${y + 10 + dropH} ${x - 4.5},${y + 6 + dropH}`} fill={fillGem} />
              </g>
            );
          })}
        </g>
      )}

      {silhouette === 'pendant-necklace' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.1' : '1'}>
          <path d="M98 44 L160 124 L222 44" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="2.4" />
          <circle cx="160" cy="144" r="24" fill={fillMetal} />
          <circle cx="160" cy="144" r="18" fill="none" stroke={c.metalLight} strokeWidth="0.9" />
          <polygon points="160,134 168,144 160,154 152,144" fill={fillGem} />
        </g>
      )}

      {silhouette === 'drop-earrings' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.1' : '0.9'}>
          {[120, 200].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="72" r="7" fill={fillGem} />
              <rect x={cx - 3.5} y="82" width="7" height="24" rx="2" fill={fillMetal} />
              <polygon points={`${cx},110 ${cx + 12},138 ${cx},152 ${cx - 12},138`} fill={fillGem} />
            </g>
          ))}
        </g>
      )}

      {silhouette === 'stud-earrings' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '0.9'}>
          {[116, 204].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="120" r="22" fill={fillMetal} />
              <polygon points={`${cx},100 ${cx + 18},114 ${cx + 11},136 ${cx - 11},136 ${cx - 18},114`} fill={fillGem} />
              <circle cx={cx} cy="119" r="9" fill="none" stroke={isBlueprint ? '#C6A467' : '#94A3B8'} strokeWidth="0.8" />
            </g>
          ))}
        </g>
      )}

      {silhouette === 'hoop-earrings' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '0.9'}>
          {[122, 198].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="120" r="34" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="8" />
              {[-20, 0, 20].map((dy, idx) => (
                <circle key={idx} cx={cx + (cx < 160 ? -34 : 34)} cy={120 + dy} r="2.6" fill={fillGem} />
              ))}
            </g>
          ))}
        </g>
      )}

      {silhouette === 'bangle-cuff' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '0.9'}>
          <ellipse cx="160" cy="122" rx="74" ry="44" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="14" />
          <ellipse cx="160" cy="122" rx="68" ry="38" fill="none" stroke={c.metalLight} strokeWidth="1" opacity="0.7" />
          <path d="M104 96 Q160 112 216 96" fill="none" stroke={c.metalDark} strokeWidth="0.8" opacity="0.5" />
        </g>
      )}

      {silhouette === 'tennis-bracelet' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.1' : '0.8'}>
          <ellipse cx="160" cy="122" rx="78" ry="38" fill="none" stroke={isBlueprint ? '#C6A467' : 'url(#metalGrad)'} strokeWidth="3" />
          {Array.from({ length: 18 }).map((_, i) => {
            const rad = ((i * 20) * Math.PI) / 180;
            const x = 160 + Math.cos(rad) * 78;
            const y = 122 + Math.sin(rad) * 38;
            return <rect key={i} x={x - 4} y={y - 4} width="8" height="8" rx="1.5" fill={fillGem} />;
          })}
        </g>
      )}

      {silhouette === 'chain-bracelet' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '1'}>
          {[92, 118, 144, 170, 196, 222].map((x, idx) => (
            <rect
              key={idx}
              x={x - 14}
              y={idx % 2 === 0 ? 106 : 112}
              width="32"
              height="20"
              rx="6"
              fill={fillMetal}
            />
          ))}
        </g>
      )}

      {silhouette === 'cufflinks' && (
        <g stroke={strokeMain} strokeWidth={isBlueprint ? '1.2' : '0.9'}>
          {[114, 206].map((cx) => (
            <g key={cx}>
              <rect x={cx - 26} y="94" width="52" height="52" rx="6" fill={fillMetal} />
              <rect x={cx - 18} y="102" width="36" height="36" rx="3" fill={isBlueprint ? 'none' : '#141417'} />
              <rect x={cx - 14} y="106" width="28" height="28" rx="2" fill="none" stroke={c.metalLight} strokeWidth="0.7" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function JewelleryVisual({
  imageUrl,
  silhouette,
  accentTone = 'champagne',
  alt,
  sku,
  className = '',
  viewMode = 'primary',
  metalLabel,
  purityLabel,
  weightGrams,
  hallmarkCode,
  diamondCarats,
}: JewelleryVisualProps) {
  const [imgError, setImgError] = useState(false);
  const isPhoto = imageUrl.startsWith('/src/assets/') || imageUrl.startsWith('http');
  const tone = TONE_COLORS[accentTone] || TONE_COLORS.champagne;

  if (viewMode === 'hallmark') {
    return (
      <div
        className={`relative w-full h-full flex flex-col justify-between p-6 bg-[#0B0B0D] text-[#FAF7F2] border border-[#27241E] ${className}`}
      >
        <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-[#C6A467]">
          <span>Atelier Dossier</span>
          <span className="font-mono">{sku || 'AUR-001'}</span>
        </div>
        <div className="my-auto py-4 space-y-3 border-y border-[#27241E]">
          <div className="flex justify-between text-xs">
            <span className="text-[#9E9587]">Metal & Purity</span>
            <span className="font-medium text-[#FAF7F2]">{metalLabel || '18K Gold'} · {purityLabel || '750 BIS'}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[#9E9587]">Gross Weight</span>
            <span className="font-mono tabular-nums">{weightGrams ? `${weightGrams.toFixed(1)} g` : '14.2 g'}</span>
          </div>
          {diamondCarats && (
            <div className="flex justify-between text-xs">
              <span className="text-[#9E9587]">Diamond Grade</span>
              <span className="font-mono tabular-nums">{diamondCarats}</span>
            </div>
          )}
          <div className="flex justify-between text-xs">
            <span className="text-[#9E9587]">Hallmark ID</span>
            <span className="font-mono text-[#C6A467]">{hallmarkCode || 'BIS-HUID-916'}</span>
          </div>
        </div>
        <div className="text-[11px] text-[#9E9587] flex items-center justify-between">
          <span>Demo Certification Record</span>
          <span>AURELIA LUXE</span>
        </div>
      </div>
    );
  }

  if (viewMode === 'blueprint') {
    return (
      <div
        className={`relative w-full h-full flex flex-col justify-between bg-[#101013] text-[#FAF7F2] overflow-hidden ${className}`}
      >
        <div className="px-4 pt-3 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase text-[#C6A467]">
          <span>Atelier Proportion Study</span>
          <span className="font-mono">{sku || 'CAD-SPEC'}</span>
        </div>
        <div className="flex-1 px-4">{renderSilhouetteSvg(silhouette, 'obsidian', true)}</div>
        <div className="px-4 pb-3 flex items-center justify-between text-[10px] text-[#9E9587] font-mono">
          <span>SCALE 1:1.4</span>
          <span>{metalLabel || 'FINE METAL'}</span>
        </div>
      </div>
    );
  }

  if (isPhoto && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(155deg, ${tone.bgFrom} 0%, ${tone.bgTo} 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <div className="w-[84%] h-[84%] flex items-center justify-center">
        {renderSilhouetteSvg(silhouette, accentTone, false)}
      </div>
      {sku && (
        <span
          className="absolute bottom-3 right-3 text-[10px] font-mono tracking-wider opacity-55"
          style={{ color: tone.ink }}
        >
          {sku}
        </span>
      )}
    </div>
  );
}
