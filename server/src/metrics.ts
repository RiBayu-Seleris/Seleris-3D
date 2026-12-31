import { monitorEventLoopDelay, performance } from 'node:perf_hooks'
import { WebSocketTransport } from '@colyseus/ws-transport'
import type { TransportOptions } from '@colyseus/ws-transport'

export interface Distribution {
  p50: number
  p95: number
  max: number
}

function distribution(values: number[]): Distribution {
  values.sort((a, b) => a - b)
  return {
    p50: values[Math.ceil(values.length * 0.5) - 1] ?? 0,
    p95: values[Math.ceil(values.length * 0.95) - 1] ?? 0,
    max: values.at(-1) ?? 0,
  }
}

class Measurement {
  readonly startTime = performance.now()
  readonly ticks: number[] = []
  readonly lag = monitorEventLoopDelay({ resolution: 10 })
  private readonly peakTimer: NodeJS.Timeout
  private rssPeak = process.memoryUsage.rss()

  constructor(private readonly messagesIn: number, private readonly messagesOut: number) {
    this.lag.enable()
    this.peakTimer = setInterval(() => {
      this.rssPeak = Math.max(this.rssPeak, process.memoryUsage.rss())
    }, 250).unref()
  }

  end(messagesIn: number, messagesOut: number) {
    const durationSeconds = (performance.now() - this.startTime) / 1000
    this.lag.disable()
    clearInterval(this.peakTimer)
    const rssEnd = process.memoryUsage.rss()
    const inbound = messagesIn - this.messagesIn
    const outbound = messagesOut - this.messagesOut
    return {
      durationSeconds,
      serverTickMs: distribution(this.ticks),
      serverTickSamples: this.ticks.length,
      eventLoopLagMs: this.lag.count > 0 ? {
        p50: this.lag.percentile(50) / 1e6,
        p95: this.lag.percentile(95) / 1e6,
        max: this.lag.max / 1e6,
      } : undefined,
      rssBytes: { end: rssEnd, peakSampled: Math.max(this.rssPeak, rssEnd) },
      messagesIn: inbound,
      messagesOut: outbound,
      messagesInPerSecond: inbound / durationSeconds,
      messagesOutPerSecond: outbound / durationSeconds,
    }
  }
}

export class Metrics {
  messagesIn = 0
  messagesOut = 0
  invalidMessages = 0
  rateLimitedMessages = 0
  instancesCreated = 0
  private measurement?: Measurement

  tick(milliseconds: number): void {
    this.measurement?.ticks.push(milliseconds)
  }

  begin(): void {
    if (this.measurement) throw new Error('measurement already started')
    this.measurement = new Measurement(this.messagesIn, this.messagesOut)
  }

  end() {
    const measurement = this.measurement
    if (!measurement) throw new Error('measurement was not started')
    this.measurement = undefined
    return { ...measurement.end(this.messagesIn, this.messagesOut), instancesCreated: this.instancesCreated }
  }

  counters() {
    return {
      messagesIn: this.messagesIn, messagesOut: this.messagesOut, invalidMessages: this.invalidMessages,
      rateLimitedMessages: this.rateLimitedMessages, instancesCreated: this.instancesCreated,
    }
  }
}

export type MeasurementResult = ReturnType<Metrics['end']>

export class MeteredTransport extends WebSocketTransport {
  constructor(metrics: Metrics, options: TransportOptions) {
    super(options)
    this.wss.prependListener('connection', (socket) => {
      socket.on('message', () => { metrics.messagesIn++ })
      socket.send = new Proxy(socket.send, {
        apply(send, receiver, args) {
          if (socket.readyState === socket.OPEN) metrics.messagesOut++
          return Reflect.apply(send, receiver, args)
        },
      })
    })
  }
}
