import type { ReactNode } from 'react'

/**
 * The device mockup every archer/scorekeeper screen renders inside. Kept in one
 * place so all mobile screens share identical bezel + safe-area behaviour.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto flex h-[780px] w-full max-w-[390px] flex-col overflow-hidden rounded-[2.75rem] border-[6px] border-neutral-800 bg-background shadow-2xl ring-1 ring-white/10">
      {children}
    </div>
  )
}
