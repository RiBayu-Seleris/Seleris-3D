import { Suspense, lazy } from 'react'
import App from './App'

const AvatarPreview = lazy(() => import('./preview/AvatarPreview'))

function wantsAvatarPreview(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('avatars')
  } catch {
    return false
  }
}

export default function Root() {
  if (!wantsAvatarPreview()) return <App />
  return (
    <Suspense fallback={null}>
      <AvatarPreview />
    </Suspense>
  )
}
