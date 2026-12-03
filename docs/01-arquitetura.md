# 01 — Arquitetura do Sistema

> Última verificação contra o código: 2026-12-02 (plano 021)

## Visão de topologia

```
  celular (modo AR)          Quest 3 ou computador (modo VR)
        │  /, /scan, /p/<slug>        │  /vr, /vr/<slug>
        └──────────────┬──────────────┘
                       ▼
        ┌──────────────────────────────┐
        │  vr-app — app do visitante   │
        │  React 19 + Vite · :3001     │
        │  modo AR + modo VR (WebXR)   │
        │  ✅ planos 016 a 021          │
        └──────────────┬───────────────┘
                       │ /api/... e /media/... (mesma origem, sem token)
                       │ proxy do Vite → backend, sem o prefixo /api
                       ▼
┌────────────────────┐   HTTPS/JSON   ┌────────────────────────────┐
│  frontend (painel) │ ─────────────► │  backend                   │
│  React 19 + Vite   │   Bearer JWT   │  FastAPI (ASGI/Uvicorn)    │
│  :3000             │ ◄───────────── │  :8000 · /media (arquivos) │
└────────────────────┘                └──────┬───────────────┬─────┘
                                             │               │ MEDIA_DIR
                             AsyncMongoClient│               ▼ (volume media-data)
                                             ▼        fotos e panoramas
                                  ┌──────────────────────────┐
                                  │  MongoDB                 │
                                  │  db: oculosvr_db         │
                                  │  users · points · visits │
                                  └──────────────────────────┘
```

Não há gateway, fila, cache ou service mesh. A comunicação é direta, síncrona e
exclusivamente HTTP/JSON.

## Fluxos do produto

**Administração (painel).** O administrador entra com e-mail e senha (`POST /auth/login`),
cadastra o ponto (`/admin/points`), envia fotos e o panorama (`POST /admin/media` → URL
`/media/<uuid>.<ext>`), liga os pontos por conexões com ângulo `yaw`, publica, imprime o QR
Code e acompanha as visitas (`GET /admin/metrics/overview`).

**Tour AR presencial (celular).** O visitante lê o QR Code afixado no local (com a câmera
do celular ou em `/scan`), que abre `/p/<slug>`. O app busca `GET /public/points/{slug}`,
mostra nome, resumo, fotos e história e registra `POST /public/points/{slug}/visits` com
`mode: "ar"`. Sem login.

**Tour VR remoto (Quest 3 ou computador).** O visitante abre `/vr`, escolhe um ponto com
panorama e vê `/vr/<slug>`: a foto 360° como textura de uma esfera (React Three Fiber),
com uma seta por conexão. No Quest, **Entrar em VR** abre a sessão WebXR. Apontar o
controle para uma seta (ou clicar, ou tocar, ou usar a lista "Ir para:") navega para
`/vr/<vizinho>`; a cena fica montada e a sessão imersiva continua enquanto o próximo
ponto carrega. Cada ponto exibido registra uma visita com `mode: "vr"`. Detalhes em
[05-artefato-vr-app.md](05-artefato-vr-app.md#navegação-entre-pontos).

**Em produção** (ADR-0010, [11-implantacao.md](11-implantacao.md)) o Caddy fica na frente
de tudo, com HTTPS: serve os builds estáticos do painel (`painel.<domínio>`) e do app do
visitante (`tour.<domínio>`, que encaminha `/api` e `/media` ao backend, como o proxy do
Vite faz em desenvolvimento) e encaminha `api.<domínio>` ao backend. O MongoDB não tem
porta publicada.

## Estratégia de repositórios

O `quest-project` é um repositório orquestrador que agrega três submódulos Git em
`services/`:

```
quest-project/                       (github.com/Tour-VR/quest-project)
├── docs/                            base de conhecimento (este diretório)
├── scripts/                         automação de ambiente
└── services/
    ├── backend/    → submódulo     (github.com/Tour-VR/backend)
    ├── frontend/   → submódulo     (github.com/Tour-VR/frontend)
    └── vr-app/     → submódulo     (github.com/Tour-VR/vr-app)
```

**Por que submódulos:** cada frente (web, API, VR) tem ciclo de vida, stack e ferramental
próprios — Python, Node e futuramente um motor de jogo com binários pesados. Manter
repositórios separados evita que o histórico de assets VR contamine o clone de quem só
mexe na API, e permite versionamento independente. O custo é a complexidade operacional
de submódulos, mitigada pelos scripts em `scripts/`.

Registro completo da decisão em [08-decisoes-arquiteturais.md](08-decisoes-arquiteturais.md#adr-0001).

**Ponteiros atuais dos submódulos:**

| Submódulo | Commit fixado |
|---|---|
| `services/backend` | `9fc06ef` |
| `services/frontend` | `c3d6d53` |
| `services/vr-app` | `4e6f85f` |

## Arquitetura do backend — camadas

O backend segue arquitetura em camadas com dependência unidirecional:

```
HTTP Request
     │
     ▼
app/main.py ──────────────► CORSMiddleware + lifespan (abre/fecha MongoDB)
     │
     ▼
app/api/v1/router.py ─────► agrega health + auth + users
     │
     ▼
app/api/v1/routes/*.py ───► traduz exceções de domínio em HTTPException
     │
     ▼  (via app/api/deps.py — injeção de dependências)
app/services/user_service.py ──► regras de negócio, exceções de domínio
     │
     ▼
app/repositories/user_repository.py ──► queries MongoDB, traduz PyMongoError
     │
     ▼
MongoDB
```

**Invariantes desta arquitetura** (respeitar em todo código novo):

- Rota **nunca** acessa repositório ou banco diretamente — só o service.
- Service **nunca** levanta `HTTPException` — levanta exceção de domínio
  (`UserInputError`, `UserConflictError`, `AuthenticationError`, `UserNotFoundError`),
  e a rota traduz para código HTTP.
- Repositório **nunca** contém regra de negócio — só query e tradução de `PyMongoError`
  para `ConnectionError`.
- `models/` descreve o documento persistido; `schemas/` descreve o contrato HTTP.
  São coisas distintas e não devem ser fundidas.
- Toda configuração vem de `app/core/config.py` (`Settings`), nunca de `os.environ` direto.

## Arquitetura do frontend — camadas

```
main.tsx → App.tsx (BrowserRouter + AuthProvider + Routes)
                │
                ├── /login      → pages/Login.tsx
                └── /dashboard  → components/ProtectedRoute (sessão + papel admin)
                                    → layouts/AdminLayout (menu) → pages/Dashboard.tsx
                                          │
                                  contexts/AuthContext.tsx  (estado de sessão)
                                          │
                                  services/api.ts  (Axios + interceptores de token e de 401)
```

**Invariantes:**

- Estado de autenticação vive **apenas** em `AuthContext`. Nenhum componente lê o token
  do `localStorage` diretamente — usa `useAuth()`.
- Toda chamada HTTP passa pela instância `api` de `services/api.ts`, para herdar
  `baseURL` e o interceptor de `Authorization`.
- Tipos de resposta da API são gerados do OpenAPI (`npm run gen:types` →
  `src/types/api.d.ts`); [06-contrato-api.md](06-contrato-api.md) é a descrição legível.

## Arquitetura do app do visitante

O `vr-app` (plano 016) nunca chama o backend pelo endereço dele. Todo pedido sai por
caminho relativo, na mesma origem da página:

```
navegador ──► http(s)://<host>:3001/api/health/ ──► proxy do Vite ──► <VITE_PROXY_TARGET>/health/
          └─► http(s)://<host>:3001/media/x.jpg  ──► proxy do Vite ──► <VITE_PROXY_TARGET>/media/x.jpg
```

- O *proxy* fica em `services/vr-app/vite.config.ts` (`server.proxy`); `/api` é removido
  do caminho, `/media` passa como está.
- `VITE_PROXY_TARGET` vale `http://localhost:8000` por padrão e `http://backend:8000` no
  Docker Compose.
- Mesma origem significa sem CORS e sem bloqueio de conteúdo misto quando a página roda em
  HTTPS (`npm run dev:https`, necessário para câmera e WebXR na rede local).
- O cliente HTTP é `apiClient` em `src/core/api/client.ts` (`baseURL: '/api'`). Detalhes
  em [05-artefato-vr-app.md](05-artefato-vr-app.md).

## Ciclo de vida e resiliência

O backend **sobe mesmo sem MongoDB disponível**. Isso é intencional: o `MongoManager`
tenta conectar no `lifespan`, guarda o erro, e as rotas de domínio respondem `503` (sem
detalhe técnico na resposta; a causa fica no log do servidor). Se conectar, cria os
índices únicos de `users`; se a criação falhar, só registra `warning`. O endpoint `/health/` reporta `degraded` em vez de a aplicação inteira falhar.
Facilita desenvolvimento e diagnóstico.

Placeholders de senha comuns (`<db_password>`, `<password>`, `SUA_SENHA`) são detectados
antes de qualquer tentativa de rede, com mensagem explícita.

## Segurança — estado atual

| Aspecto | Implementação |
|---|---|
| Hash de senha | bcrypt via passlib (`CryptContext`) |
| Token | JWT HS256, claims `sub` (email) + `role` (`admin`/`user`), expiração configurável (60 min) |
| Transporte do token | Header `Authorization: Bearer` |
| Armazenamento no cliente | `localStorage`, chave `@OculosVR:token` |
| CORS | Lista explícita de origens via `APP_CORS_ORIGINS` |
| Autorização | Papéis `admin` e `user`; `require_admin` lê o papel do banco a cada requisição; `POST /auth/register` exige admin; primeiro admin pelo comando `create-admin` (plano 008) |
| Refresh token | 🔴 Inexistente |
| Rate limiting | `POST /auth/login`: 5 falhas por IP + identificador em 15 min → `429`, em memória (plano 007) |

Fragilidades conhecidas estão registradas em
[implementacoes-futuras/](implementacoes-futuras/README.md).

## Lacunas arquiteturais

As cinco lacunas registradas em 2026-08-20 foram fechadas pelos planos da visão macro:

| Lacuna original | Como foi fechada |
|---|---|
| Nenhuma camada de domínio de turismo | Pontos, mídia, conexões e visitas (ADR-0007, planos 009, 010, 019; [DT-016](implementacoes-futuras/DT-016-modelagem-dominio-turismo.md) resolvida) |
| Nenhum contrato entre `vr-app` e `backend` | Rotas públicas `/public/...` sem token e `/media/...`, pela mesma origem ([06-contrato-api.md](06-contrato-api.md)) |
| Nenhuma estratégia de mídia | Upload pelo painel, disco + `/media` (ADR-0008, plano 013) |
| Nenhuma orquestração de ambiente | `docker-compose.yml` (plano 002) e produção com Caddy (ADR-0010, plano 023) |
| Nenhuma automação de qualidade | CI em todos os repositórios e `scripts/validate.sh` com E2E `@golden` |

O que segue em aberto é registrado em
[implementacoes-futuras/](implementacoes-futuras/README.md).
