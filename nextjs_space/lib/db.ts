import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  connectionCheckInterval?: NodeJS.Timeout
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

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// Função para verificar e manter conexão ativa
async function keepConnectionAlive() {
  try {
    // Executa query simples para manter conexão ativa
    await prisma.$queryRaw`SELECT 1`
  } catch (error: any) {
    console.log('[DB] Erro ao manter conexão ativa, reconectando...', error?.message)
    try {
      await prisma.$disconnect()
      await prisma.$connect()
    } catch (reconnectError) {
      console.error('[DB] Falha ao reconectar:', reconnectError)
    }
  }
}

// Iniciar keep-alive apenas uma vez
if (!globalForPrisma.connectionCheckInterval) {
  // Keep-alive a cada 20 segundos (bem antes do timeout de 30s)
  globalForPrisma.connectionCheckInterval = setInterval(keepConnectionAlive, 20000)
  console.log('[DB] Sistema de keep-alive iniciado (20s)')
}

// Middleware para garantir conexão ativa e retry automático
prisma.$use(async (params, next) => {
  const maxRetries = 3
  let lastError: any
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await next(params)
    } catch (error: any) {
      lastError = error
      
      // Verificar se é erro de conexão/timeout
      const isConnectionError = 
        error?.code === 'P1017' || 
        error?.code === 'P1001' ||
        error?.code === 'P1002' ||
        error?.message?.includes('idle-session timeout') ||
        error?.message?.includes('Connection terminated') ||
        error?.message?.includes('terminating connection')
      
      if (isConnectionError && attempt < maxRetries) {
        console.log(`[DB] Erro de conexão detectado (tentativa ${attempt}/${maxRetries}), reconectando...`)
        
        try {
          // Desconectar e reconectar
          await prisma.$disconnect()
          await new Promise(resolve => setTimeout(resolve, 500 * attempt)) // Backoff exponencial
          await prisma.$connect()
          
          // Continuar para próxima tentativa
          continue
        } catch (reconnectError) {
          console.error('[DB] Falha ao reconectar:', reconnectError)
        }
      }
      
      // Se não for erro de conexão ou esgotaram as tentativas, propagar erro
      throw error
    }
  }
  
  // Se chegou aqui, todas as tentativas falharam
  throw lastError
})

// Graceful shutdown - limpar interval também
async function cleanup() {
  if (globalForPrisma.connectionCheckInterval) {
    clearInterval(globalForPrisma.connectionCheckInterval)
    globalForPrisma.connectionCheckInterval = undefined
  }
  await prisma.$disconnect()
}

process.on('beforeExit', cleanup)
process.on('SIGINT', async () => {
  await cleanup()
  process.exit(0)
})
process.on('SIGTERM', async () => {
  await cleanup()
  process.exit(0)
})
