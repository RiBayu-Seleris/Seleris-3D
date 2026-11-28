import type { ContentStatus } from '../content/types'
import { useT } from './useT'

const STYLES: Record<ContentStatus, string> = {
  verified: 'bg-[#e3f6ee] text-[#1b6b4a]',
  'needs-confirmation': 'bg-[#fff3df] text-[#8a5a12]',
  placeholder: 'bg-[#f2f4f6] text-[#5d6b78] border border-dashed border-[#b8c4ce]',
  roadmap: 'bg-[#e6f0fb] text-[#195279]',
}

export function StatusBadge({ status }: { status: ContentStatus }) {
  const t = useT()
  const label =
    status === 'verified'
      ? t('statusVerified')
      : status === 'needs-confirmation'
        ? t('statusNeedsConfirmation')
        : status === 'roadmap'
          ? t('statusRoadmap')
          : t('statusPlaceholder')
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase ${STYLES[status]}`}>
      {label}
    </span>
  )
}
