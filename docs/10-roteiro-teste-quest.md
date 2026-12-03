# 10 — Roteiro de teste e demonstração no Meta Quest 3

> Para quem **nunca usou** o óculos. Siga os passos na ordem, sem pular.
> Criado no plano 021 · Última verificação contra o código: 2026-12-02

O que você vai testar: a **visita remota** do TourVR. O visitante coloca o óculos, abre um
ponto do campus em 360° e passa de um lugar a outro apontando o controle para os círculos
com nome de lugar (as *setas*), sem sair do modo imersivo. A parte técnica está em
[05-artefato-vr-app.md](05-artefato-vr-app.md#modo-vr).

---

## 1. Antes de começar

Confira os três itens. Se algum faltar, resolva antes de seguir.

- [ ] **Quest 3 carregado**, com mais de 50% de bateria.
- [ ] **Mesma rede Wi-Fi** no óculos e no computador (rede de visitantes costuma isolar os
  aparelhos: prefira a rede do laboratório ou um roteador próprio).
- [ ] **Conteúdo cadastrado no painel**: pelo menos **dois pontos publicados com
  panorama** e **uma conexão** entre eles (por exemplo, Biblioteca → Cantina com ângulo
  90). Cada ponto precisa de uma foto 360° em 2:1, de no máximo 4096 × 2048 px.

## 2. Preparar o computador

1. Na raiz do projeto (`quest-project`), suba o sistema:

   ```bash
   docker compose up -d
   ```

2. Em **outro terminal**, ligue o app do visitante em HTTPS (o óculos só entra em VR em
   endereço seguro):

   ```bash
   cd services/vr-app
   npm run dev:https
   ```

3. Descubra o IP do computador: no PowerShell, rode `ipconfig` e anote o
   **"Endereço IPv4"** da placa Wi-Fi (algo como `192.168.0.15`).
4. **Firewall do Windows:** na primeira vez, aparece um aviso pedindo acesso para o
   **Node.js**. Marque **redes privadas** e clique em **Permitir**.
5. Confira no próprio computador: abra `https://localhost:3001/vr` no navegador. A lista
   de pontos com visita 360° precisa aparecer.

## 3. No óculos

1. Ligue o Quest (botão na lateral esquerda, segure 3 segundos).
2. Ajuste a **faixa** da cabeça até o óculos ficar firme, e a **distância das lentes**
   (roda embaixo do óculos) até a imagem ficar nítida.
3. Quando o óculos pedir o **limite** (*guardian*), escolha **Estacionário**: a visita é
   feita parado em pé ou sentado.

## 4. Abrir o app

1. Aperte o **botão Meta** (o do logotipo, no controle direito) para abrir o menu.
2. Abra o app **Navegador** (*Browser*).
3. Aponte o controle para a **barra de endereço** e aperte o gatilho: aparece o teclado
   virtual.
4. Digite `https://<IP>:3001/vr`, trocando `<IP>` pelo número anotado no passo 2.3, e
   confirme.

## 5. Aceitar o certificado

Na primeira vez, o navegador avisa **"Sua conexão não é particular"**. É esperado: o
certificado é feito na hora pelo computador.

1. Toque em **Avançado**.
2. Toque em **Continuar para <IP> (não seguro)**.

Isso só é pedido uma vez por endereço.

## 6. Entrar em VR

1. Na lista, escolha o ponto de partida (por exemplo, a Biblioteca).
2. Toque no botão azul **Entrar em VR**.
3. Se o óculos pedir permissão, **permita**.

O panorama envolve você. À frente, abaixo dos olhos, aparece um painel escuro com o nome e
o resumo do ponto.

## 7. Navegar

1. Olhe em volta até achar um **círculo branco com o nome de um lugar** (fica um pouco
   abaixo da linha dos olhos).
2. Aponte o **controle direito** para o círculo: ele cresce e fica mais forte.
3. Aperte o **gatilho** (dedo indicador).

Você continua no VR e o panorama troca para o lugar escolhido. Se o lugar não puder ser
aberto, o painel mostra "Não foi possível abrir <nome>." por 4 segundos, e você continua
onde estava.

## 8. Sair

1. Aperte o **botão Meta** e escolha sair do modo imersivo.
2. Feche a aba do navegador.

## 9. Quadro de verificação

Preencha com ✔ ou ✖ e anote o que viu. Tire uma foto do quadro e mande no grupo; no PR do
plano, cole o quadro preenchido.

| # | Verificação | ✔ / ✖ | Observação |
|---|---|---|---|
| 1 | Panorama nítido (sem blocos nem borrão forte) | | |
| 2 | O centro da foto fica à frente ao entrar | | |
| 3 | Painel com nome e resumo legível | | |
| 4 | Setas na direção certa (90° à direita, −90° à esquerda, 180° atrás) | | |
| 5 | Trocar de ponto pela seta **sem sair do VR** | | |
| 6 | Nenhum enjoo ou travamento perceptível | | |
| 7 | As visitas aparecem nas métricas do painel (modo `vr`) | | |

## 10. Problemas comuns

| Problema | Causa provável | O que fazer |
|---|---|---|
| Não abre a página | IP errado ou Wi-Fi diferente | Conferir o IP no computador; óculos e computador na mesma rede |
| Botão "Entrar em VR" não aparece | Página em `http://` | Usar `https://` e aceitar o certificado |
| Tela preta no VR | Panorama maior que 4096 px | Reenviar a imagem em 4096 × 2048 |
| Seta no lugar errado | Ângulo cadastrado errado | Ajustar o ângulo da conexão no painel |
| Página não carrega no celular, mas carrega no PC | Firewall do Windows | Permitir Node.js em rede privada |

## 11. Roteiro de demonstração (5 minutos)

Para banca, visita ou apresentação. Deixe tudo dos passos 1 e 2 pronto antes.

1. **Painel (1 min).** Abra o painel em `http://localhost:3000`, mostre um ponto
   cadastrado e o QR Code dele impresso.
2. **Celular (1 min).** Escaneie o QR com a câmera do celular e mostre a página do ponto
   (modo AR, visita presencial).
3. **Óculos (2 min).** Coloque o óculos em um voluntário já em `https://<IP>:3001/vr`,
   com o ponto aberto. Ele toca em **Entrar em VR** e navega entre dois pontos pelas
   setas.
4. **Métricas (1 min).** Volte ao painel e mostre as visitas `ar` e `vr` nas métricas.
