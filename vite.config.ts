import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    assetsInlineLimit: 2048,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/zustand/')) return 'react-vendor'
          if (
            id.includes('postprocessing') ||
            id.includes('n8ao') ||
            id.includes('/three/') ||
            id.includes('@react-three') ||
            id.includes('three-stdlib') ||
            id.includes('troika') ||
            id.includes('/maath/') ||
            id.includes('/camera-controls/')
          )
            return 'three'
          if (id.includes('/gsap/')) return 'gsap'
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'framer'
          if (
            id.includes('react-dom') ||
            id.includes('/react/') ||
            id.includes('/scheduler/') ||
            id.includes('/zustand/')
          )
            return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
