import { fork, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { arch, cpus, platform, release, totalmem, version } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { Client, type Room } from '@colyseus/sdk'
import { PROTOCOL_VERSION, type ClientMessage, type ServerMessage } from '../../shared/protocol.ts'
import type { LoadCommand, LoadEvent } from '../src/index.ts'
import { MESSAGE_CHANNEL, type JoinResult } from '../src/wire.ts'

interface Bot {
  room: Room
  index: number
  sent: number
  acks: number
  closed: boolean
}

function bounded(value: string, name: string, max: number): number {
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1 || number > max) throw new Error(`${name} must be an integer from 1 to ${max}`)
  return number
}

function waitFor<T extends LoadEvent['type']>(child: ChildProcess, type: T, command?: LoadCommand) {
  return new Promise<Extract<LoadEvent, { type: T }>>((resolve, reject) => {
    const clean = () => {
      clearTimeout(timeout)
      child.off('message', onMessage)
      child.off('error', failed)
      child.off('exit', exited)
    }
    const failed = (error: Error) => { clean(); reject(error) }
    const exited = () => failed(new Error(`server exited before ${type}`))
    const onMessage = (message: LoadEvent) => {
      if (message.type !== type) return
      clean()
      resolve(message as Extract<LoadEvent, { type: T }>)
    }
    const timeout = setTimeout(() => failed(new Error(`timed out waiting for ${type}`)), 8000)
    child.on('message', onMessage).once('error', failed).once('exit', exited)
    if (command) child.send(command, (error) => { if (error) failed(error) })
  })
}

async function post<T>(url: string, path: string, body: object, token?: string): Promise<T> {
  const response = await fetch(url + path, {
    method: 'POST', signal: AbortSignal.timeout(4000), body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`)
  return await response.json() as T
}

async function joinBot(url: string, index: number): Promise<Bot> {
  const { token } = await post<{ token: string }>(url, '/v1/session', { displayName: `Bot ${index + 1}` })
  const { reservation } = await post<JoinResult>(url, '/v1/join', { protocolVersion: PROTOCOL_VERSION }, token)
  const connecting = new Client(url).consumeSeatReservation(reservation)
  let timeout: NodeJS.Timeout | undefined
  try {
    const room = await Promise.race([connecting, new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error('WebSocket join timed out')), 5000)
    })])
    room.reconnection.enabled = false
    const bot: Bot = { room, index, sent: 0, acks: 0, closed: false }
    room.onMessage(MESSAGE_CHANNEL, (message: ServerMessage) => { if (message.type === 'ack') bot.acks++ })
    room.onLeave(() => { bot.closed = true })
    return bot
  } finally {
    clearTimeout(timeout)
  }
}

async function drive(bots: Bot[], seconds: number): Promise<void> {
  const send = () => {
    for (const bot of bots) {
      if (bot.closed) continue
      const seq = ++bot.sent
      const yaw = bot.index * Math.PI / 6 + Math.sin(seq / 24) * 2
      const message: ClientMessage = {
        type: 'move', seq, intent: { forward: 1, strafe: 0, yaw, sprint: seq % 20 < 10, facing: yaw },
      }
      bot.room.send(MESSAGE_CHANNEL, message)
    }
  }
  const interval = setInterval(send, 100)
  try {
    send()
    await delay(seconds * 1000)
  } finally {
    clearInterval(interval)
  }
}

async function stop(child: ChildProcess): Promise<void> {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
  const exited = once(child, 'exit')
  child.kill('SIGTERM')
  const force = setTimeout(() => child.kill('SIGKILL'), 8000).unref()
  try {
    await exited
  } finally {
    clearTimeout(force)
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    clients: { type: 'string', default: '10' }, seconds: { type: 'string', default: '10' },
    stdout: { type: 'boolean' },
  } })
  const clients = bounded(values.clients, '--clients', 40)
  const requestedDurationSeconds = bounded(values.seconds, '--seconds', 60)
  const child = fork(fileURLToPath(new URL('../src/index.ts', import.meta.url)), [], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', TSX_DISABLE_CACHE: '1' },
    execArgv: ['--import', 'tsx'], stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  })
  try {
    const { url } = await waitFor(child, 'ready')
    const joins = await Promise.allSettled(Array.from({ length: clients }, (_, index) => joinBot(url, index)))
    const bots = joins.flatMap((result) => result.status === 'fulfilled' ? [result.value] : [])
    await waitFor(child, 'measuring', 'begin-measurement')
    await drive(bots, requestedDurationSeconds)
    const { data } = await waitFor(child, 'result', 'end-measurement')
    const processors = cpus()
    const measuredAt = new Date().toISOString()
    const report = {
      measuredAt, clients, connectedClients: bots.length, requestedDurationSeconds, ...data,
      joinFailures: clients - bots.length,
      connectionsDropped: bots.filter((bot) => bot.closed).length,
      moveIntentsSent: bots.reduce((total, bot) => total + bot.sent, 0),
      moveAcksReceived: bots.reduce((total, bot) => total + bot.acks, 0),
      hardware: {
        os: version(), platform: platform(), release: release(), architecture: arch(),
        cpuModel: processors[0]?.model, logicalCores: processors.length, ramBytes: totalmem(),
      },
    }
    const json = JSON.stringify(report, null, 2)
    if (!values.stdout) {
      const directory = new URL('../loadtest-results/', import.meta.url)
      await mkdir(directory, { recursive: true })
      const file = new URL(`loadtest-${measuredAt.replace(/[:.]/g, '-')}.json`, directory)
      await writeFile(file, `${json}\n`, { flag: 'wx' })
      console.log(fileURLToPath(file))
    }
    console.log(json)
    if (report.joinFailures || report.connectionsDropped) process.exitCode = 1
  } finally {
    await stop(child)
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'load test failed')
  process.exitCode = 1
})
