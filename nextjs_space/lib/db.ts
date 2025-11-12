import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Configuração otimizada para prevenir timeout de conexões
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Função para reconectar em caso de erro de conexão
async function ensureConnection() {
  try {
    await prisma.$connect()
  } catch (error) {
    console.error('Erro ao conectar com o banco de dados:', error)
    // Tentar reconectar após 1 segundo
    await new Promise(resolve => setTimeout(resolve, 1000))
    await ensureConnection()
  }
}

// Middleware para garantir conexão ativa antes de cada query
prisma.$use(async (params, next) => {
  try {
    return await next(params)
  } catch (error: any) {
    // Se for erro de conexão idle, tentar reconectar
    if (error?.code === 'P1017' || error?.message?.includes('idle-session timeout')) {
      console.log('Detectado timeout de conexão, reconectando...')
      await prisma.$disconnect()
      await ensureConnection()
      // Tentar novamente a query
      return await next(params)
    }
    throw error
  }
})

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect()
})

process.on('SIGINT', async () => {
  await prisma.$disconnect()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  await prisma.$disconnect()
  process.exit(0)
})
