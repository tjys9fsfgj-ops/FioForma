import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bbox, cuttingLayout, placedCmds } from '../geometria';
import { BODY, SIZES } from '../medidas';
import { moldes } from '../moldes/index';
import { A0_FORMAT_VARIANTS, renderA4 } from '../pdf';
import { envelopeSvg } from '../svg';

const calca = moldes.find((m) => m.slug === 'calca-envelope')!;

describe('calça envelope', () => {
  it('é grátis, vai de PP a GG e credita o FreeSewing na loja e no PDF', () => {
    assert.ok(calca, 'molde não cadastrado');
    assert.equal(calca.priceCents, 0);
    assert.equal(calca.category, 'calca');
    assert.deepEqual(calca.sizes, [...SIZES]);
    assert.match(calca.description, /FreeSewing/);
    assert.match(calca.description, /Wouter Van Wageningen/);
    assert.match(calca.credit ?? '', /FreeSewing/);
    assert.match(calca.licenseText ?? '', /Copyright \(c\) 2022 Joost De Cock[\s\S]*THE SOFTWARE IS PROVIDED "AS IS"/);
  });

  it('a peça cresce a cada tamanho', () => {
    const [perna] = calca.variants[0].pieces;
    const areas = SIZES.map((size) => {
      const b = bbox(perna.outlines.find((o) => o.size === size)!.cut);
      return (b.maxX - b.minX) * (b.maxY - b.minY);
    });
    assert.deepEqual(areas, [...areas].sort((a, b) => a - b));
    assert.equal(perna.count, 2);
  });

  it('o plano de corte não gira a perna contra o fio', () => {
    for (const size of SIZES) {
      const original = bbox(calca.variants[0].pieces[0].outlines.find((o) => o.size === size)!.cut);
      const pernas = cuttingLayout(calca.variants[0], size)
        .flatMap((lane) => lane.placed)
        .filter((p) => p.item.name.startsWith('Perna'));
      assert.equal(pernas.length, 2);
      for (const p of pernas) {
        assert.equal(p.rotated, false, size);
        const b = bbox(placedCmds(p)!);
        assert.ok(Math.abs(b.maxX - b.minX - (original.maxX - original.minX)) < 1);
      }
    }
  });

  it('quatro tiras, com 30 cm a mais que a cintura', () => {
    const [tira] = calca.variants[0].directCuts;
    assert.equal(tira.count, 4);
    for (const size of SIZES) assert.equal(tira.bySize![size]!.widthMm, BODY[size].waist * 10 + 300);
  });

  it('sai em A4; não promete A0 porque a peça é mais larga que a folha', async () => {
    assert.deepEqual(A0_FORMAT_VARIANTS(calca), []);
    const a4 = await renderA4(calca, 'unica');
    assert.ok(a4.tiles.length > 12);
  });
});

describe('capa com nome em duas linhas', () => {
  it('deixa folga entre "Modelo nº" e o nome', () => {
    for (const m of moldes) {
      const ys = [...envelopeSvg(m).matchAll(/<text x="450" y="(\d+)"[^>]*?font-size="(\d+)"/g)].map((r) => ({ y: +r[1], size: +r[2] }));
      const modelo = ys.find((t) => t.y === 205)!;
      const nome = ys.find((t) => t.size === 80)!;
      // topo das maiúsculas ≈ linha de base − 0,75 × corpo
      assert.ok(nome.y - 0.75 * nome.size - modelo.y >= 20, m.slug);
    }
  });
});
