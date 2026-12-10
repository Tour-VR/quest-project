# 00 — Visão Geral do TourVR

> Última verificação contra o código: 2026-12-02 (plano 021)

## O produto

O **TourVR** é um sistema de tour do campus, com duas formas de visita sobre o mesmo
conteúdo curado e gerenciado por administradores através de um painel web.

**Tour AR presencial (celular).** QR Codes são afixados nos pontos do campus. O aluno chega
à biblioteca, lê o código, e recebe conteúdo sobre aquele lugar — a história do nome, fotos,
explicação. O mesmo padrão se repete nos demais pontos.

**Tour VR remoto (Meta Quest 3).** Para quem ainda não conhece o campus — calouro,
candidato do vestibular, visitante de outra cidade —, uma visita imersiva em 360° pelos
mesmos pontos.

A divisão por dispositivo é deliberada e está justificada na
[ADR-0006](08-decisoes-arquiteturais.md): leitura de QR exige acesso aos pixels da câmera,
que o navegador do Quest 3 não expõe ao JavaScript.

**Contexto:** projeto acadêmico desenvolvido por um grupo de alunos sob orientação
docente. Organização GitHub: [`Tour-VR`](https://github.com/Tour-VR).

## Composição do sistema

O sistema é dividido em quatro repositórios Git, sendo o principal um orquestrador que
agrega os demais como submódulos:

| Repositório | Papel | Documento |
|---|---|---|
| `quest-project` | Orquestrador: build, setup, documentação | [02](02-artefato-orquestrador.md) |
| `backend` | API REST — autenticação, dados, domínio | [03](03-artefato-backend.md) |
| `frontend` | Painel administrativo web | [04](04-artefato-frontend.md) |
| `vr-app` | App do visitante — modo AR (celular) e modo VR (Quest 3) | [05](05-artefato-vr-app.md) |

## Estado atual — leitura honesta

O sistema está **completo nas cinco fases** do plano macro
([`tasks/000-visao-macro-opcao-b.md`](tasks/000-visao-macro-opcao-b.md)). O administrador
cadastra os pontos do campus no painel, com fotos, panorama 360°, conexões entre pontos e
QR Code, e acompanha as visitas nas métricas. O visitante usa um único app web: no
celular, lê o QR Code do local e vê o conteúdo do ponto (modo AR); no Meta Quest 3 ou no
computador, visita o campus em 360° e passa de um ponto a outro pelas setas da cena, sem
sair do VR (modo VR).

| Frente | Estado |
|---|---|
| Autenticação (login, JWT, perfil, papéis `admin`/`user`) | ✅ Implementada e testada |
| Painel administrativo web | ✅ Completo — login, dashboard com métricas reais, pontos (criar, editar, publicar, despublicar, excluir), fotos e panorama por upload, conexões entre pontos, QR Codes (folha A4 e PNG), "Meu perfil" e gestão de usuários |
| Mídia (fotos e panoramas) | ✅ Upload pelo painel, gravado em disco e servido em `/media` (ADR-0008, plano 013) |
| **App do visitante — modo AR** | ✅ Tour presencial de ponta a ponta (planos 016 a 018): `/` lista os pontos, `/scan` lê o QR Code com a câmera do celular e `/p/<slug>` mostra nome, resumo, fotos e história, registrando a visita `ar` |
| **App do visitante — modo VR** | ✅ Tour remoto de ponta a ponta (planos 019 a 021): `/vr` lista os pontos com panorama e `/vr/<slug>` mostra a foto 360° em volta do visitante; setas e a lista "Ir para:" levam aos pontos vizinhos sem encerrar a sessão VR; cada ponto alcançado registra uma visita `vr` |
| Modelo de domínio do campus | ✅ Pontos, mídia, conexões e visitas (ADR-0007; [DT-016](implementacoes-futuras/DT-016-modelagem-dominio-turismo.md) resolvida) |
| Health check e diagnóstico de banco | ✅ Implementado |
| Orquestração de ambiente (compose, scripts) | ✅ Desenvolvimento (`docker-compose.yml`) e produção (`deploy/`, [11-implantacao](11-implantacao.md)) |
| CI/CD | ✅ CI em todos os repositórios · implantação manual por `scripts/deploy.sh` (ADR-0010) · `scripts/validate.sh` com E2E `@golden` |

## Escopo em números

Contados em 2026-12-02 (plano 021), na branch do plano: testes pela saída do
`pytest --collect-only` e do `vitest run`; endpoints pelo `/openapi.json` do backend;
linhas com `wc -l`.

| Métrica | Valor |
|---|---|
| Linhas de código de aplicação (backend `app/`) | 2942 |
| Linhas de código de teste (backend `tests/`) | 3456 |
| Linhas de código de aplicação (frontend `src/`, sem testes nem `.d.ts`) | 4230 |
| Linhas de código de aplicação (`vr-app` `src/`, sem testes nem `.d.ts`) | 1673 |
| Testes automatizados — backend (pytest) | 207 |
| Testes automatizados — painel (Vitest) | 206 |
| Testes automatizados — app do visitante (Vitest) | 144 |
| Cenários ponta a ponta (Playwright, `e2e/tests/`) | 22, dos quais 10 `@golden` |
| Endpoints REST expostos (`/openapi.json`) | 21 |

## Produto entregue

As cinco fases do plano macro foram entregues. Para testar o produto no óculos e para
demonstrá-lo em 5 minutos, siga o [roteiro de teste e demonstração no Quest
3](10-roteiro-teste-quest.md).

Próximas frentes possíveis estão na seção 8 (fora de escopo) do
[plano macro](tasks/000-visao-macro-opcao-b.md) e em
[`implementacoes-futuras/`](implementacoes-futuras/README.md). Continua em aberto o
registro formal da **autenticação do visitante** (ADR-0009), resolvida na prática pela
decisão de manter o conteúdo público.
