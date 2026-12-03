# DT-028 — E2E do app do visitante estoura o prazo de 5 s com 6 navegadores em paralelo

| | |
|---|---|
| **Status** | Aberta |
| **Prioridade** | P2 |
| **Esforço** | Baixo |
| **Artefato** | Orquestrador |
| **Registrada em** | 2026-12-02 |
| **Depende de** | nada |

## Contexto

O Playwright roda a suíte com 6 navegadores ao mesmo tempo (`Running 22 tests using 6
workers`). Os cenários que abrem a cena 360° desenham WebGL por software no Chromium
*headless*, e o servidor de desenvolvimento do `vr-app` no Docker entrega o three.js sob
demanda. Com tudo em paralelo, a primeira carga de uma página do visitante passa dos 5 s
de prazo padrão do `expect` e o cenário falha sem defeito no código.

## Evidência

Durante a execução do plano 021, em 2026-12-02 (máquina com 12 processadores lógicos,
Docker Desktop recém-iniciado):

```
e2e/tests/vr-scene.spec.ts:40           expect(getByTestId('vr-canvas')).toBeVisible() — tela em "Carregando…"
e2e/tests/golden-path-campus.spec.ts:56 aba do visitante: page.waitForResponse: Test ended
```

- Com o `vr-app` na `main` (antes do plano 021) e sem o cenário novo, `bash
  scripts/e2e.sh` falhou nos **mesmos dois** cenários: o problema é anterior ao plano.
- Os três cenários do visitante (`golden-path-campus`, `vr-scene` e `vr-navigation`)
  passam rodando sozinhos (`--workers=1`).
- Com `--workers=2`, duas rodadas da suíte inteira: `vr-scene` falhou em uma delas pelo
  mesmo motivo (e `painel-base` "token inválido" nas duas, já registrado na
  [DT-024](DT-024-e2e-token-invalido-instavel.md)).

## Impacto

`bash scripts/validate.sh` termina com erro numa máquina comum, e o aluno perde tempo
procurando um defeito que não existe. Pior: acostuma a turma a ignorar E2E vermelho.

## Proposta

Uma das duas, a decidir no plano:

1. Fixar `workers` em `e2e/playwright.config.ts` (por exemplo, 2 ou metade dos
   processadores), aceitando uma suíte um pouco mais lenta; ou
2. Dar prazo maior à **primeira** carga das páginas do visitante, como o plano 021 fez em
   `e2e/tests/vr-navigation.spec.ts` (`toBeVisible({ timeout: 15_000 })`), em
   `vr-scene.spec.ts` e `golden-path-campus.spec.ts`.

## Critérios de aceite

- [ ] `bash scripts/e2e.sh` passa três vezes seguidas, logo após `docker compose up`, na
  configuração padrão

## Notas

Relacionada à [DT-025](DT-025-vite-vr-app-observa-coverage.md) (servidor do `vr-app` no
Docker observando `coverage/`), que também derruba o E2E do visitante, mas por outro
motivo: lá o servidor para de responder; aqui ele responde, só que devagar.
