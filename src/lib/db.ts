import { PrismaClient } from '@prisma/client'
import fs from 'node:fs'
import path from 'node:path'

function resolveDbUrl(): string {
  const raw = process.env.DATABASE_URL || 'file:./prisma/dev.db'
  if (raw.startsWith('file:./')) {
    const rel = raw.slice('file:./'.length)
    const candidates = [
      path.resolve(process.cwd(), rel),
      path.resolve(process.cwd(), 'prisma', rel),
      path.resolve(process.cwd(), 'prisma/prisma/dev.db'),
      path.resolve(process.cwd(), 'prisma/dev.db'),
      path.resolve(process.cwd(), 'db/custom.db'),
    ]
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return `file:${candidate}`
    }
    return `file:${candidates[0]}`
  }
  return raw
}

const dbUrl = resolveDbUrl()

const globalForPrisma = globalThis as unknown as {
  prisma: any
}

const noOp: Record<string, any> = {
  findMany: async () => [],
  findFirst: async () => null,
  findUnique: async () => null,
  create: async (d: any) => d?.data ?? {},
  update: async (d: any) => d?.data ?? {},
  delete: async () => ({}),
  deleteMany: async () => ({ count: 0 }),
  updateMany: async () => ({ count: 0 }),
  count: async () => 0,
  aggregate: async () => ({}),
  groupBy: async () => [],
  upsert: async (d: any) => d?.create ?? {},
}

const mockProxy = new Proxy({}, {
  get: () => noOp,
})

let baseClient: any

try {
  baseClient =
    globalForPrisma.prisma ??
    new PrismaClient({
      datasources: {
        db: {
          url: dbUrl,
        },
      },
      log: ['error'],
    })
} catch (e) {
  console.warn('[AI Studio] Database not connected — using mock', e)
  baseClient = mockProxy
}

// Wrap client to gracefully handle queries if DB is offline/unreachable
export const db = new Proxy(baseClient, {
  get(target, prop, receiver) {
    if (prop === '$disconnect' || prop === '$connect' || prop === '$transaction') {
      const orig = Reflect.get(target, prop, receiver)
      if (typeof orig === 'function') {
        return async (...args: any[]) => {
          try {
            return await orig.apply(target, args)
          } catch {
            return null
          }
        }
      }
      return async () => {}
    }
    const val = Reflect.get(target, prop, receiver)
    if (typeof val === 'object' && val !== null) {
      return new Proxy(val, {
        get(modelTarget, methodProp, modelReceiver) {
          const method = Reflect.get(modelTarget, methodProp, modelReceiver)
          if (typeof method === 'function') {
            return async (...args: any[]) => {
              try {
                return await method.apply(modelTarget, args)
              } catch (err: any) {
                console.warn(`[AI Studio DB fallback] ${String(prop)}.${String(methodProp)}:`, err?.message || err)
                const fallback = noOp[methodProp as string]
                if (typeof fallback === 'function') {
                  return await fallback(...args)
                }
                return null
              }
            }
          }
          return method
        }
      })
    }
    return val ?? noOp
  }
})

export const prisma = db

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = baseClient