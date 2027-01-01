/**
 * Gera waralee.json: o contorno da calça envelope "Waralee" do FreeSewing
 * (licença MIT, ver LICENCA.md) para os tamanhos PP a GG da FioForma.
 *
 * O FreeSewing NÃO é dependência do projeto (os pacotes 5.0.0 não declaram
 * tudo de que precisam). Para refazer, numa pasta vazia fora do repositório:
 *
 *   npm i --legacy-peer-deps @freesewing/core@5.0.0 @freesewing/waralee@5.0.0 \
 *     @freesewing/models@5.0.0 @freesewing/config@5.0.0 @freesewing/plugin-transform@5.0.0
 *   cp <repo>/scripts/moldes/freesewing/gerar-waralee.mjs .
 *   node gerar-waralee.mjs > <repo>/scripts/moldes/freesewing/waralee.json
 */
import * as models from '@freesewing/models';
import { Waralee } from '@freesewing/waralee';

// Cintura e quadril são os da tabela FioForma (medidas.ts). As medidas verticais
// (entrepernas, altura do gancho, cintura–quadril) vêm do tamanho padrão do
// FreeSewing mais próximo (cisFemaleAdultNN).
const SIZES = {
  PP: { base: 28, waist: 620, seat: 880 },
  P: { base: 30, waist: 660, seat: 920 },
  M: { base: 32, waist: 700, seat: 960 },
  G: { base: 34, waist: 760, seat: 1020 },
  GG: { base: 38, waist: 820, seat: 1080 },
};

const SEGMENTS = 24;
const round = (v) => Math.round(v * 10) / 10;

/** Converte o caminho em um polígono (curvas viram segmentos retos). */
function polygon(path) {
  if (path.ops.filter((o) => o.type === 'move').length !== 1) throw new Error('caminho com mais de um trecho');
  const points = [];
  let last;
  const push = (p) => {
    const q = [round(p.x), round(p.y)];
    const prev = points[points.length - 1];
    if (!prev || Math.hypot(q[0] - prev[0], q[1] - prev[1]) >= 0.5) points.push(q);
  };
  for (const op of path.ops) {
    if (op.type === 'close') continue;
    if (op.type === 'curve') {
      for (let i = 1; i <= SEGMENTS; i += 1) {
        const t = i / SEGMENTS;
        const u = 1 - t;
        const at = (k) => u ** 3 * last[k] + 3 * u * u * t * op.cp1[k] + 3 * u * t * t * op.cp2[k] + t ** 3 * op.to[k];
        push({ x: at('x'), y: at('y') });
      }
    } else push(op.to);
    last = op.to;
  }
  return points;
}

const sizes = {};
for (const [size, { base, waist, seat }] of Object.entries(SIZES)) {
  const model = models[`cisFemaleAdult${base}`];
  const measurements = {
    waist,
    seat,
    waistBack: waist / 2,
    inseam: model.inseam,
    crotchDepth: model.crotchDepth,
    waistToHips: model.waistToHips,
  };
  const pattern = new Waralee({
    measurements,
    options: { frontPocket: false, backPocket: false },
    sa: 10,
    expand: true,
    only: ['waralee.pants'],
  });
  pattern.draft();
  const store = pattern.setStores[0];
  if (store.logs.error.length) throw new Error(store.logs.error.join('\n'));
  const pants = pattern.parts[0]['waralee.pants'];
  sizes[size] = {
    measurements,
    hemMm: round(store.get('hem')),
    waistBandMm: round(store.get('waistBand')),
    seam: polygon(pants.paths.seam),
    cut: polygon(pants.paths.sa),
  };
}

console.log(JSON.stringify({ design: '@freesewing/waralee', version: '5.0.0', sizes }));
