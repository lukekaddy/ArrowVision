'use client'

import { useProto } from '@/hooks/use-prototype'
import { BackHeader } from '@/components/screen'
import { DivisionLeaderboard } from '@/components/av/leaderboard'

export function LeaderboardScreen() {
  const { setArcherStage } = useProto()
  return (
    <div className="flex h-full flex-col">
      <BackHeader
        eyebrow="Tomahawk Marked Yardage 3-D"
        title="Leaderboard"
        onBack={() => setArcherStage('home')}
        right={
          <span className="flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-secondary-foreground">
            <span className="size-1.5 animate-pulse rounded-full" style={{ backgroundColor: 'var(--destructive)' }} />
            Live
          </span>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <DivisionLeaderboard />
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Updates as groups finish each target.
        </p>
      </div>
    </div>
  )
}
