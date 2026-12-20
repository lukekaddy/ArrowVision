'use client'

import { useState } from 'react'
import { ArrowLeftRight, ClipboardList, LogOut } from 'lucide-react'
import { HOST_CLUB, ME } from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'

/**
 * One account, two hats. Host accounts flip between running and shooting;
 * archer accounts can add a club to become a host.
 */
export function AccountMenu() {
  const { accountType, role, switchView, signOut, setSignupIntent, setAuthStage } = useProto()
  const [open, setOpen] = useState(false)
  const initials = ME.name
    .split(' ')
    .map((p) => p[0])
    .join('')

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex size-10 items-center justify-center rounded-full border border-border bg-secondary text-[13px] font-bold text-foreground"
      >
        {initials}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-40 w-60 overflow-hidden rounded-2xl border border-border bg-popover shadow-xl"
        >
          <div className="border-b border-border px-3.5 py-3">
            <p className="text-[14px] font-semibold text-popover-foreground">{ME.name}</p>
            <p className="text-[12px] text-muted-foreground">
              {accountType === 'host' ? `Host · ${HOST_CLUB.name}` : 'Archer'}
            </p>
          </div>

          {accountType === 'host' ? (
            <MenuItem
              Icon={ArrowLeftRight}
              label={role === 'host' ? 'Switch to shooting' : 'Switch to hosting'}
              onClick={() => {
                setOpen(false)
                switchView(role === 'host' ? 'archer' : 'host')
              }}
            />
          ) : (
            <MenuItem
              Icon={ClipboardList}
              label="Start hosting tournaments"
              onClick={() => {
                setOpen(false)
                setSignupIntent('host')
                setAuthStage('signupClub')
              }}
            />
          )}
          <MenuItem
            Icon={LogOut}
            label="Log out"
            onClick={() => {
              setOpen(false)
              signOut()
            }}
          />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  Icon,
  label,
  onClick,
}: {
  Icon: typeof LogOut
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left text-[13px] font-semibold text-popover-foreground transition-colors hover:bg-secondary"
    >
      <Icon className="size-4 text-muted-foreground" />
      {label}
    </button>
  )
}
