import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

function resolveDbUrl(): string {
  const raw = process.env.DATABASE_URL || "file:./prisma/dev.db";
  if (!raw.startsWith("file:./")) return raw;

  const rel = raw.slice("file:./".length);
  const candidates = [
    path.resolve(process.cwd(), rel),
    path.resolve(process.cwd(), "prisma", rel),
    path.resolve(process.cwd(), "prisma/prisma/dev.db"),
    path.resolve(process.cwd(), "prisma/dev.db"),
    path.resolve(process.cwd(), "db/custom.db"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return `file:${candidate}`;
  }
  return `file:${candidates[0]}`;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDbUrl(),
      },
    },
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

export const prisma = db;
