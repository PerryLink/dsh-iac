import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'

const FORBIDDEN_IAC_COMMANDS = /\b(apply|destroy|import|taint|untaint|force-unlock|state\s+(?:rm|mv|push|replace-provider))\b/i
const SECRET_KEY_RE = /(password|passwd|secret|token|private_key|access_key|api_key|connection_string)/i

export function assertReadOnlyIacOperation(operation: string): void {
  if (FORBIDDEN_IAC_COMMANDS.test(operation)) {
    throw new Error(`G5 read-only violation: mutating IaC operation "${operation}" is strictly forbidden in dsh-iac.`)
  }
}

export function assertSafeReadPath(targetPath: string, workspaceRoot: string): string {
  const realRoot = realpathSync(path.resolve(workspaceRoot))
  const candidate = path.resolve(realRoot, targetPath)
  const realTarget = realpathSync(candidate)
  const rel = path.relative(realRoot, realTarget)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`G7 path traversal blocked: "${targetPath}" escapes "${realRoot}"`)
  }
  return realTarget
}

export function assertSafeWritePath(targetPath: string, workspaceRoot: string): string {
  const realRoot = realpathSync(path.resolve(workspaceRoot))
  const candidate = path.resolve(realRoot, targetPath)
  const parentDir = path.dirname(candidate)
  const realParent = existsSync(parentDir) ? realpathSync(parentDir) : path.resolve(parentDir)
  const relParent = path.relative(realRoot, realParent)
  if (relParent.startsWith('..') || path.isAbsolute(relParent)) {
    throw new Error(`G7 write path traversal blocked: "${targetPath}" escapes "${realRoot}"`)
  }
  return path.join(realParent, path.basename(candidate))
}

export function redactSensitiveObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redactSensitiveObject(item))
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SECRET_KEY_RE.test(k) ? '[REDACTED]' : redactSensitiveObject(v)
    }
    return out
  }
  return value
}

export function truncateSummaryJson(payload: unknown, maxBytes = 8192): string {
  const text = JSON.stringify(payload, null, 2)
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) return text
  return `${text.slice(0, Math.max(256, maxBytes - 64))}\n... [truncated to ${maxBytes}B budget]`
}
