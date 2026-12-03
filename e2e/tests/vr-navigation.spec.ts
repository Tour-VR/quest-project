import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import {
  addPanorama,
  createAdminUser,
  createPoint,
  getMetrics,
  loginPelaApi,
  publishPoint,
  uniqueSuffix,
  uploadMedia,
} from '../support/api';
import { URLS } from '../support/urls';

const PANORAMA_TESTE = fileURLToPath(new URL('../fixtures/panorama-teste.jpg', import.meta.url));

// Plano 021: troca de ponto pela lista "Ir para:" (mesma acao da seta da cena), sem
// desmontar a cena e com uma visita vr por ponto alcancado.
test('@golden visitante remoto navega da biblioteca para a cantina em 360', async ({
  page,
  request,
}) => {
  const admin = await createAdminUser(request);
  const token = await loginPelaApi(request, admin);
  const headers = { Authorization: `Bearer ${token}` };
  const suffix = uniqueSuffix();
  const slugA = `e2e-biblioteca-${suffix}`;
  const slugB = `e2e-cantina-${suffix}`;
  const nameA = 'Biblioteca 360';
  const nameB = 'Cantina 360';
  const panorama = await uploadMedia(request, token, PANORAMA_TESTE);
  const a = await createPoint(request, token, { slug: slugA, name: nameA });
  const b = await createPoint(request, token, { slug: slugB, name: nameB });
  for (const point of [a, b]) {
    await addPanorama(request, token, point.id, panorama);
    await publishPoint(request, token, point.id);
  }
  const linked = await request.put(`${URLS.api}/admin/points/${a.id}`, {
    data: { connections: [{ target_slug: slugB, label: 'Cantina', yaw_degrees: 90 }] },
    headers,
  });
  expect(linked.status()).toBe(200);
  const before = (await getMetrics(request, token)).visits_by_mode.vr;

  // Visitas registradas pela pagina para estes dois pontos: uma para cada.
  const recorded: string[] = [];
  page.on('response', (response) => {
    const req = response.request();
    const match = /^\/api\/public\/points\/([^/]+)\/visits$/.exec(new URL(req.url()).pathname);
    if (req.method() === 'POST' && match && response.status() === 201) recorded.push(match[1]);
  });

  await page.goto(`${URLS.visitante}/vr/${slugA}`);
  // Primeira carga da cena 3D (three.js sob demanda + panorama) e lenta com varios
  // navegadores em paralelo: prazo maior so aqui (ver DT-028).
  await expect(page.getByRole('heading', { name: nameA })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Cantina' }).click();
  await expect(page).toHaveURL(new RegExp(`/vr/${slugB}$`));
  await expect(page.getByRole('heading', { name: nameB })).toBeVisible();
  await expect(page.getByTestId('vr-canvas')).toBeVisible();

  // Voltar do navegador leva de novo a biblioteca, sem recarregar a pagina.
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/vr/${slugA}$`));
  await expect(page.getByRole('heading', { name: nameA })).toBeVisible();

  // Outros testes registram visitas em paralelo: o total vr sobe pelo menos 2.
  await expect
    .poll(async () => (await getMetrics(request, token)).visits_by_mode.vr)
    .toBeGreaterThanOrEqual(before + 2);
  // ida (biblioteca, cantina) e volta (biblioteca de novo): cada ponto alcancado conta
  await expect.poll(() => recorded).toEqual([slugA, slugB, slugA]);
});
