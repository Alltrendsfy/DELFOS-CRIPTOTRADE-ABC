
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting seed...')

  // Clear existing data
  console.log('Cleaning existing data...')
  await prisma.campaignPerformance.deleteMany()
  await prisma.campaign.deleteMany()
  await prisma.userPreferences.deleteMany()
  await prisma.account.deleteMany()
  await prisma.session.deleteMany()
  await prisma.verificationToken.deleteMany()
  await prisma.user.deleteMany()
  await prisma.systemConfig.deleteMany()
  await prisma.contactSubmission.deleteMany()

  // Create test users
  console.log('Creating test users...')
  
  // Admin/Test user (required for testing - credentials hidden from user)
  const adminPassword = await bcrypt.hash('johndoe123', 10)
  const adminUser = await prisma.user.create({
    data: {
      email: 'john@doe.com',
      password: adminPassword,
      name: 'John Doe',
      role: 'ADMIN',
      language: 'pt-BR',
      theme: 'dark',
      riskProfile: 'balanced',
      experienceLevel: 'pro',
      emailVerified: new Date(),
      preferences: {
        create: {
          emailNotifications: true,
          browserNotifications: true,
          tradingAlerts: true,
          riskAlerts: true,
          aiAssistantEnabled: true,
          aiExplanationLevel: 'technical',
          favoriteMetrics: ['pnl', 'var95', 'hitRate', 'drawdown']
        }
      }
    }
  })

  // Sample trader user
  const traderPassword = await bcrypt.hash('DelfosTrading2025', 10)
  const traderUser = await prisma.user.create({
    data: {
      email: 'trader@delfos.com',
      password: traderPassword,
      name: 'DELFOS Trader',
      role: 'TRADER',
      language: 'pt-BR',
      theme: 'dark',
      riskProfile: 'balanced',
      experienceLevel: 'intermediate',
      emailVerified: new Date(),
      preferences: {
        create: {
          emailNotifications: true,
          browserNotifications: true,
          tradingAlerts: true,
          riskAlerts: true,
          aiAssistantEnabled: true,
          aiExplanationLevel: 'balanced',
          favoriteMetrics: ['pnl', 'hitRate', 'drawdown']
        }
      }
    }
  })

  // Create sample campaigns
  console.log('Creating sample campaigns...')
  
  const sampleCampaign = await prisma.campaign.create({
    data: {
      name: 'Campanha Demo 30 Dias',
      userId: traderUser.id,
      status: 'DRAFT',
      duration: 30,
      initialCapital: 10000.00000000,
      currentCapital: 10000.00000000,
      riskPerTradeBps: 20,
      clusterCapPct: 0.1200,
      clusterStopDailyPct: -0.01500,
      globalStopDailyPct: -0.02400,
      campaignStopPct: -0.10000,
      targetAssetsCount: 100,
      clustersCount: 10,
      rebalanceHours: 8
    }
  })

  // System configuration
  console.log('Creating system configuration...')
  
  const systemConfigs = [
    {
      key: 'PLATFORM_VERSION',
      value: '1.0.0',
      type: 'string',
      description: 'Current platform version',
      category: 'system'
    },
    {
      key: 'MAX_ASSETS_PER_CAMPAIGN',
      value: '100',
      type: 'number',
      description: 'Maximum number of assets per campaign',
      category: 'trading'
    },
    {
      key: 'DEFAULT_CAMPAIGN_DURATION',
      value: '30',
      type: 'number',
      description: 'Default campaign duration in days',
      category: 'trading'
    },
    {
      key: 'SUPPORTED_LANGUAGES',
      value: '["pt-BR", "en"]',
      type: 'json',
      description: 'List of supported languages',
      category: 'ui'
    },
    {
      key: 'DEFAULT_RISK_PROFILE',
      value: 'balanced',
      type: 'string',
      description: 'Default risk profile for new users',
      category: 'risk'
    }
  ]

  for (const config of systemConfigs) {
    await prisma.systemConfig.create({ data: config })
  }

  // Sample contact submissions
  console.log('Creating sample contact submissions...')
  
  await prisma.contactSubmission.create({
    data: {
      name: 'Maria Silva',
      email: 'maria@example.com',
      subject: 'Dúvida sobre funcionamento',
      message: 'Gostaria de entender melhor como funciona o sistema de gestão de risco da DELFOS.',
      status: 'new',
      formType: 'contact'
    }
  })

  console.log('✅ Seed completed successfully!')
  console.log('\n📊 Created:')
  console.log(`- ${await prisma.user.count()} users`)
  console.log(`- ${await prisma.campaign.count()} campaigns`)
  console.log(`- ${await prisma.systemConfig.count()} system configurations`)
  console.log(`- ${await prisma.contactSubmission.count()} contact submissions`)
  
  console.log('\n👤 Test Users Created:')
  console.log('- Admin User: john@doe.com (hidden from users)')
  console.log('- Trader User: trader@delfos.com / DelfosTrading2025')
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
