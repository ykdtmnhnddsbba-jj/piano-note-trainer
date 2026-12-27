import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as SH from '../js/shop.js';
import { GSIZE } from '../js/garden-data.js';
import { gardenHtml, figureHtml, wearCardSrc, SPOT_XY, PLACES, homeArt } from '../js/garden.js';
import { AURA } from '../js/aura-data.js';
import { mergeSettings } from '../js/sync.js';

const rec = (d, ok, extra = {}) => ({ id: Math.random().toString(36), t: 1, d, ok, ms: 1500, c: 'treble', n: 'E4', ...extra });
const many = (d, n, ok = true) => Array.from({ length: n }, () => rec(d, ok));

test('音符：正解2・まちがい1、1日の上限、10問以上の日に+20、聞き取れなかった回は0', () => {
  assert.equal(SH.notesEarned([rec('2026-12-24', true), rec('2026-12-24', false), rec('2026-12-24', true, { v: 'fail' })]), 3);
  assert.equal(SH.notesEarned(many('2026-12-24', 10)), 20 + 20);
  assert.equal(SH.notesEarned(many('2026-12-24', 500)), SH.PAY.dayCap + SH.PAY.practiceDay);
});

test('音符：来た日・7日ごとのスタンプ・おつかい・レベルでもらえる', () => {
  const vis = Array.from({ length: 7 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  assert.equal(SH.notesEarned([], vis), 7 * 10 + 50);
  assert.equal(SH.notesEarned([], vis.concat(vis)), 7 * 10 + 50, '同じ日は1回だけ');
  assert.equal(SH.notesEarned([], [], 2), 60);
  assert.equal(SH.notesEarned([], [], 0, 5), 4 * SH.PAY.level);
});

test('買い物：音符がへる。たりない・持っている・季節外・売り物でない品は買えない', () => {
  const st = { vis: [], own: {} };
  const ans = many('2026-12-24', 60);   // 120 + 20 = 140
  const bal = () => { SH.settleNotes(st, ans); return SH.notesNow(st); };
  assert.equal(bal(), 140);
  const day = '2026-06-01';
  assert.equal(SH.buy(st, 'crown', { balance: bal(), owned: SH.ownedSet(st), day }), '音符がたりません');
  assert.equal(SH.buy(st, 'beret', { balance: bal(), owned: SH.ownedSet(st), day }), null);
  assert.equal(bal(), 40);
  assert.equal(SH.buy(st, 'beret', { balance: bal(), owned: SH.ownedSet(st), day }), 'もう持っています');
  assert.equal(SH.buy(st, 'snowman', { balance: 999, owned: SH.ownedSet(st), day }), 'いまは売っていません');
  assert.equal(SH.buy(st, 'snowman', { balance: 999, owned: SH.ownedSet(st), day: '2026-12-24' }), null);
  assert.equal(SH.buy(st, 'santa', { balance: 999, owned: SH.ownedSet(st), day: '2026-12-24' }), 'お店では買えません');
  assert.equal(SH.buy(st, 'nothing', { balance: 999, owned: SH.ownedSet(st), day }), 'ない品です');
});

test('ログインボーナス：1日1回。7日目に+50。季節に来るとおくり物。休んでもスタンプは消えない', () => {
  const st = {};
  const before = JSON.stringify(st), look = SH.visitOf(st, '2026-12-20');
  assert.equal(JSON.stringify(st), before, '見るだけでは、受け取ったことにならない');
  const r1 = SH.visit(st, '2026-12-20');
  assert.deepEqual(look, r1);
  assert.equal(r1.count, 1); assert.equal(r1.stamp, 1); assert.equal(r1.notes, 10);
  assert.deepEqual(r1.gifts.sort(), ['santa', 'xmastree']);
  assert.equal(SH.visit(st, '2026-12-20'), null);
  for (const d of ['2026-12-21', '2026-12-25', '2026-12-26', '2027-01-03', '2027-01-04']) SH.visit(st, d);
  const r7 = SH.visit(st, '2027-02-10');   // 間があいても7日目
  assert.equal(r7.stamp, 7); assert.equal(r7.notes, 60); assert.deepEqual(r7.gifts, []);
  assert.ok(SH.ownedSet(st).has('kagami') && SH.ownedSet(st).has('santa'));
  const g = { ...st, own: { santa: 't' } };
  SH.settleNotes(g, []);
  assert.equal(SH.notesNow(g), 7 * 10 + 50, 'おくり物は音符を使わない');
});

test('季節：年をまたぐ季節も判定できる。お店には季節の物がその季節だけ出る', () => {
  assert.ok(SH.inSeason('winter', '2027-02-28') && SH.inSeason('winter', '2026-12-01') && !SH.inSeason('winter', '2027-03-01'));
  assert.ok(SH.inSeason('newyear', '2026-12-31') && SH.inSeason('newyear', '2027-01-15') && !SH.inSeason('newyear', '2027-01-16'));
  assert.ok(SH.shopItems('2026-12-24').some(i => i.id === 'snowman'));
  assert.ok(!SH.shopItems('2026-07-01').some(i => i.id === 'snowman'));
});

test('引きつぎ：前のレベルとおつかいで手に入れていた物は、音符を使わずに持っている', () => {
  assert.deepEqual(SH.legacyOwned(1, 0), []);
  const l = SH.legacyOwned(30, 10);
  for (const id of ['bowtie', 'flowers', 'house', 'swing', 'sign', 'balloon']) assert.ok(l.includes(id), id);
  assert.ok(!l.includes('crown') && !l.includes('piano'));
  const st = { own: { bowtie: 't' } };
  SH.settleNotes(st, [], { legacy: l });
  assert.equal(SH.notesNow(st, l), 0);
  assert.ok(SH.ownedSet(st, { legacy: l }).has('house'));
});

test('同期：買った物と来た日は両方の端末の分を残す。音符は記録からの計算なので、二重にならない', () => {
  const a = { updated_at: '2026-12-24T10:00:00Z', own: { beret: '2026-12-24T09:00:00Z' }, vis: ['2026-12-23', '2026-12-24'], wear: { H: 'beret' } };
  const b = { updated_at: '2026-12-24T08:00:00Z', own: { bowtie: '2026-12-24T07:00:00Z', beret: '2026-12-24T08:30:00Z' }, vis: ['2026-12-22', '2026-12-24'] };
  const m = mergeSettings(a, b);
  assert.deepEqual(Object.keys(m.own).sort(), ['beret', 'bowtie']);
  assert.equal(m.own.beret, '2026-12-24T08:30:00Z', '早く買った方の時刻');
  assert.deepEqual(m.vis, ['2026-12-22', '2026-12-23', '2026-12-24']);
  assert.deepEqual(m.wear, { H: 'beret' });
  const m2 = mergeSettings(b, a);
  assert.deepEqual(Object.keys(m2.own).sort(), ['beret', 'bowtie']);
  assert.deepEqual(m2.vis, m.vis);
});

test('もようがえ：置き場所に合う物だけ置く。何も選んでいなければ、持っている物を高い順に並べる', () => {
  const owned = new Set(['kennel', 'house', 'flowers', 'mushroom', 'pond', 'beret']);
  const g = SH.gardenOf({ garden: null }, owned);
  assert.equal(g.house, undefined, '家は決まった場所にあるので、置き場所には入らない');
  assert.deepEqual([g.s1, g.s2, g.s3].sort(), ['flowers', 'mushroom', 'pond']);
  assert.ok(!Object.values(g).includes('beret'));
  assert.deepEqual(SH.gardenOf({ garden: { house: 'pond', s1: 'flowers', sky: 'balloon' } }, owned), { s1: 'flowers' });
  assert.deepEqual(SH.wearOf({ wear: { H: 'beret', N: 'bowtie', E: 'beret' } }, owned), { H: 'beret' });
});

test('絵：品にはすべて画像と大きさがあり、庭とがちゃんの絵がこわれずに組み立てられる', () => {
  for (const it of SH.ITEMS) {
    const f = SH.isWear(it) ? `img/gachan-art/w-${it.id}.webp` : `img/${SH.isRoom(it) ? 'room' : 'garden'}/${it.id}.webp`;
    assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
    if (!SH.isWear(it) && !SH.isRoom(it)) assert.ok(GSIZE[it.id], it.id);
  }
  for (const [sp] of SH.SPOTS) assert.ok(SPOT_XY[sp], sp);
  const all = new Set(SH.ITEMS.map(i => i.id));
  const garden = SH.gardenOf({ garden: null }, all);
  const wear = { H: 'crown', E: 'glasses', N: 'scarf', B: 'badge', C: 'cape' };
  for (const [hour, month] of [[6, 1], [12, 5], [17, 10], [23, 12]]) {
    const h = gardenHtml({ garden, wear, hour, month });
    assert.ok(!/NaN|undefined/.test(h));
    for (const m of h.matchAll(/src="([^"?]+)/g)) assert.ok(fs.existsSync(new URL('../' + m[1], import.meta.url)), m[1]);
  }
  const fig = figureHtml({ wear, face: 'happy' });
  assert.ok(fig.indexOf('w-cape') < fig.indexOf('gf-smile'), 'マントは体のうしろ');
  assert.ok(fig.indexOf('w-crown') > fig.indexOf('gf-smile'), 'かんむりは顔の上');
  assert.ok(fig.includes('f-happy'));
});

test('服の重なり：足もと→下の服→上の服→首→胸の順。前後2枚の物は、体のうしろにも出る', () => {
  const at = (w, ...ids) => { const h = figureHtml({ wear: w }); return ids.map(id => h.indexOf(`/${id}.webp`)); };
  const up = a => a.every((v, i) => v > 0 && (!i || v > a[i - 1]));
  assert.ok(up(at({ S: 'sneakers', P: 'jeans', T: 'hoodie', B: 'medal', H: 'cap' }, 'smile', 'w-sneakers', 'w-jeans', 'w-hoodie', 'w-medal', 'w-cap')));
  assert.ok(up(at({ P: 'jeans', S: 'boots' }, 'w-jeans', 'w-boots')), '長ぐつはズボンの上');
  assert.ok(up(at({ T: 'tee-stripe', P: 'overalls' }, 'w-tee-stripe', 'w-overalls')), 'オーバーオールはTシャツの上');
  assert.ok(up(at({ T: 'cardigan', P: 'overalls' }, 'w-overalls', 'w-cardigan')), '前をあけて着る上着は、その上');
  assert.ok(up(at({ T: 'gown', S: 'boots' }, 'w-boots', 'w-gown')), '長いドレスは、くつの上');
  assert.ok(up(at({ C: 'backpack', T: 'hoodie' }, 'w-backpack-b', 'smile', 'w-hoodie', 'w-backpack')));
  assert.ok(up(at({ C: 'angel' }, 'w-angel', 'smile')));
});

test('上下がつながった服：下の服とはいっしょに着ない。どちらも、あとから着た方が残る', () => {
  for (const id of SH.FULL) assert.equal(SH.ITEM[id].kind, 'T', id);
  const on = SH.dressUp({ P: 'jeans', H: 'cap' }, 'T', 'dress');
  assert.deepEqual([on.T, on.P, on.H], ['dress', '', 'cap']);
  const off = SH.dressUp({ T: 'dress' }, 'P', 'jeans');
  assert.deepEqual([off.T, off.P], ['', 'jeans']);
  assert.equal(SH.dressUp({ T: 'dress' }, 'P', '').T, 'dress', '下の服をぬいでも、そのまま');
  assert.equal(SH.dressUp({ P: 'jeans' }, 'T', 'hoodie').P, 'jeans', 'ふつうの上の服なら、ズボンはそのまま');
  assert.deepEqual(SH.wearOf({ wear: { T: 'dress', P: 'jeans' } }, new Set(['dress', 'jeans'])), { T: 'dress' });
});

test('まわりに漂う物：大きながちゃんではつぶが動き、小さながちゃんでは1枚の絵。使う絵はぜんぶある', () => {
  const has = h => { for (const m of h.matchAll(/src="([^"?]+)/g)) assert.ok(fs.existsSync(new URL('../' + m[1], import.meta.url)), m[1]); assert.ok(!/NaN|undefined/.test(h)); };
  const list = SH.ITEMS.filter(i => i.kind === 'A');
  assert.deepEqual(list.map(i => i.id).sort(), Object.keys(AURA).sort());
  for (const { id } of list) {
    const live = figureHtml({ wear: { A: id } }), mini = figureHtml({ wear: { A: id }, faces: ['smile'] });
    has(live); has(mini);
    assert.equal(live.split('class="au ').length - 1, AURA[id].parts.length);
    assert.ok(!mini.includes('class="au ') && mini.includes(`/w-${id}.webp`));
    for (const [, x, y, s] of AURA[id].parts) assert.ok(Math.abs(x - 47) - s / 2 > 24 || y + s / 2 < 14 || y > 70, `${id}：顔にかからない (${x},${y})`);
  }
  for (const it of SH.ITEMS.filter(SH.isWear)) { has(figureHtml({ wear: { [it.kind]: it.id } })); has(`src="${wearCardSrc(it.id)}"`); }
});

test('季節：一年のどの日にも季節の品があり、季節ごとに服と庭の物がそろっている', () => {
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10);
    const now = SH.ITEMS.filter(i => i.season && SH.inSeason(i.season, day));
    assert.ok(now.some(SH.isWear) && now.some(i => !SH.isWear(i) && !SH.isRoom(i)), day);
  }
  for (const i of SH.ITEMS) if (i.season) assert.ok(SH.SEASONS[i.season], i.id);
  for (const k of Object.keys(SH.SEASONS)) assert.ok(SH.ITEMS.some(i => i.season === k), k);
  assert.equal(new Set(SH.ITEMS.map(i => i.id)).size, SH.ITEMS.length, 'IDは重ならない');
});

test('季節の終わり：年をまたぐ季節も、最後の日と残りの日数が合う', () => {
  assert.equal(SH.seasonEnd('xmas', '2026-12-23'), '2026-12-25');
  assert.equal(SH.seasonLeft('xmas', '2026-12-25'), 0);
  assert.equal(SH.seasonEnd('winter', '2026-12-23'), '2027-02-28');
  assert.equal(SH.seasonEnd('winter', '2027-02-01'), '2027-02-28');
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10);
    for (const k of Object.keys(SH.SEASONS)) if (SH.inSeason(k, day)) {
      const n = SH.seasonLeft(k, day), end = SH.seasonEnd(k, day), next = new Date(Date.parse(end) + 864e5).toISOString().slice(0, 10);
      assert.ok(n >= 0 && n < 100 && SH.inSeason(k, end) && !SH.inSeason(k, next), `${k} ${day}`);
    }
  }
});

test('家：ひとつずつ大きくなる。音符がへり、通帳に払った数が残る。とばしては建てられない', () => {
  const st = { vis: [], own: {}, led: { 'a:test': 700 } };
  const stage = () => SH.homeStage(st), bal = () => SH.notesNow(st);
  assert.equal(stage(), 1);
  assert.equal(SH.buyHome(st, 3, { balance: bal(), stage: stage() }), 'ひとつ前の家のあとに建てられます');
  assert.equal(SH.buyHome(st, 2, { balance: bal(), stage: stage() }), null);
  assert.equal(stage(), 2); assert.equal(bal(), 700 - SH.HOMES[1].price);
  assert.equal(SH.buyHome(st, 2, { balance: bal(), stage: stage() }), 'もう建てました');
  assert.equal(SH.buyHome(st, 3, { balance: bal(), stage: stage() }), null);
  assert.equal(SH.buyHome(st, 4, { balance: bal(), stage: stage() }), '音符がたりません');
  const led = JSON.stringify(st.led);
  SH.settleNotes(st, []);
  assert.equal(JSON.stringify(st.led), led, '二重に払わない');
});

test('家：前に家の品を持っていた人は、その段階から始まり、損をしない。同期しても小さくならない', () => {
  assert.equal(SH.homeStage({ own: { kennel: 't' } }), 2);
  assert.equal(SH.homeStage({ own: {} }, { legacy: ['house', 'kennel'] }), 3);
  const a = { own: { 'home-2': 't' }, led: { 'a:x': 1000, 'b:home-2': 200 }, updated_at: '1' }, b = { own: { house: 't' }, led: { 'a:x': 1000, 'b:house': 420 }, updated_at: '2' };
  const m = mergeSettings(a, b);
  assert.equal(SH.homeStage(m), 3);
  assert.equal(SH.notesNow(m), 1000 - 420, 'はじめから3段階目の人は、2段階目の分を払わない');
  assert.equal(SH.homeStage(mergeSettings({ own: { 'home-2': 't', 'home-3': 't' }, updated_at: '1' }, { own: { 'home-2': 't' }, updated_at: '2' })), 3);
  assert.ok(!SH.shopItems('2026-12-24').some(i => i.kind === 'house'));
});

test('家と置き場所：いちばん大きい家も、がちゃんの道（よこ46%から）と、おくの置き場所に重ならない', () => {
  for (const h of SH.HOMES) assert.ok(GSIZE[h.id] && fs.existsSync(new URL(`../img/garden/${h.id}.webp`, import.meta.url)), h.id);
  for (let i = 2; i <= 5; i++) assert.ok(homeArt(i).w * homeArt(i).h > homeArt(i - 1).w * homeArt(i - 1).h);
  const right = 232 + homeArt(5).w / 2;
  assert.ok(right <= 0.46 * 1200 - 92, `家の右はし ${right}`);   // がちゃんの体のはば（しっぽと手をのぞく）
  for (const sp of ['big', 'tree', 'sky']) assert.ok(SPOT_XY[sp][3][0] > right - 1, sp);
  // 指でおす印：どれも十分に大きく、見えている庭（上の100は切れる）の中にあり、となりの印と間があいている
  const pads = Object.entries(SPOT_XY).map(([sp, v]) => [sp, v[3]]);
  for (const [sp, [x, y, w, h]] of pads) {
    assert.ok(w >= 170 && h >= 150 && x >= 0 && y >= 100 && x + w <= 1200 && y + h <= 900, sp);
    for (const [q, [x2, y2, w2, h2]] of pads) if (q !== sp) assert.ok(Math.max(x2 - x - w, x - x2 - w2, y2 - y - h, y - y2 - h2) >= 30, `${sp} と ${q}`);
  }
  assert.ok(gardenHtml({ home: 4 }).includes('home-4'));
});

test('もようがえ：物をほかの所へ置くと、もとの物と入れかわる。片づけもできる', () => {
  const g = { s1: 'flowers', s2: 'pond', big: 'swing' };
  assert.deepEqual(SH.placeAt(g, 's1', 'pond'), { s1: 'pond', s2: 'flowers', big: 'swing' });
  assert.deepEqual(SH.placeAt(g, 's3', 'pond'), { s1: 'flowers', s2: '', s3: 'pond', big: 'swing' });
  assert.deepEqual(SH.placeAt(g, 's1', ''), { s1: '', s2: 'pond', big: 'swing' });
  assert.deepEqual(g, { s1: 'flowers', s2: 'pond', big: 'swing' }, 'もとの並びは変えない（ためし置きに使う）');
  for (const [sp] of PLACES.garden.spots) assert.equal(PLACES.garden.rect(sp).length, 4);
});
