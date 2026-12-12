/** Láminas botánicas en trazo de un color, dibujadas para Sumar. Decorativas. */
const HOJAS = [
  'M70 236 C50 220 46 196 56 176 C72 190 78 214 70 236 Z',
  'M80 226 C104 230 124 220 134 200 C112 196 92 206 80 226 Z',
  'M120 186 C100 168 98 142 110 124 C124 140 128 164 120 186 Z',
  'M132 174 C156 178 178 168 188 148 C166 144 146 154 132 174 Z',
  'M172 134 C154 114 154 90 166 72 C180 88 182 112 172 134 Z',
  'M186 120 C210 122 230 110 238 90 C216 88 198 100 186 120 Z',
  'M226 82 C214 64 216 44 228 30 C238 46 238 66 226 82 Z',
]

const props = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function Lamina({ tipo = 'rama', className, dibujar = false }: { tipo?: 'espiga' | 'rama' | 'flor'; className?: string; dibujar?: boolean }) {
  const t = dibujar ? 'trazo dibujar' : 'trazo'
  return (
    <div className={className} aria-hidden="true" style={{ color: 'var(--lav)' }}>
      {tipo === 'espiga' && (
        <svg viewBox="0 0 200 400" {...props} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <path className={t} d="M100 395 C98 300 102 200 100 40" />
          {[60, 80, 100, 120, 140, 160, 180].map((y) => (
            <g key={y}>
              <ellipse className={t} cx={92} cy={y} rx={7} ry={11} transform={`rotate(-25 92 ${y})`} />
              <ellipse className={t} cx={108} cy={y + 8} rx={7} ry={11} transform={`rotate(25 108 ${y + 8})`} />
            </g>
          ))}
          <path className={t} d="M100 260 C80 250 55 255 40 275 C60 280 85 275 100 260 Z" />
          <path className={t} d="M100 300 C122 288 148 292 162 312 C140 318 116 312 100 300 Z" />
        </svg>
      )}
      {tipo === 'rama' && (
        <svg viewBox="0 0 300 300" {...props} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <path className={t} d="M20 290 C80 220 150 160 280 30" />
          {HOJAS.map((d) => (
            <path key={d} className={t} d={d} />
          ))}
        </svg>
      )}
      {tipo === 'flor' && (
        <svg viewBox="0 0 240 240" {...props} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <circle className={t} cx={120} cy={120} r={14} />
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} className={t} transform={`rotate(${a} 120 120)`} d="M120 106 C100 80 104 46 120 30 C136 46 140 80 120 106 Z M120 100 L120 44" />
          ))}
          <path className={t} d="M120 134 C118 170 124 200 120 236" />
          <path className={t} d="M121 190 C140 176 162 178 176 192 C158 202 138 200 121 190 Z" />
        </svg>
      )}
    </div>
  )
}
