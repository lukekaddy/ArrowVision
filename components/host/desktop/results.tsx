'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { DIVISIONS, divisionById } from '@/lib/tournament'
import { FIELD, TOURNAMENTS, className as classLabel, fieldScore } from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { DivisionTabs } from '@/components/av/leaderboard'
import { PageHeader } from '@/components/host/desktop/desktop-frame'

const TOTAL = 42

export function Results() {
  const { arrowsPerTarget, maxTargetScore } = useProto()
  const t = TOURNAMENTS[0]
  const [division, setDivision] = useState(DIVISIONS[0].id)
  const [exported, setExported] = useState(false)

  const standings = useMemo(
    () =>
      FIELD.filter((a) => a.divisionId === division)
        .map((a) => ({ ...a, score: fieldScore(a.id, TOTAL, arrowsPerTarget) }))
        .sort((x, y) => y.score - x.score),
    [division, arrowsPerTarget],
  )
  const max = maxTargetScore * TOTAL

  const exportCsv = () => {
    const rows = [['Division', 'Rank', 'Archer', 'Club', 'Class', 'Score']]
    for (const d of DIVISIONS) {
      FIELD.filter((a) => a.divisionId === d.id)
        .map((a) => ({ a, score: fieldScore(a.id, TOTAL, arrowsPerTarget) }))
        .sort((x, y) => y.score - x.score)
        .forEach(({ a, score }, i) =>
          rows.push([d.name, String(i + 1), a.name, a.club, classLabel(a.classId), String(score)]),
        )
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'tomahawk-results.csv'
    link.click()
    URL.revokeObjectURL(url)
    setExported(true)
  }

  return (
    <div>
      <PageHeader
        eyebrow={t.name}
        title="Results"
        right={
          <button
            type="button"
            onClick={exportCsv}
            className="flex h-10 items-center gap-2 rounded-xl px-4 text-[13px] font-bold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            <Download className="size-4" />
            {exported ? 'Exported results.csv' : 'Export results'}
          </button>
        }
      />
      <div className="flex flex-col gap-5 px-6 py-5">
        <DivisionTabs value={division} onChange={setDivision} />

        <div className="grid grid-cols-3 gap-3">
          {standings.slice(0, 3).map((r, i) => (
            <div
              key={r.id}
              className="rounded-2xl border p-4"
              style={{
                borderColor: i === 0 ? 'color-mix(in oklch, var(--gold) 55%, transparent)' : 'var(--border)',
                backgroundColor: i === 0 ? 'color-mix(in oklch, var(--gold) 8%, var(--card))' : 'var(--card)',
              }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: i === 0 ? 'var(--gold)' : 'var(--muted-foreground)' }}>
                {['1st', '2nd', '3rd'][i]} · {divisionById(division).name}
              </p>
              <p className="mt-1 text-[17px] font-semibold text-foreground">{r.name}</p>
              <p className="text-[12px] text-muted-foreground">{r.club}</p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-foreground">
                {r.score}
                <span className="text-[13px] font-medium text-muted-foreground"> / {max}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="w-14 px-4 py-2.5">Rank</th>
                <th className="px-3 py-2.5">Archer</th>
                <th className="px-3 py-2.5">Club</th>
                <th className="px-3 py-2.5">Class</th>
                <th className="px-3 py-2.5 text-right">Avg / target</th>
                <th className="px-4 py-2.5 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((r, i) => (
                <tr key={r.id} className="border-b border-border/50 last:border-b-0">
                  <td className="px-4 py-2.5 font-mono font-bold" style={{ color: i < 3 ? 'var(--gold)' : 'var(--muted-foreground)' }}>
                    {i + 1}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-foreground">{r.name}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{r.club}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{classLabel(r.classId)}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-muted-foreground">
                    {(r.score / TOTAL).toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[15px] font-bold tabular-nums text-foreground">
                    {r.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
