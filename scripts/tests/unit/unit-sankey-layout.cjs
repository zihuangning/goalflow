/* 单元 · 桑基布局：空视图、列坐标、叶高下限、父子包络与纵向间距
   运行：node scripts/tests/unit/unit-sankey-layout.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · sankeyLayout ==');

const SY = 58, SX = 46, NODEW = 15, COLGAP = 214, UH = 12.5, MINH = 22, LGAP = 15;
const colX = (depth) => SX + depth * (NODEW + COLGAP);

L.eq('空可见集返回 0 且不改节点', app.sankeyLayout([]), 0);

{
  const nodes = [
    { id: 'r', text: '根', im: 5, ur: 4 },
    { id: 'a', parentId: 'r', text: 'A', im: 5, ur: 4 },
    { id: 'b', parentId: 'r', text: 'B', im: 4, ur: 4 },
    { id: 'c', parentId: 'a', text: 'C', im: 5, ur: 3 },
  ];
  app.computeTree(nodes);
  const vis = app.buildView(nodes, 'all');
  const maxD = app.sankeyLayout(vis);
  const by = Object.fromEntries(vis.map((n) => [n.id, n]));
  L.eq('三层树最大深度为 2', maxD, 2);
  L.eq('根在第一列', by.r._x, colX(0));
  L.eq('中间层在第二列', [by.a._x, by.b._x], [colX(1), colX(1)]);
  L.eq('叶子在第三列', by.c._x, colX(2));
  L.eq('首叶从 SY 起排', by.c._y, SY);
  L.eq('价值 5 的叶高 = im×UH', by.c._h, 5 * UH);
  L.eq('价值 4 的叶高 = im×UH', by.b._h, 4 * UH);
  L.eq('第二叶紧接首叶高度加间距', by.b._y, SY + by.c._h + LGAP);
  L.eq('中间节点包住其子树', [by.a._y, by.a._h], [by.c._y, by.c._h]);
  L.eq('根包住全部可见子树', [by.r._y, by.r._h], [by.c._y, (by.b._y + by.b._h) - by.c._y]);
}

{
  const nodes = [
    { id: 'r', text: '根', im: 5, ur: 4 },
    { id: 'tiny', parentId: 'r', text: '低价值叶', im: 1, ur: 5 },
  ];
  app.computeTree(nodes);
  const vis = app.buildView(nodes, 'all');
  app.sankeyLayout(vis);
  const leaf = vis.find((n) => n.id === 'tiny');
  L.eq('低价值叶不低于 MINH', leaf && leaf._h, MINH);
  L.truthy('低价值 1×UH 本会低于下限', 1 * UH < MINH);
}

process.exit(L.summary('unit-sankey-layout') ? 1 : 0);
