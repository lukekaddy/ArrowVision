'use client'

import { Camera, ClipboardList, User } from 'lucide-react'
import { useProto } from '@/hooks/use-prototype'
import { ArcherScreen } from '@/components/round/archer-screen'
import { ScoringScreen } from '@/components/round/scoring-screen'
import { CameraFlow } from '@/components/round/camera-flow'
import { EndOfRound } from '@/components/round/end-of-round'
import { cn } from '@/lib/utils'

/**
 * Routes the round. A scorekeeper is an archer first — they switch between
 * their own view and the card they keep, so the two never blur together.
 * Camera scoring is a third way to capture the same card, open to anyone in
 * the group because whoever mounts the tripod isn't necessarily the scorekeeper.
 */
export function RoundShell() {
  const { roundPhase, roundScreen, setRoundScreen, iAmScorekeeper } = useProto()

  if (roundPhase !== 'active') return <EndOfRound />

  if (!iAmScorekeeper) {
    return roundScreen === 'camera' ? <CameraFlow /> : <ArcherScreen />
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-hidden">
        {roundScreen === 'archer' && <ArcherScreen />}
        {roundScreen === 'scoring' && <ScoringScreen />}
        {roundScreen === 'camera' && <CameraFlow />}
      </div>

      {/* Only visible to someone holding both roles. */}
      <nav className="flex shrink-0 gap-1 border-t border-border bg-card px-2 py-1.5">
        {(
          [
            { id: 'archer' as const, label: 'My round', Icon: User },
            { id: 'scoring' as const, label: 'Scorecard', Icon: ClipboardList },
            { id: 'camera' as const, label: 'Camera', Icon: Camera },
          ]
        ).map(({ id, label, Icon }) => {
          const active = roundScreen === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setRoundScreen(id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
              style={{
                backgroundColor: active ? 'var(--secondary)' : 'transparent',
              }}
            >
              <Icon className="size-4" />
              {label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
