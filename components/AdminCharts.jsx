'use client'

// components/AdminCharts.jsx
// Dependency-free SVG / CSS charts for the admin dashboard.
import { useId, useState } from 'react'

const compact = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
})

export const formatCompact = value => compact.format(Number(value || 0))

function niceMax(max) {
    if (!max || max <= 0) return 1
    const pow = 10 ** Math.floor(Math.log10(max))
    const n = max / pow
    const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
    return nice * pow
}

function smoothPath(points) {
    if (points.length === 0) return ''
    let d = `M${points[0][0]},${points[0][1]}`
    for (let i = 0; i < points.length - 1; i++) {
        const [x0, y0] = points[i]
        const [x1, y1] = points[i + 1]
        const cx = (x0 + x1) / 2
        d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`
    }
    return d
}

/* ---------- Area chart with hover tooltip ---------- */
export function AreaChart({
    data,
    color = '#06b6d4',
    format = v => v,
    height = 280,
}) {
    const gradientId = `grad${useId().replace(/:/g, '')}`
    const [hover, setHover] = useState(null)

    const W = 800
    const H = height
    const pad = { l: 46, r: 14, t: 14, b: 30 }
    const innerW = W - pad.l - pad.r

    if (!data.length) return null

    const max = niceMax(Math.max(...data.map(d => d.value), 0))
    const x = i => pad.l + (data.length === 1 ? 0.5 : i / (data.length - 1)) * innerW
    const y = v => pad.t + (1 - v / max) * (H - pad.t - pad.b)

    const points = data.map((d, i) => [x(i), y(d.value)])
    const line = smoothPath(points)
    const area = `${line} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`

    const ticks = [0, 0.25, 0.5, 0.75, 1]
    const step = Math.max(1, Math.ceil(data.length / 7))

    const onMove = e => {
        const rect = e.currentTarget.getBoundingClientRect()
        const relX = ((e.clientX - rect.left) / rect.width) * W
        const idx = Math.round(((relX - pad.l) / innerW) * (data.length - 1))
        setHover(Math.min(data.length - 1, Math.max(0, idx)))
    }

    return (
        <div dir="ltr" className="relative w-full select-none">
            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full"
                onMouseMove={onMove}
                onMouseLeave={() => setHover(null)}
                role="img"
                aria-label="Chart"
            >
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.35" />
                        <stop offset="100%" stopColor={color} stopOpacity="0.02" />
                    </linearGradient>
                </defs>

                {ticks.map(t => (
                    <g key={t}>
                        <line
                            x1={pad.l}
                            x2={W - pad.r}
                            y1={y(max * t)}
                            y2={y(max * t)}
                            stroke="#e2e8f0"
                            strokeDasharray={t === 0 ? '0' : '4 4'}
                        />
                        <text x={pad.l - 8} y={y(max * t) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">
                            {formatCompact(max * t)}
                        </text>
                    </g>
                ))}

                <path d={area} fill={`url(#${gradientId})`} />
                <path d={line} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />

                {data.map((d, i) =>
                    i % step === 0 ? (
                        <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#94a3b8">
                            {d.label}
                        </text>
                    ) : null
                )}

                {hover !== null && (
                    <g>
                        <line
                            x1={x(hover)}
                            x2={x(hover)}
                            y1={pad.t}
                            y2={H - pad.b}
                            stroke={color}
                            strokeOpacity="0.4"
                            strokeDasharray="4 4"
                        />
                        <circle cx={x(hover)} cy={y(data[hover].value)} r="6" fill="#fff" stroke={color} strokeWidth="3" />
                    </g>
                )}
            </svg>

            {hover !== null && (
                <div
                    className="pointer-events-none absolute top-2 -translate-x-1/2 rounded-xl bg-[#030a12] px-3 py-2 text-center text-xs text-white shadow-xl"
                    style={{ left: `${(x(hover) / W) * 100}%` }}
                >
                    <p className="text-slate-400">{data[hover].full || data[hover].label}</p>
                    <p className="mt-0.5 text-sm font-bold">{format(data[hover].value)}</p>
                </div>
            )}
        </div>
    )
}

/* ---------- Donut ---------- */
export function Donut({ segments, center }) {
    const total = segments.reduce((sum, s) => sum + s.value, 0)
    const r = 40
    const circumference = 2 * Math.PI * r
    let offset = 0

    return (
        <div className="flex flex-wrap items-center gap-6">
            <div className="relative h-40 w-40 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
                    {total > 0 &&
                        segments.map(s => {
                            const length = (s.value / total) * circumference
                            const circle = (
                                <circle
                                    key={s.label}
                                    cx="50"
                                    cy="50"
                                    r={r}
                                    fill="none"
                                    stroke={s.color}
                                    strokeWidth="14"
                                    strokeDasharray={`${length} ${circumference - length}`}
                                    strokeDashoffset={-offset}
                                />
                            )
                            offset += length
                            return circle
                        })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-slate-900">{center?.value ?? total}</span>
                    <span className="text-[11px] text-slate-500">{center?.label}</span>
                </div>
            </div>

            <ul className="min-w-[140px] flex-1 space-y-2.5 text-sm">
                {segments.map(s => (
                    <li key={s.label} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-slate-600">
                            <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                            {s.label}
                        </span>
                        <span className="font-bold text-slate-900">
                            {s.value}
                            <span className="ms-1 text-xs font-normal text-slate-400">
                                ({total ? Math.round((s.value / total) * 100) : 0}%)
                            </span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

/* ---------- Sparkline ---------- */
export function Sparkline({ values, color = '#06b6d4' }) {
    if (!values.length) return null
    const max = Math.max(...values, 1)
    const W = 100
    const H = 30
    const pts = values.map((v, i) => [
        values.length === 1 ? W / 2 : (i / (values.length - 1)) * W,
        H - 3 - (v / max) * (H - 6),
    ])

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-full" preserveAspectRatio="none" aria-hidden="true">
            <path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
    )
}

/* ---------- Column bars ---------- */
export function BarColumns({ items, format = v => v }) {
    const max = Math.max(...items.map(i => i.value), 1)
    const best = items.reduce((b, i) => (i.value > b.value ? i : b), items[0])

    return (
        <div className="flex h-48 items-end gap-2 sm:gap-3">
            {items.map(item => {
                const isBest = item.value > 0 && item === best
                return (
                    <div key={item.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                        <span className="text-[11px] font-semibold text-slate-500 opacity-0 transition group-hover:opacity-100">
                            {format(item.value)}
                        </span>
                        <div
                            className={`w-full rounded-t-xl transition-all duration-500 ${
                                isBest ? 'bg-gradient-to-t from-cyan-600 to-cyan-400' : 'bg-slate-200 group-hover:bg-cyan-200'
                            }`}
                            style={{ height: `${Math.max((item.value / max) * 100, item.value > 0 ? 4 : 1)}%` }}
                        />
                        <span className={`text-[11px] ${isBest ? 'font-bold text-cyan-700' : 'text-slate-500'}`}>
                            {item.label}
                        </span>
                    </div>
                )
            })}
        </div>
    )
}

/* ---------- 24h heat strip ---------- */
export function HourHeat({ counts }) {
    const max = Math.max(...counts, 1)

    return (
        <div dir="ltr">
            <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-24" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
                {counts.map((count, hour) => (
                    <div
                        key={hour}
                        title={`${String(hour).padStart(2, '0')}:00 - ${count} طلب`}
                        className="aspect-square rounded-md sm:rounded-lg"
                        style={{
                            background: count === 0 ? '#f1f5f9' : `rgba(6, 182, 212, ${0.2 + (count / max) * 0.8})`,
                        }}
                    />
                ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                <span>12 ص</span>
                <span>6 ص</span>
                <span>12 م</span>
                <span>6 م</span>
                <span>11 م</span>
            </div>
        </div>
    )
}
