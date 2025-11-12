import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  keepAliveInterval: NodeJS.Timeout | undefined
  listenersAttached: boolean
}

// Configuração otimizada do Prisma Client com gerenciamento de conexões
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['error'],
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
async function keepConnectionAlive() {
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✓ Database connection keep-alive ping successful')
  } catch (error: any) {
    console.error('✗ Keep-alive query failed:', error.message)
    // Tenta reconectar
    try {
      console.log('⟳ Attempting to reconnect...')
      await prisma.$disconnect()
      await prisma.$connect()
      console.log('✓ Reconnection successful')
    } catch (reconnectError: any) {
      console.error('✗ Reconnection failed:', reconnectError.message)
    }
  }
}

// Inicia keep-alive a cada 30 segundos (reduzido de 2 minutos)
if (!globalForPrisma.keepAliveInterval) {
  globalForPrisma.keepAliveInterval = setInterval(keepConnectionAlive, 30000) // 30 segundos
  console.log('✓ Database keep-alive initialized (30s interval)')
}

// Graceful shutdown
async function cleanup() {
  if (globalForPrisma.keepAliveInterval) {
    clearInterval(globalForPrisma.keepAliveInterval)
    globalForPrisma.keepAliveInterval = undefined
    console.log('✓ Keep-alive interval cleared')
  }
  try {
    await prisma.$disconnect()
    console.log('✓ Database disconnected gracefully')
  } catch (error: any) {
    console.error('✗ Error during disconnect:', error.message)
  }
}

// Anexa listeners apenas uma vez para evitar memory leaks
if (!globalForPrisma.listenersAttached) {
  process.setMaxListeners(20) // Aumenta o limite de listeners
  
  process.on('beforeExit', cleanup)
  process.on('SIGINT', async () => {
    await cleanup()
    process.exit(0)
  })
  process.on('SIGTERM', async () => {
    await cleanup()
    process.exit(0)
  })
  
  globalForPrisma.listenersAttached = true
  console.log('✓ Cleanup listeners attached')
}
