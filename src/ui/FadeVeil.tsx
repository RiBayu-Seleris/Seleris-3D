import { motion } from 'framer-motion'
import { useExperience } from '../state/experience'

export function FadeVeil() {
  const fading = useExperience((state) => state.fading)
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] bg-mist"
      initial={false}
      animate={{ opacity: fading ? 1 : 0 }}
      transition={{ duration: fading ? 0.22 : 0.5, ease: 'easeInOut' }}
    />
  )
}
