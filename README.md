
# 🚀 DELFOS - Plataforma de Day Trading com IA

<div align="center">

![DELFOS Logo](https://img.shields.io/badge/DELFOS-Crypto%20Trading-blue?style=for-the-badge)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.7-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=for-the-badge)](LICENSE)

**Plataforma completa de day trading de criptomoedas com assistência de inteligência artificial**

[Começar](#-começando) • [Documentação](./nextjs_space/README.md) • [Instalação](#-instalação) • [Deploy](./GITHUB_SETUP.md)

</div>

---

## 📋 Índice

- [Sobre o Projeto](#-sobre-o-projeto)
- [Funcionalidades](#-funcionalidades)
- [Estrutura do Repositório](#-estrutura-do-repositório)
- [Começando](#-começando)
- [Instalação](#-instalação)
- [Tecnologias](#-tecnologias)
- [Documentação](#-documentação)
- [Backup e Deploy](#-backup-e-deploy)
- [Licença](#-licença)

---

## 🎯 Sobre o Projeto

**DELFOS** é uma plataforma avançada de day trading de criptomoedas que combina:
- 🤖 **Inteligência Artificial** para análise de mercado e recomendações
- 📊 **Análise Quantitativa** de mais de 100 criptomoedas
- ⚡ **Execução Automatizada** com ordens OCO (One-Cancels-Other)
- 📈 **Gestão de Risco** dinâmica e inteligente
- 💬 **Assistente Conversacional** com contexto de mercado em tempo real

A plataforma foi desenvolvida seguindo as especificações do documento técnico DELFOS, implementando um sistema completo de trading com 6 fases de desenvolvimento concluídas.

---

## ✨ Funcionalidades

### 🎯 Motor de Seleção de Ativos
- Análise quantitativa multi-fator (volume, volatilidade, momentum, tendência, risco)
- Sistema de scoring e ranking automático
- Clustering inteligente em 10 grupos de 10 ativos cada
- Filtros de liquidez, spread e volatilidade

### ⚡ Execução Automatizada
- Ordens OCO (One-Cancels-Other) automáticas
- Stop-loss e take-profit inteligentes
- Dimensionamento de posição baseado em volatilidade
- Monitoramento de posições em tempo real

### 🤖 Assistente de IA
- Chat conversacional com contexto de mercado
- Análise de mercado em tempo real
- Recomendações de trading personalizadas
- Sistema de alertas inteligentes

### 📊 Reporting e Analytics
- Dashboard de performance completo
- Métricas avançadas (Sharpe Ratio, drawdown, win rate)
- Relatórios diários via WhatsApp (opcional)
- Histórico completo de operações

### 🔌 Integrações
- **Kraken API** - Trading e dados de mercado
- **Binance API** - Dados complementares (opcional)
- **WhatsApp** - Alertas e relatórios
- **Abacus.AI** - Modelos de IA e LLM

---

## 📁 Estrutura do Repositório

```
DELFOS-CRIPTOTRADE-ABC/
│
├── README.md                          # Este arquivo
├── GITHUB_SETUP.md                    # Guia de configuração do GitHub
├── delfos_backup_20251111_211652.tar.gz  # Backup completo do projeto
│
└── nextjs_space/                      # 🎯 APLICAÇÃO PRINCIPAL
    ├── README.md                      # Documentação completa da aplicação
    ├── .env.example                   # Template de variáveis de ambiente
    ├── .gitignore                     # Arquivos ignorados pelo Git
    ├── package.json                   # Dependências do projeto
    ├── tsconfig.json                  # Configuração TypeScript
    ├── next.config.js                 # Configuração Next.js
    ├── tailwind.config.ts             # Configuração TailwindCSS
    ├── prisma/
    │   └── schema.prisma              # Schema do banco de dados
    ├── app/
    │   ├── api/                       # API Routes (Backend)
    │   ├── auth/                      # Páginas de autenticação
    │   ├── dashboard/                 # Dashboard principal
    │   ├── layout.tsx                 # Layout global
    │   └── page.tsx                   # Landing page
    ├── components/
    │   ├── ai/                        # Componentes de IA
    │   ├── auth/                      # Formulários de login/registro
    │   ├── dashboard/                 # Componentes do dashboard
    │   ├── execution/                 # Painel de execução
    │   ├── market/                    # Visualização de mercado
    │   ├── reports/                   # Dashboards de performance
    │   ├── selection/                 # Seleção de ativos
    │   └── ui/                        # Componentes reutilizáveis (shadcn/ui)
    ├── lib/
    │   ├── ai/                        # Lógica de IA (prompts, contexto)
    │   ├── kraken/                    # Cliente Kraken API
    │   ├── reporting/                 # Geração de relatórios
    │   ├── selection/                 # Algoritmos de seleção
    │   └── utils.ts                   # Utilitários gerais
    └── public/                        # Arquivos estáticos
```

> **⚠️ Nota Importante**: O código-fonte principal da aplicação está dentro da pasta **`nextjs_space/`**. Consulte o [README.md](./nextjs_space/README.md) nessa pasta para instruções detalhadas de instalação e uso.

---

## 🚀 Começando

### Pré-requisitos

- **Node.js** 18 ou superior
- **PostgreSQL** 14 ou superior
- **Yarn** ou npm
- **Conta Kraken** com API habilitada

### Instalação Rápida

1. **Clone o repositório**
```bash
git clone https://github.com/Alltrendsfy/DELFOS-CRIPTOTRADE-ABC.git
cd DELFOS-CRIPTOTRADE-ABC/nextjs_space
```

2. **Instale as dependências**
```bash
yarn install
```

3. **Configure as variáveis de ambiente**
```bash
cp .env.example .env
# Edite o arquivo .env com suas credenciais
```

4. **Configure o banco de dados**
```bash
yarn prisma generate
yarn prisma migrate deploy
yarn prisma db seed  # Opcional: dados de teste
```

5. **Inicie o servidor**
```bash
yarn dev
```

Acesse: `http://localhost:3000`

> 📖 Para instruções detalhadas, consulte o [README completo da aplicação](./nextjs_space/README.md)

---

## 🛠️ Tecnologias

### Frontend
- **Next.js 14** - Framework React com SSR e API Routes
- **React 18** - Biblioteca de UI
- **TypeScript** - Tipagem estática
- **TailwindCSS** - Estilização
- **Shadcn/ui** - Componentes de UI
- **Framer Motion** - Animações

### Backend
- **Next.js API Routes** - Backend serverless
- **Prisma ORM** - ORM para banco de dados
- **PostgreSQL** - Banco de dados relacional
- **NextAuth.js** - Autenticação

### Integrações
- **Kraken API** - Exchange de criptomoedas
- **Binance API** - Dados de mercado complementares
- **Abacus.AI** - LLM APIs para IA
- **WhatsApp API** - Notificações e alertas

### Ferramentas
- **ESLint** - Linting de código
- **Prettier** - Formatação de código
- **Git** - Controle de versão

---

## 📚 Documentação

### Documentos Disponíveis

| Documento | Descrição | Localização |
|-----------|-----------|-------------|
| **README Principal** | Visão geral do repositório (este arquivo) | [README.md](./README.md) |
| **README da Aplicação** | Documentação completa da aplicação | [nextjs_space/README.md](./nextjs_space/README.md) |
| **Guia de GitHub** | Instruções de configuração e deploy | [GITHUB_SETUP.md](./GITHUB_SETUP.md) |
| **Schema do Banco** | Estrutura do banco de dados | [prisma/schema.prisma](./nextjs_space/prisma/schema.prisma) |

### Estrutura de APIs

| Endpoint | Descrição |
|----------|-----------|
| `/api/market/*` | Dados de mercado (ticker, top100, assets) |
| `/api/selection/*` | Seleção de ativos e scoring |
| `/api/execution/*` | Execução de ordens e gestão de posições |
| `/api/ai/*` | Chat, análises e recomendações de IA |
| `/api/reports/*` | Geração e envio de relatórios |
| `/api/account/*` | Gestão de conta e saldo |

---

## 💾 Backup e Deploy

### Backup Incluído

O repositório inclui um backup completo da aplicação:
- **Arquivo**: `delfos_backup_20251111_211652.tar.gz`
- **Tamanho**: ~1.5 MB
- **Conteúdo**: Código-fonte completo (exceto node_modules e builds)

### Deploy no GitHub

Para fazer deploy de atualizações, consulte o [GITHUB_SETUP.md](./GITHUB_SETUP.md) que inclui:
- ✅ Upload manual via interface web
- ✅ Git via terminal (Token ou SSH)
- ✅ GitHub CLI (gh)
- ✅ Script automatizado de push

### Ambientes

- **Desenvolvimento**: `http://localhost:3000`
- **Produção**: `https://delfosdaytrade.abacusai.app`

---

## 🔐 Segurança

### Credenciais de Teste

Para testes e desenvolvimento:
- **Email**: `test@delfos.com`
- **Senha**: `delfos123`

### Boas Práticas

- ✅ Variáveis sensíveis em `.env` (não versionado)
- ✅ Autenticação em todas as rotas protegidas
- ✅ Validação de sessão em APIs
- ✅ CORS configurado adequadamente
- ✅ Rate limiting implementado

> ⚠️ **Importante**: Nunca commite o arquivo `.env` com credenciais reais. Use sempre `.env.example` como template.

---

## 🔄 Changelog

### Versão 1.0.0 (Novembro 2025)

#### ✅ Fase 1: Fundação e Autenticação
- Sistema de autenticação completo
- Layout responsivo
- Suporte multilíngue

#### ✅ Fase 2: Integração Kraken API
- Cliente REST para Kraken
- Dashboard de mercado
- Sincronização de dados

#### ✅ Fase 3: Motor de Seleção
- Sistema de scoring multi-fator
- Clustering de ativos
- APIs de seleção

#### ✅ Fase 4: Execução Automatizada
- Ordens OCO automáticas
- Gestão de risco
- Monitoramento de posições

#### ✅ Fase 5: Assistente de IA
- Chat conversacional
- Análises de mercado
- Recomendações personalizadas

#### ✅ Fase 6: Reporting e Finalização
- Dashboard de performance
- Integração WhatsApp
- Sistema de métricas completo

---

## 📞 Suporte e Contato

### Suporte Técnico
- **Email**: suporte@delfos.com
- **Website**: https://delfos.com

### Desenvolvedores
- **Equipe DELFOS**

### Contribuições

Contribuições são bem-vindas! Por favor:
1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/NovaFuncionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abra um Pull Request

---

## 📄 Licença

Este projeto é **proprietário e confidencial**. Todos os direitos reservados.

Copyright © 2025 DELFOS Platform

---

<div align="center">

**DELFOS** - Negociação Inteligente com IA 🚀

Made with ❤️ by the DELFOS Team

[Documentação](./nextjs_space/README.md) • [GitHub](https://github.com/Alltrendsfy/DELFOS-CRIPTOTRADE-ABC) • [Deploy](https://delfosdaytrade.abacusai.app)

</div>
