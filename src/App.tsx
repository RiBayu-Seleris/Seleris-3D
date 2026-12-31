import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { supportsWebGL2 } from './lib/webgl'
import { watchReducedMotion } from './lib/motion'
import { useExperience } from './state/experience'
import { useLoading } from './state/loading'
import { navigation } from './state/navigation'
import { AssistantDialog } from './ui/AssistantDialog'
import { ContextLostNotice } from './ui/ContextLostNotice'
import { RotateGate } from './ui/RotateGate'
import { ControlsHint } from './ui/ControlsHint'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { FadeVeil } from './ui/FadeVeil'
import { FallbackExperience } from './ui/FallbackExperience'
import { FinaleOverlay } from './ui/FinaleOverlay'
import { HoverTooltip } from './ui/HoverTooltip'
import { Hud } from './ui/Hud'
import { IntroOverlay } from './ui/IntroOverlay'
import { Joystick } from './ui/Joystick'
import { KeyboardShortcuts } from './ui/KeyboardShortcuts'
import { SwipeGuard } from './ui/SwipeGuard'
import { LoadingScreen } from './ui/LoadingScreen'
import { IS_HQ } from './lib/variant'
import { HQMap } from './ui/HQMap'
import { MuseumMap } from './ui/MuseumMap'
import { NearbyCard } from './ui/NearbyCard'
import { StationPanel } from './ui/StationPanel'
import { TimelinePanel } from './ui/TimelinePanel'
import { TopBar } from './ui/TopBar'
import { PresenceBadge } from './ui/PresenceBadge'
import { REALTIME_URL } from './net/realtimeStatus'

const MIN_LOADING_MS = 2200
const LOADING_STARTED = performance.now()

const Experience = lazy(() =>
  import('./three/Experience').then((module) => {
    useLoading.getState().complete('engine')
    return module
  }),
)

const RealtimeBridge = REALTIME_URL && IS_HQ ? lazy(() => import('./net/RealtimeBridge')) : null

export default function App() {
  const [webgl] = useState(supportsWebGL2)
  const language = useExperience((state) => state.language)
  const setReducedMotion = useExperience((state) => state.setReducedMotion)

  useEffect(() => watchReducedMotion(setReducedMotion), [setReducedMotion])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const handleReady = useCallback(() => {
    const wait = Math.max(0, MIN_LOADING_MS - (performance.now() - LOADING_STARTED))
    window.setTimeout(() => {
      if (useExperience.getState().phase === 'loading') navigation.beginIntro()
    }, wait)
  }, [])

  if (!webgl) return <FallbackExperience reason="unsupported" />

  return (
    <ErrorBoundary fallback={<FallbackExperience reason="error" />}>
      <div className="fixed inset-0 overflow-hidden bg-mist select-none">
        <Suspense fallback={null}>
          <Experience onReady={handleReady} />
        </Suspense>
        <TopBar />
        <PresenceBadge />
        {RealtimeBridge && REALTIME_URL ? (
          <Suspense fallback={null}>
            <RealtimeBridge url={REALTIME_URL} />
          </Suspense>
        ) : null}
        <IntroOverlay />
        <StationPanel />
        <FinaleOverlay />
        <NearbyCard />
        <ControlsHint />
        <Joystick />
        <Hud />
        {IS_HQ ? <HQMap /> : <MuseumMap />}
        <TimelinePanel />
        <AssistantDialog />
        <HoverTooltip />
        <FadeVeil />
        <ContextLostNotice />
        <LoadingScreen />
        <KeyboardShortcuts />
        <SwipeGuard />
        <RotateGate />
      </div>
    </ErrorBoundary>
  )
}
