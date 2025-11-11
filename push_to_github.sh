
#!/bin/bash

# Script de Push para GitHub - DELFOS Platform
# Uso: ./push_to_github.sh YOUR_GITHUB_TOKEN

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Banner
echo -e "${GREEN}"
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║          DELFOS - GitHub Push Script                     ║"
echo "║          Plataforma de Day Trading com IA                ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Verificar se o token foi fornecido
if [ -z "$1" ]; then
    echo -e "${RED}❌ Erro: Token do GitHub não fornecido${NC}"
    echo ""
    echo "Uso: ./push_to_github.sh YOUR_GITHUB_TOKEN"
    echo ""
    echo "Para obter um token:"
    echo "1. Acesse: https://github.com/settings/tokens"
    echo "2. Clique em 'Generate new token (classic)'"
    echo "3. Selecione o escopo 'repo'"
    echo "4. Copie o token gerado"
    echo ""
    exit 1
fi

GITHUB_TOKEN="$1"
REPO_NAME="DELFOS-CRIPTOTRADE-ABC"
GITHUB_USER="Alltrendsfy"
PROJECT_DIR="/home/ubuntu/delfos_platform/nextjs_space"

echo -e "${YELLOW}📂 Navegando para o diretório do projeto...${NC}"
cd "$PROJECT_DIR"

echo -e "${YELLOW}🔧 Configurando Git...${NC}"
git config user.name "DELFOS Platform"
git config user.email "delfos@platform.com"

echo -e "${YELLOW}🗑️  Removendo remote antigo (se existir)...${NC}"
git remote remove origin 2>/dev/null || true

echo -e "${YELLOW}🔗 Adicionando novo remote...${NC}"
git remote add origin "https://${GITHUB_TOKEN}@github.com/${GITHUB_USER}/${REPO_NAME}.git"

echo -e "${YELLOW}📝 Verificando status do Git...${NC}"
git status

echo -e "${YELLOW}➕ Adicionando arquivos ao Git...${NC}"
git add .

echo -e "${YELLOW}💾 Criando commit...${NC}"
git commit -m "Initial commit - DELFOS Platform v1.0

Complete implementation including:
- ✅ Asset Selection Engine with multi-factor scoring
- ✅ Automated Trading with OCO orders
- ✅ AI Assistant with conversational interface
- ✅ Real-time Market Data integration (Kraken API)
- ✅ Performance Dashboard and Reporting
- ✅ Risk Management System
- ✅ WhatsApp Integration for alerts
- ✅ Complete authentication system

All 6 development phases completed successfully." || {
    echo -e "${YELLOW}⚠️  Nada para commitar (working tree limpo)${NC}"
}

echo -e "${YELLOW}🚀 Fazendo push para o GitHub...${NC}"
git push -u origin master 2>&1 | tee /tmp/git_push_output.log

if [ ${PIPESTATUS[0]} -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ ========================================${NC}"
    echo -e "${GREEN}✅   Push realizado com sucesso!         ${NC}"
    echo -e "${GREEN}✅ ========================================${NC}"
    echo ""
    echo -e "${GREEN}🔗 Seu repositório:${NC}"
    echo -e "   https://github.com/${GITHUB_USER}/${REPO_NAME}"
    echo ""
    echo -e "${GREEN}📊 Próximos passos:${NC}"
    echo "   1. Acesse o repositório no GitHub"
    echo "   2. Configure as Actions (CI/CD) se desejar"
    echo "   3. Adicione colaboradores se necessário"
    echo "   4. Configure branch protection rules"
    echo ""
else
    echo ""
    echo -e "${RED}❌ ========================================${NC}"
    echo -e "${RED}❌   Erro ao fazer push                  ${NC}"
    echo -e "${RED}❌ ========================================${NC}"
    echo ""
    echo -e "${YELLOW}📋 Verifique o log de erro acima${NC}"
    echo ""
    echo -e "${YELLOW}Possíveis soluções:${NC}"
    echo "   1. Verifique se o token tem permissão 'repo'"
    echo "   2. Certifique-se de que o repositório existe"
    echo "   3. Tente novamente com um novo token"
    echo ""
    cat /tmp/git_push_output.log
    exit 1
fi
