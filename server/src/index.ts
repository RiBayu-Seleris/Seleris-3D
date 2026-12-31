import { startServer } from './gateway.ts'
import type { MeasurementResult } from './metrics.ts'

export type LoadCommand = 'begin-measurement' | 'end-measurement'
export type LoadEvent = { type: 'ready'; url: string } | { type: 'measuring' } | { type: 'result'; data: MeasurementResult }

async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? 2567)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer from 0 to 65535')
  const server = await startServer({ port, host: process.env.HOST ?? '127.0.0.1' })
  let closing = false
  const shutdown = async () => {
    if (closing) return
    closing = true
    await server.close()
    if (process.connected) process.disconnect()
  }
  const stop = () => { void shutdown().catch(fail) }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
  if (process.send) {
    const send = (message: LoadEvent) => { if (process.connected) process.send?.(message) }
    process.once('disconnect', stop)
    process.on('message', (command: unknown) => {
      if (closing) return
      if (command === 'begin-measurement') {
        server.metrics.begin()
        send({ type: 'measuring' })
      } else if (command === 'end-measurement') {
        send({ type: 'result', data: server.metrics.end() })
      }
    })
    send({ type: 'ready', url: server.url })
  } else {
    console.log(`Seleris Journey backend listening at ${server.url}`)
  }
}

function fail(error: unknown): void {
  console.error(error instanceof Error ? error.message : 'server failed')
  process.exitCode = 1
}

void main().catch(fail)
