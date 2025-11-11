
# DELFOS - Plataforma de Day Trading com IA

## 🎯 Sobre o Projeto

DELFOS é uma plataforma completa de day trading de criptomoedas com assistência de inteligência artificial, desenvolvida para traders que buscam automação inteligente e análise de mercado em tempo real.

## 🚀 Funcionalidades Principais

### 1. **Motor de Seleção de Ativos**
- Análise quantitativa de mais de 100 criptomoedas
- Sistema de scoring multi-fator (volume, volatilidade, momentum, tendência, risco)
- Clustering inteligente em 10 grupos de 10 ativos cada
- Filtros automáticos de liquidez, spread e volatilidade

### 2. **Execução Automatizada**
- Ordens OCO (One-Cancels-Other) automáticas
- Gestão de risco dinâmica com stop-loss e take-profit
- Dimensionamento de posição baseado em volatilidade
- Monitoramento de posições em tempo real

### 3. **Assistente de IA**
- Chat conversacional com contexto de mercado
- Análise de mercado em tempo real
- Recomendações de trading personalizadas
- Sistema de alertas inteligentes

### 4. **Reporting e Analytics**
- Dashboard de performance completo
- Métricas de Sharpe Ratio, drawdown, win rate
- Relatórios diários via WhatsApp (opcional)
- Histórico completo de operações

### 5. **Integrações**
- **Kraken API**: Trading e dados de mercado
- **Binance API**: Dados complementares (opcional)
- **WhatsApp**: Alertas e relatórios
- **Abacus.AI**: Modelos de IA e LLM

## 🛠️ Stack Tecnológica

- **Frontend**: Next.js 14, React 18, TypeScript
- **UI**: TailwindCSS, Shadcn/ui, Framer Motion
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL com Prisma ORM
- **Autenticação**: NextAuth.js
- **Trading APIs**: Kraken, Binance
- **IA**: Abacus.AI LLM APIs

## 📦 Instalação

### Pré-requisitos

- Node.js 18+
- PostgreSQL 14+
- Yarn ou npm
- Conta Kraken com API habilitada

### Passos de Instalação

1. **Clone o repositório**
```bash
git clone https://github.com/seu-usuario/DELFOS-CRIPTOTRADE-ABC.git
cd DELFOS-CRIPTOTRADE-ABC
```

2. **Instale as dependências**
```bash
yarn install
# ou
npm install
```

3. **Configure as variáveis de ambiente**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:
- `DATABASE_URL`: String de conexão do PostgreSQL
- `NEXTAUTH_SECRET`: Gere com `openssl rand -base64 32`
- `KRAKEN_API_KEY` e `KRAKEN_API_SECRET`: Suas credenciais da Kraken
- Outras APIs opcionais conforme necessário

4. **Configure o banco de dados**
```bash
# Gere o Prisma Client
yarn prisma generate

# Execute as migrações
yarn prisma migrate deploy

# (Opcional) Popule com dados de teste
yarn prisma db seed
```

5. **Inicie o servidor de desenvolvimento**
```bash
yarn dev
```

A aplicação estará disponível em `http://localhost:3000`

## 🔐 Credenciais de Teste

**Email**: test@delfos.com  
**Senha**: delfos123

## 📖 Documentação das APIs

### Kraken API
A plataforma se integra com a Kraken API para:
- Consulta de pares de trading disponíveis
- Dados de mercado em tempo real (ticker, OHLC)
- Execução de ordens (market, limit, stop-loss, take-profit)
- Consulta de saldo e posições

### Endpoints Principais

#### Market Data
- `GET /api/market/ticker` - Cotações em tempo real
- `GET /api/market/top100` - Top 100 ativos por volume
- `GET /api/market/assets` - Lista de ativos disponíveis

#### Seleção de Ativos
- `POST /api/selection/calculate-metrics` - Calcula métricas quantitativas
- `POST /api/selection/score-assets` - Gera scores multi-fator
- `POST /api/selection/run-selection` - Executa pipeline completo

#### Execução
- `POST /api/execution/place-order` - Executa ordem simples
- `POST /api/execution/place-oco` - Executa ordem OCO
- `GET /api/execution/positions` - Lista posições abertas
- `GET /api/execution/trades` - Histórico de trades

#### IA
- `POST /api/ai/chat` - Chat com assistente
- `POST /api/ai/analyze-market` - Análise de mercado
- `POST /api/ai/recommendations` - Recomendações de trading
- `GET /api/ai/alerts` - Alertas inteligentes

## 🏗️ Estrutura do Projeto

```
nextjs_space/
├── app/
│   ├── api/              # API Routes
│   ├── auth/             # Páginas de autenticação
│   ├── dashboard/        # Páginas do dashboard
│   ├── layout.tsx        # Layout principal
│   └── page.tsx          # Landing page
├── components/
│   ├── ai/               # Componentes de IA
│   ├── auth/             # Formulários de login/registro
│   ├── dashboard/        # Componentes do dashboard
│   ├── execution/        # Painel de execução
│   ├── market/           # Visualização de mercado
│   ├── reports/          # Dashboards de performance
│   ├── selection/        # Seleção de ativos
│   └── ui/               # Componentes reutilizáveis
├── lib/
│   ├── ai/               # Lógica de IA (prompts, contexto)
│   ├── kraken/           # Cliente Kraken API
│   ├── reporting/        # Geração de relatórios
│   ├── selection/        # Algoritmos de seleção
│   └── utils.ts          # Utilitários gerais
├── prisma/
│   └── schema.prisma     # Schema do banco de dados
└── public/               # Arquivos estáticos
```

## 🔒 Segurança

- ✅ Autenticação via NextAuth.js
- ✅ Proteção de rotas com middleware
- ✅ Validação de sessão em todas as APIs
- ✅ Credenciais armazenadas em variáveis de ambiente
- ✅ CORS configurado adequadamente
- ✅ Rate limiting nas APIs críticas

## 📊 Regras de Negócio

### Seleção de Ativos
- **Filtros Obrigatórios**:
  - Volume 24h > $1M USD
  - Spread < 0.5%
  - Volatilidade entre 2% e 15%

### Gestão de Risco
- **Stop-Loss**: 2% abaixo do preço de entrada
- **Take-Profit**: 4% acima do preço de entrada (2:1 risk/reward)
- **Tamanho de Posição**: Máximo 10% do capital por operação
- **Exposição Total**: Máximo 30% do capital simultaneamente

### Rebalanceamento
- Executado diariamente às 00:00 UTC
- Mantém 100 ativos selecionados
- Reavalia clustering a cada 24h

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor, siga estas diretrizes:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto é proprietário e confidencial. Todos os direitos reservados.

## 👥 Autores

- **Equipe DELFOS** - Desenvolvimento inicial

## 📧 Suporte

Para suporte e dúvidas, entre em contato através de:
- Email: suporte@delfos.com
- Website: https://delfos.com

## 🔄 Changelog

### Versão 1.0.0 (Novembro 2025)
- ✅ Sistema completo de seleção de ativos
- ✅ Execução automatizada com OCO
- ✅ Assistente de IA integrado
- ✅ Dashboard de performance
- ✅ Integração Kraken API
- ✅ Sistema de alertas inteligentes
- ✅ Reporting via WhatsApp

---

**DELFOS** - Negociação Inteligente com IA 🚀
