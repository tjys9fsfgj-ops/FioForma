/**
 * Calça envelope. O contorno vem do molde "Waralee" do FreeSewing (MIT), já
 * convertido em polígonos em ../freesewing/waralee.json (ver LICENCA.md lá).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { bbox, shift, type Cmd, type Molde } from '../geometria';
import { BODY, SEAM_MM, SIZE_DASH, SIZES, type Size } from '../medidas';

type Points = [number, number][];
type Draft = { sizes: Record<Size, { hemMm: number; waistBandMm: number; seam: Points; cut: Points }> };

const dir = path.join(__dirname, '..', 'freesewing');
const draft = JSON.parse(readFileSync(path.join(dir, 'waralee.json'), 'utf8')) as Draft;
const license = readFileSync(path.join(dir, 'LICENCA.md'), 'utf8');

const toCmds = (points: Points): Cmd[] => [
  ...points.map(([x, y], i): Cmd => ({ op: i ? 'L' : 'M', x, y })),
  { op: 'Z' },
];

// um só deslocamento para todos os tamanhos, para os contornos ficarem encaixados
const all = bbox(SIZES.flatMap((size) => toCmds(draft.sizes[size].cut)));
const place = (points: Points) => shift(toCmds(points), -all.minX, -all.minY);

/** Tiras retas, deliberadamente longas: sobra se apara, falta não se emenda. */
const tie = (size: Size) => ({
  widthMm: BODY[size].waist * 10 + 300,
  heightMm: Math.round(2 * draft.sizes[size].waistBandMm) + 2 * SEAM_MM,
});

const hem = (draft.sizes.M.hemMm / 10).toFixed(1).replace('.', ',');
const band = (draft.sizes.M.waistBandMm / 10).toFixed(1).replace('.', ',');

export const calcaEnvelope: Molde = {
  number: '006',
  slug: 'calca-envelope',
  name: 'Calça Envelope',
  shortName: 'Calça Envelope',
  tagline: 'Calça ampla de amarrar, sem zíper e sem elástico. Confortável como uma saia.',
  description: `Calça transpassada de amarrar, no estilo das calças tailandesas, com barra abaixo do joelho. São duas peças iguais, uma costura no gancho e quatro tiras.

**O que você recebe**
- Molde da perna em tamanho real, do PP ao GG
- Medidas de corte das tiras
- PDF A4, plano de corte e passo a passo

**Crédito:** contorno gerado a partir do molde "Waralee", de Wouter Van Wageningen, do projeto de código aberto [FreeSewing](https://freesewing.eu) (licença MIT, incluída no PDF). Textos e montagem do arquivo: FioForma.`,
  priceCents: 0,
  category: 'calca',
  sizes: [...SIZES],
  yardageNote: 'comprimento único',
  credit: 'Contorno do molde "Waralee", de Wouter Van Wageningen — projeto FreeSewing (freesewing.eu), licença MIT:',
  licenseText: license.slice(license.indexOf('MIT License')).replace(/\n(?!\n)/g, ' ').replace(/\n/g, ' '),
  variants: [
    {
      id: 'unica',
      label: 'calça envelope',
      pieces: [
        {
          id: 'perna',
          name: 'Perna',
          cut: 'Corte 2× espelhadas',
          count: 2,
          onFold: false,
          grain: 'vertical',
          keepGrain: true,
          outlines: SIZES.map((size) => ({
            label: size,
            size,
            seam: place(draft.sizes[size].seam),
            cut: place(draft.sizes[size].cut),
            dash: SIZE_DASH[size],
          })),
        },
      ],
      directCuts: [
        {
          name: 'Tira de amarrar',
          cut: 'Corte 4×',
          count: 4,
          ...tie('M'),
          note: 'Comprimento = cintura + 30 cm. Apare o excesso depois de provar.',
          bySize: Object.fromEntries(SIZES.map((size) => [size, tie(size)])),
        },
      ],
    },
  ],
  chart: {
    title: 'Medidas do corpo',
    notes: 'Escolha pelo quadril. Por ser transpassada e de amarrar, a calça aceita folga na cintura.',
    rows: SIZES.map((size) => ({ size, waistCm: BODY[size].waist, hipCm: BODY[size].hip })),
  },
  fabric: 'Tecidos leves com bom caimento: viscose, rayon, linho leve ou tricoline fina.',
  notions: 'Linha.',
  steps: [
    { title: 'Corte', text: 'Dobre o tecido ponta com ponta (ao longo da largura, não ao meio no comprimento), direito com direito, e corte as duas pernas juntas, para saírem espelhadas. No molde, a frente fica à esquerda (cintura reta) e as costas à direita (cintura inclinada). Corte as quatro tiras.' },
    { title: 'Gancho', text: 'Com as pernas direito com direito, costure toda a curva em U, da cintura da frente à cintura das costas, a 1 cm. Faça uma segunda costura ao lado, dê piques na curva e chuleie.' },
    { title: 'Bordas laterais', text: `Em cada borda reta da frente e das costas, dobre 1 cm e depois ${hem} cm para o avesso e costure.` },
    { title: 'Barra', text: `Faça o mesmo na barra das duas pernas: 1 cm e depois ${hem} cm.` },
    { title: 'Tiras', text: 'Dobre cada tira ao meio no comprimento, direito com direito. Costure o lado longo e uma ponta, desvire e passe a ferro.' },
    { title: 'Cintura', text: `Prenda a ponta aberta de uma tira em cada canto da cintura, pelo avesso. Dobre 1 cm e depois ${band} cm, cobrindo as pontas, costure e reforce onde saem as tiras.` },
    { title: 'Como vestir', text: 'Amarre primeiro as costas, na frente do corpo. Depois puxe a frente entre as pernas, suba e amarre atrás. Ajuste o transpasse e apare as tiras se sobrar.' },
  ],
  faq: [
    { question: 'Preciso de zíper ou elástico?', answer: 'Não. A calça é ajustada só pelas tiras.' },
    { question: 'Esta calça é grátis mesmo?', answer: 'Sim. O contorno vem do projeto de código aberto FreeSewing, com crédito ao autor.' },
  ],
  flat: 'M30 22 H70 L86 96 H58 Q54 58 50 56 Q46 58 42 96 H14 Z M30 28 H70 M34 22 L26 44 M66 22 L74 44',
};
