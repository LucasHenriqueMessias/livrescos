# Livrescos

Blog literário e portal de comunidade da Livia (@livrescos), construído com
Next.js (App Router), TypeScript, Tailwind CSS e Firebase (Auth, Firestore e
Storage).

## Etapas entregues

- **Etapa 1 — Fundação:** Tailwind com a paleta celestial, tipografia
  (`next/font`), tipos do Firestore, inicialização do Firebase, camada de
  queries, `StarryBackground`, `Navbar`, `Footer` e layout global.
- **Etapa 2 — Páginas públicas:** Home, gêneros (`/generos` e
  `/generos/[slug]`), parcerias, diário, indicações, links e post individual,
  com `PostCard`, `LikeButton` (localStorage + Firestore) e `CommentSection`.
- **Etapa 3 — Painel administrativo:** login com Firebase Auth
  (`/admin/login`), painel com abas de publicações, gêneros, indicações dos
  leitores, moderação de comentários e cartão "Lendo atualmente" (`/admin`), e
  editor de resenhas/diário com upload de capa para o Storage (`/admin/editor`).
  Os comentários enviados pelo site agora passam por pré-moderação: ficam
  pendentes (`approved: false`) até a aprovação no painel.
- **Etapa 4 — Segurança e deploy:** regras completas do Firestore e do Storage
  (`firestore.rules` e `storage.rules`), índices, configuração da Firebase CLI
  (`firebase.json` e `.firebaserc`) e checklist de configuração do console.

## Pré-requisitos

- Node.js 20 ou superior
- Um projeto no Firebase com Authentication (provedor **E-mail/senha**),
  Firestore e Storage habilitados

## Como rodar

```bash
npm install
cp .env.example .env.local
```

Preencha o `.env.local` com as credenciais do console do Firebase
(Configurações do projeto → Geral → Seus apps → SDK config) e rode:

```bash
npm run dev
```

A aplicação estará em `http://localhost:3000`.

## Checklist rápido de configuração (Firebase Console)

### 1. Projeto e app Web

- [ ] Selecione o projeto `livrescos-d23cb` (ou ajuste o ID em `.firebaserc`
      e as variáveis de ambiente).
- [ ] Em **Configurações do projeto → Geral → Seus apps**, confirme o app Web
      e copie o SDK config para `.env.local` (local) e para as variáveis de
      ambiente da Vercel (produção).
- [ ] Defina `NEXT_PUBLIC_SITE_URL` com a URL final (sem barra no final).

### 2. Authentication

- [ ] Em **Authentication → Sign-in method**, ative o provedor
      **E-mail/senha**.
- [ ] Em **Authentication → Users**, crie a conta administrativa (e-mail +
      senha). Não adicione outras contas: as regras tratam qualquer usuário
      autenticado como administrador.
- [ ] Em **Authentication → Settings → Authorized domains**, adicione o domínio
      de produção (ex.: `livrescos.com`) — `localhost` já vem liberado.

### 3. Firestore Database

- [ ] Crie o banco em modo de produção (escolha a região mais próxima do
      público; não é possível trocar depois).
- [ ] Publique `firestore.rules` e `firestore.indexes.json`. Com a Firebase CLI
      instalada (`npm i -g firebase-tools`), autenticada e no diretório do
      projeto:

      ```bash
      firebase login
      firebase use livrescos-d23cb
      firebase deploy --only firestore:rules,firestore:indexes,storage
      ```

- [ ] Alternativa sem CLI: cole o conteúdo de `firestore.rules` em
      **Firestore Database → Regras → Publicar** e crie os índices compostos
      a partir de `firestore.indexes.json` (o console exibe o link de criação
      quando uma consulta pede índice).
- [ ] Aguarde a criação dos índices (incluindo o `fieldOverride` de
      `collectionGroup("comments")` por `createdAt`) ficar com status
      **Ativado**.

### 4. Storage

- [ ] Em **Storage**, ative o serviço (modo de produção) e confirme o bucket
      configurado em `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`.
- [ ] Publique `storage.rules` junto com o deploy acima (ou cole o conteúdo em
      **Storage → Regras → Publicar**).
- [ ] As capas são enviadas para `covers/posts/` (publicações) e
      `covers/currently-reading/` (cartão "Lendo atualmente"), com limite de
      5 MB e formatos JPG, PNG, WebP, GIF ou AVIF.

### 5. Vercel e teste pós-deploy

- [ ] Importe o repositório na Vercel e cadastre as mesmas variáveis do
      `.env.local` em **Settings → Environment Variables**.
- [ ] Faça o deploy e acesse `/admin/login` em
      `https://<seu-dominio>/admin/login` com a conta criada no passo 2.
- [ ] Teste rápido: publicar uma resenha com capa pelo editor, conferir o post
      no site, enviar uma indicação em `/indique`, enviar um comentário (deve
      ficar pendente até aprovar no painel), curtir um post e salvar o cartão
      "Lendo atualmente".

### Como as regras protegem os dados

- **Leitura pública:** apenas posts com `published == true`, comentários
  aprovados de posts publicados, gêneros e `settings/general`.
- **Escrita pública limitada:** criação de comentários sempre com
  `approved: false` e `createdAt` do servidor; criação de indicações no status
  `unread` com campos validados; em posts publicados, apenas o incremento de
  `likesCount` em +1.
- **Painel:** criar/editar/excluir posts, gêneros, indicações, comentários,
  configurações e arquivos do Storage exige usuário autenticado no Firebase
  Auth (o site não tem cadastro público; mantenha somente a conta da autora).
  Se quiser blindagem extra, depois de criar a conta você pode restringir
  `isAdmin()` ao UID dela em `firestore.rules` e `storage.rules`
  (`request.auth.uid == 'SEU_UID'`).
- **Storage:** leitura pública apenas em `covers/posts/**` e
  `covers/currently-reading/**`; upload/exclusão apenas para autenticados,
  com imagens de até 5 MB.

## Painel administrativo

- `/admin/login` — login, redefinição de senha e redirecionamento seguro
  (`?next=`) para a rota protegida desejada.
- `/admin` — painel protegido por sessão do Firebase Auth com abas sincronizadas
  com `?tab=`:
  - `posts`: busca, filtros por tipo/status, edição, publicar/despublicar e
    exclusão (remove também comentários e capa do Storage).
  - `genres`: criação, edição inline, exclusão (desvincula o gênero dos posts)
    e contagem de publicações vinculadas.
  - `suggestions`: filtros por status (`unread`, `planned`, `archived`), ações
    de status, exclusão e atalho "Usar no editor" com pré-preenchimento.
  - `comments`: moderação de todos os comentários via `collectionGroup`,
    filtros (pendentes/aprovados/todos), busca, aprovar, ocultar do site e
    excluir — mantendo `commentsCount` coerente por transação.
  - `reading`: edição do cartão "Lendo atualmente" (ativar/ocultar, livro,
    autor(a), capa e progresso) com prévia em tempo real.
- `/admin/editor` — criação (`?type=review|diary`) e edição (`?id=...`) de
  resenhas e entradas do diário:
  - upload/remoção de capa com progresso e limpeza de imagens antigas;
  - editor de texto rico (TipTap) com títulos, listas, citação, links, negrito,
    itálico, desfazer/refazer e pré-visualização;
  - slug automático a partir do título (editável) com validação de formato e
    unicidade;
  - resenha: livro, autor(a), gêneros (múltipla seleção), avaliação de 1 a 5
    estrelas, parceria e link de afiliado da Amazon;
  - diário: livro atual e progresso de leitura (0–100%);
  - estado rascunho/publicado e troca de tipo (campos do outro tipo são
    removidos ao salvar);
  - aviso antes de sair com alterações não salvas (fechar/recarregar a aba ou
    usar os links de voltar/cancelar do editor).

## Estrutura

```text
src/
├── app/
│   ├── (public)/
│   │   ├── layout.tsx                # Navbar + Footer do site público
│   │   ├── page.tsx                  # Home
│   │   ├── generos/page.tsx          # Índice de gêneros
│   │   ├── generos/[slug]/page.tsx   # Posts por gênero
│   │   ├── parcerias/page.tsx
│   │   ├── diario/page.tsx
│   │   ├── indique/page.tsx
│   │   ├── links/page.tsx
│   │   └── post/[slug]/page.tsx
│   ├── admin/
│   │   ├── login/page.tsx            # Login administrativo
│   │   └── (protected)/
│   │       ├── layout.tsx            # Guarda de sessão + shell do painel
│   │       ├── page.tsx              # Dashboard com abas
│   │       └── editor/page.tsx       # Editor de resenhas/diário
│   ├── error.tsx
│   ├── not-found.tsx
│   ├── icon.svg
│   ├── globals.css
│   └── layout.tsx                    # Fontes, metadata e StarryBackground
├── components/
│   ├── admin/        # Auth, shell, toast, diálogo, upload, editor rico
│   │   ├── dashboard/  # PostsTab, GenresTab, SuggestionsTab, CommentsTab, ReadingTab
│   │   └── editor/     # PostEditor
│   ├── blog/         # PostCard, LikeButton, CommentSection
│   ├── forms/        # SuggestionForm
│   ├── layout/       # StarryBackground, Navbar, Footer
│   └── ui/           # CoverImage, StarRating, SectionHeading, estados de erro/404
├── lib/
│   ├── firebase.ts
│   ├── firebase-errors.ts
│   ├── firestore-queries.ts
│   ├── storage.ts
│   └── utils.ts
└── types/
    └── index.ts
```

## Firestore

O arquivo `firestore.indexes.json` contém os índices compostos para:

- posts publicados por data;
- posts por tipo (diário/resenha);
- parcerias;
- posts por gênero;
- comentários aprovados (subcoleção);
- `fieldOverrides` para `collectionGroup("comments")` por `createdAt`, usado na
  aba de moderação do painel.

O documento `settings/general` é criado automaticamente pelo painel ao salvar o
cartão "Lendo atualmente" (aba `reading`). Os links sociais do rodapé usam o
mesmo documento.

## Modelagem

As coleções seguem o PRD: `posts`, `genres`, `posts/{postId}/comments`,
`book_suggestions` e `settings/general`. Os tipos estão em
`src/types/index.ts`.

## Deploy

O projeto está pronto para a Vercel. Configure as mesmas variáveis do
`.env.local` no painel do projeto e ajuste `NEXT_PUBLIC_SITE_URL` para o
domínio final. Publique também as regras e índices do Firebase conforme a seção
acima.
