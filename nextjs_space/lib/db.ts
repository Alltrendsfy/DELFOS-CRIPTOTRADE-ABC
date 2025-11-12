import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Configuração otimizada do Prisma Client com gerenciamento de conexões
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
})

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// Keep-alive para prevenir idle timeout
let keepAliveInterval: NodeJS.Timeout | null = null
let listenersAttached = false

async function keepConnectionAlive() {
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (error) {
    console.error('Keep-alive query failed:', error)
    // Tenta reconectar
    try {
      await prisma.$disconnect()
      await prisma.$connect()
    } catch (reconnectError) {
      console.error('Reconnection failed:', reconnectError)
    }
  }
}

// Inicia keep-alive a cada 2 minutos
if (!keepAliveInterval) {
  keepAliveInterval = setInterval(keepConnectionAlive, 120000) // 2 minutos
}

// Graceful shutdown
async function cleanup() {
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval)
    keepAliveInterval = null
  }
  await prisma.$disconnect()
}

// Anexa listeners apenas uma vez para evitar memory leaks
if (!listenersAttached) {
  process.setMaxListeners(15) // Aumenta o limite de listeners
  
  process.on('beforeExit', cleanup)
  process.on('SIGINT', async () => {
    await cleanup()
    process.exit(0)
  })
  process.on('SIGTERM', async () => {
    await cleanup()
    process.exit(0)
  })
  
  listenersAttached = true
}
