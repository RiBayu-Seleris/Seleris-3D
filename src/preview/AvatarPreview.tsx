import { Canvas } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { CHARACTERS } from '../three/avatar/roster'
import { PreviewDriver } from './previewDriver'
import { PreviewStage } from './PreviewStage'

const LABELS: Record<string, string> = {
  'male-shirt': 'Pria · kemeja',
  'female-pinstripe': 'Wanita · setelan garis',
  'male-suit': 'Pria · setelan biru',
  'female-suit': 'Wanita · setelan gelap',
}

function motionLabel(driver: PreviewDriver): string {
  if (driver.turnInPlace && driver.speed < 0.3) return 'berbelok / diam'
  if (driver.speed < 0.05) return 'diam'
  if (driver.backpedaling) return 'mundur'
  if (driver.strafing) return 'menyamping'
  if (driver.speed < 2.4) return 'jalan'
  return 'lari'
}

function gaitLabel(driver: PreviewDriver): string {
  const view = driver.mode === 'first' ? 'Orang pertama' : 'Orang ketiga'
  return `${view} · ${motionLabel(driver)}`
}

function useDriverKeys(driver: PreviewDriver, choose: (index: number) => void, toggleDemo: () => void) {
  useEffect(() => {
    const held = new Set<string>()
    const sync = () => {
      driver.keys.forward = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0)
      driver.keys.strafe = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0)
      driver.keys.sprint = held.has('ShiftLeft') || held.has('ShiftRight')
    }
    const down = (event: KeyboardEvent) => {
      if (event.repeat) return
      held.add(event.code)
      sync()
      if (event.code === 'KeyQ') driver.turnStep(-1)
      if (event.code === 'KeyE') driver.turnStep(1)
      if (event.code === 'KeyF') driver.toggleMode()
      if (event.code === 'KeyP') toggleDemo()
      const digit = Number(event.key)
      if (digit >= 1 && digit <= CHARACTERS.length) choose(digit - 1)
    }
    const up = (event: KeyboardEvent) => {
      held.delete(event.code)
      sync()
    }
    const blur = () => {
      held.clear()
      sync()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [driver, choose, toggleDemo])
}

export default function AvatarPreview() {
  const driver = useMemo(() => new PreviewDriver(), [])
  const [selected, setSelected] = useState(0)
  const [demo, setDemo] = useState(false)
  const [readout, setReadout] = useState('Orang ketiga · diam · 0,0 m/s')
  const toggleDemo = useMemo(() => () => setDemo(driver.toggleDemo()), [driver])
  useDriverKeys(driver, setSelected, toggleDemo)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setReadout(`${gaitLabel(driver)} · ${driver.speed.toFixed(1).replace('.', ',')} m/s`)
    }, 200)
    return () => window.clearInterval(timer)
  }, [driver])

  return (
    <div className="fixed inset-0 bg-[#e9eef2] font-sans text-ink">
      <Canvas camera={{ position: [0, 2.1, 7.4], fov: 42, near: 0.05, far: 120 }} dpr={[1, 2]} scene={{ environmentIntensity: 0.55 }}>
        <PreviewStage character={CHARACTERS[selected]} driver={driver} />
      </Canvas>
      <div className="glass-panel absolute top-4 left-4 max-w-[19rem] rounded-2xl p-4 text-[12.5px] leading-relaxed">
        <p className="eyebrow mb-2">Pratinjau avatar</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {CHARACTERS.map((character, index) => (
            <button
              key={character.id}
              type="button"
              onClick={() => setSelected(index)}
              className={`rounded-full px-2.5 py-1 text-[11.5px] ${index === selected ? 'bg-navy text-white' : 'bg-white/70 text-ink'}`}
            >
              {index + 1}. {LABELS[character.id]}
            </button>
          ))}
        </div>
        <p className="font-medium">{readout}</p>
        <ul className="mt-2 space-y-0.5 text-muted">
          <li>W A S D: jalan (relatif kamera / arah pandang)</li>
          <li>Shift: lari · seret: putar kamera</li>
          <li>F: ganti orang ketiga / orang pertama</li>
          <li>Q / E: belok 90° (orang ketiga) · arah pandang 30° (orang pertama)</li>
          <li>P: demo otomatis {demo ? '(berjalan)' : ''}</li>
        </ul>
        <button type="button" onClick={toggleDemo} className="mt-3 rounded-full bg-navy px-3 py-1.5 text-[12px] text-white">
          {demo ? 'Hentikan demo' : 'Putar demo otomatis'}
        </button>
      </div>
    </div>
  )
}
