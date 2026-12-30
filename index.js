import z from './vendor/schemastery/lib/index.mjs'
import { resolve, sep } from 'node:path'

export const Config = z.object({
  globalPrompt: z.string().volatile(),
  directoryPrompts: z.dict(z.string()).volatile(),
  sessionPrompts: z.dict(z.string()).volatile(),
  coexist: z.boolean().default(false).volatile(),
})

const SECTION_NAME = 'diy-prompts:effective'
const SECTION_ORDER = 10300

function cfg(config, key) {
  const raw = config?.[key]
  return raw && typeof raw === 'object' && typeof raw.get === 'function' ? raw.get() : raw
}

function normalizeDirectory(value) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed.length === 0) return undefined
  return resolve(trimmed)
}

function withinDirectory(cwd, root) {
  const left = cwd.toLowerCase()
  const right = root.toLowerCase()
  return left === right || left.startsWith(right.endsWith(sep.toLowerCase()) ? right : right + sep.toLowerCase())
}

function directoryPromptFor(ctx, config, agent) {
  const directoryPrompts = cfg(config, 'directoryPrompts') ?? {}
  const cwd = agent?.session ? ctx.workingDirectory.get(agent.session) : undefined
  if (typeof cwd !== 'string') return ''
  const absoluteCwd = resolve(cwd)
  let bestLength = -1
  let bestPrompt = ''
  for (const [rawDirectory, prompt] of Object.entries(directoryPrompts)) {
    const directory = normalizeDirectory(rawDirectory)
    if (directory === undefined || typeof prompt !== 'string' || prompt.trim().length === 0) continue
    if (!withinDirectory(absoluteCwd, directory)) continue
    if (directory.length > bestLength) {
      bestLength = directory.length
      bestPrompt = prompt
    }
  }
  return bestPrompt
}

function sessionPromptFor(config, agent) {
  const sessionPrompts = cfg(config, 'sessionPrompts') ?? {}
  const sessionId = agent?.session?.id
  if (typeof sessionId !== 'string') return ''
  const prompt = sessionPrompts[sessionId]
  return typeof prompt === 'string' && prompt.trim().length > 0 ? prompt : ''
}

function promptForAgent(ctx, config, agent) {
  const global = typeof cfg(config, 'globalPrompt') === 'string' ? cfg(config, 'globalPrompt') : ''
  const directory = directoryPromptFor(ctx, config, agent)
  const session = sessionPromptFor(config, agent)

  if (cfg(config, 'coexist') === true) {
    return [global, directory, session].filter(p => typeof p === 'string' && p.trim().length > 0).join('\n\n')
  }

  if (session) return session
  if (directory) return directory
  return global
}

export function apply(ctx, config) {
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: () => cfg(config, 'globalPrompt') ?? '',
  })

  const agentEffects = new Map()
  ctx.on('agent/created', ({ agent }) => {
    const section = agent.ctx.systemPrompt.section({
      name: SECTION_NAME,
      order: SECTION_ORDER,
      interpolate: false,
      text: () => promptForAgent(ctx, config, agent),
    })
    const dispose = ctx.effect(() => () => {
      section()
      agentEffects.delete(agent)
    })
    agentEffects.set(agent, dispose)
  })
  ctx.on('agent/disposed', ({ agent }) => {
    const dispose = agentEffects.get(agent)
    if (dispose !== undefined) {
      dispose()
      agentEffects.delete(agent)
    }
  })

  ctx.inject(['settings'], child => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
}

export const inject = ['workingDirectory', 'settings', 'systemPrompt']
