# 🎮 Fraggz - Rede Social Gamer Brasileira

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Next.js](https://img.shields.io/badge/Next.js-16.1-black)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black)](https://vercel.com/)

> A primeira rede social brasileira que entende o que significa ser gamer. Conecte suas plataformas, mostre suas conquistas e encontre sua squad.

**🌐 Live:** [app.fraggz.com.br](https://app.fraggz.com.br)  
**💰 Crowdfunding:** [Catarse](https://www.catarse.me/fraggz)

---

## 🚀 Sobre o Projeto

Fraggz é uma plataforma social gamificada que unifica a identidade gamer em um só lugar. Integrando múltiplas plataformas (Steam, PlayStation, Xbox, Twitch, etc.), o Fraggz permite que jogadores:

- 📱 Compartilhem conquistas e gameplay
- 🏆 Ganhem XP e desbloqueiem achievements
- 🔍 Encontrem outros gamers com interesses similares
- 👥 Construam reputação na comunidade
- 🎯 Participem de squads e torneios

---

## ✨ Features Implementadas

### ✅ Parte 1: Core Social & Feed
- Feed social com infinite scroll
- Posts com embeds (YouTube, Twitch)
- Sistema de likes e comentários
- Perfis públicos gamificados
- Integração Steam (jogos + horas)
- Sistema de XP e níveis
- Tags de identidade gamer
- Sistema de reputação (Recommend)

### ✅ Parte 2: Discovery & Engagement
- Busca global com fuzzy search
- Sistema de conquistas (achievements)
- Follow/Unfollow
- Posts fixados (pinned)
- Navegação sidebar responsiva

### ✅ Parte 3: Safety & Administration
- Sistema de denúncias
- Painel administrativo
- Moderação de conteúdo
- Ban de usuários
- Roles (user/mod/admin)

---

## 🛠️ Stack Tecnológica

- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Realtime)
- **Deployment:** Vercel
- **Integrações:** Steam API, YouTube/Twitch Embeds

---

## 🚦 Roadmap

- [x] **Fase 1:** Fundação & Core Features
- [x] **Fase 2:** Discovery & Engagement
- [x] **Fase 3:** Segurança & Moderação (90%)
- [ ] **Fase 4:** Expansão de Plataformas (Epic, PS, Xbox, Twitch, YouTube)
- [ ] **Fase 5:** Features Avançadas (Teams, Torneios, DM, App Mobile)

---

## 📦 Instalação Local

### Pré-requisitos
- Node.js 18+
- npm ou yarn
- Conta Supabase (grátis)

### Setup

```bash
# Clone o repositório
git clone https://github.com/SEU-USUARIO/fraggz.git
cd fraggz

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais do Supabase

# Execute o servidor de desenvolvimento
npm run dev
```

Acesse: `http://localhost:3000`

---

## 🔐 Variáveis de Ambiente

Crie um arquivo `.env.local` com:

```env
NEXT_PUBLIC_SUPABASE_URL=sua-url-do-supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anonima
```

> ⚠️ **NUNCA** commite o arquivo `.env.local` no Git!

---

## 🗄️ Database Setup

1. Crie um projeto no [Supabase](https://supabase.com/)
2. Execute as migrations em ordem:
   ```bash
   # No SQL Editor do Supabase, execute os arquivos em:
   supabase/migrations/
   ```
3. Configure as RLS policies (já incluídas nas migrations)

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Add: MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

---

## 📄 Licença

Este projeto está licenciado sob a **GNU Affero General Public License v3.0 (AGPL-3.0)**.

**O que isso significa:**
- ✅ Você pode ver, modificar e usar o código
- ✅ Deve manter a mesma licença em derivações
- ✅ Deve disponibilizar o código-fonte se usar em produção
- ⚠️ Uso comercial requer permissão explícita

Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 💰 Apoie o Projeto

O Fraggz é financiado pela comunidade através do Catarse:

- 🎯 [Apoiar no Catarse](https://www.catarse.me/fraggz)
- 🏆 Ganhe badges exclusivos de Fundador
- 🚀 Influencie o roadmap de desenvolvimento

---

## 📞 Contato

- **Website:** [fraggz.com.br](https://fraggz.com.br)
- **App:** [app.fraggz.com.br](https://app.fraggz.com.br)
- **Email:** contato@fraggz.com.br
- **Discord:** [Em breve]

---

## 🙏 Agradecimentos

- Comunidade gamer brasileira
- Apoiadores do Catarse
- Contribuidores open source

---

**Feito com 💜 por gamers, para gamers.**
