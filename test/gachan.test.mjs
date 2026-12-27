import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/gachan.js';
import { LINES } from '../js/gachan-lines.js';

const rec = (ok, ms = 2000, extra = {}) => ({ id: Math.random().toString(36), t: 1, d: '2026-12-19', ok, ms, c: 'treble', n: 'E4', ...extra });

test('経験値：正解10・まちがい2・速い正解+3・聞き取れなかった回は0', () => {
  assert.equal(G.expOf([rec(true), rec(false), rec(true, 1000), rec(false, 0, { v: 'fail' })]), 10 + 2 + 13);
});

test('経験値：30問以上の日に+100、タイムアタックの自己ベスト更新（5問以上）に+50', () => {
  const day = Array.from({ length: 30 }, () => rec(false));
  assert.equal(G.expOf(day), 60 + 100);
  const run = (id, n, t) => Array.from({ length: n }, () => rec(true, 2000, { ta: id, tk: 'k', t, d: 'x' + id }));
  // 6問 → 更新(+50)、4問 → 更新なし、8問 → 更新(+50)
  const a = [...run('a', 6, 1), ...run('b', 4, 2), ...run('c', 8, 3)];
  assert.equal(G.expOf(a), 18 * 10 + 100);
});

test('レベル：必要経験値は100から25ずつ増える。最大99', () => {
  assert.deepEqual(G.levelOf(0), { level: 1, into: 0, need: 100, exp: 0 });
  assert.equal(G.levelOf(99).level, 1);
  assert.equal(G.levelOf(100).level, 2);
  assert.equal(G.levelOf(100 + 125).level, 3);
  assert.equal(G.levelOf(10 ** 9).level, 99);
  assert.equal(G.levelOf(10 ** 9).need, 0);
});

test('ごほうび：レベルごとに身につけるもの・家・ごはん・庭がふえる（がちゃん本人は育たない）', () => {
  assert.deepEqual(G.stateAt(1), { tiger: G.FORM, hut: 'box', food: 'milk', acc: [], garden: [], huts: ['box'], foods: ['milk'] });
  const s30 = G.stateAt(30);
  assert.equal(s30.tiger, G.FORM);
  for (const lv of [1, 10, 25, 50, 99]) assert.equal(G.stateAt(lv).tiger, G.FORM);
  assert.ok(!G.UNLOCKS.some(u => u.kind === 'tiger'), '姿が変わるごほうびはない');
  for (let i = 1; i < G.UNLOCKS.length; i++) assert.ok(G.UNLOCKS[i - 1].lv <= G.UNLOCKS[i].lv, 'レベル順');
  assert.equal(s30.hut, 'house');
  assert.equal(s30.food, 'stand');
  assert.deepEqual(s30.acc, ['bowtie', 'bell', 'beret', 'bluescarf', 'scarf', 'phones', 'badge', 'glasses']);
  assert.ok(s30.garden.includes('pond') && !s30.garden.includes('lamps'));
  assert.equal(G.applyLook(G.stateAt(99), null).legend, true);
  assert.equal(G.applyLook(G.stateAt(99), { equip: { fur: '' } }).legend, false, '金の縞もようははずせる');
  assert.equal(G.applyLook(G.stateAt(98), { equip: { fur: 'goldfur' } }).legend, false, 'まだ持っていない');
  assert.equal(G.nextUnlock(30).lv, 33);
  assert.equal(G.nextUnlock(99), null);
  assert.deepEqual(G.unlocksBetween(14, 16).map(u => u.id), ['scarf', 'hut']);
});

test('ドット絵：3つの大きさの虎は左右対称で、行の長さがそろっている', () => {
  for (const [name, sp] of Object.entries(G.SPRITES)) {
    for (const row of sp) {
      assert.equal(row.length, sp[0].length, name);
      const norm = row.replace(/s/g, 'e');  // 目の光は左右とも左上なので、光を除いて左右対称を確かめる
      assert.equal(norm, [...norm].reverse().join(''), name + ' 左右対称');
      for (const ch of row) assert.ok(ch === '.' || G.PAL[ch], `${name}: 色 ${ch}`);
    }
  }
});

test('庭の絵：どのレベル・時間・季節でも画面からはみ出さず、SVGとして組み立てられる', () => {
  const walk = (items, f) => items.forEach(it => (it.group ? walk(it.items, f) : f(it)));
  for (const lv of [1, 5, 10, 16, 25, 33, 45, 65, 99]) {
    for (const hour of [2, 6, 13, 17, 19, 22]) {
      for (const month of [1, 4, 7, 10]) {
        const { items } = G.sceneItems(lv, { hour, month, look: { style: 'classic' } });
        walk(items, it => {
          assert.ok(it.x + it.w > 0 && it.x < G.SCENE_W && it.y + it.h > 0 && it.y < G.SCENE_H + 2, `Lv${lv} ${hour}時 ${month}月 ${JSON.stringify(it)}`);
          assert.match(it.c, /^#[0-9a-f]{6}$/i);
          if (it.o !== undefined) assert.ok(it.o > 0 && it.o < 1);
        });
      }
    }
    const svg = G.sceneSvg(lv, { hour: 12, month: 6, look: { style: 'classic' } });
    assert.match(svg, /^<svg[^>]*viewBox="0 0 128 64"/);
    assert.ok(svg.includes('gc-eyes-closed') && svg.includes('gc-tail-b'));
  }
});

test('台詞：1000以上、重複なし、短め、場面がそろっている', () => {
  const all = Object.values(LINES).flat();
  assert.ok(all.length >= 1000, `台詞 ${all.length}`);
  assert.equal(new Set(all).size, all.length);
  for (const t of all) assert.ok(t.length <= 40, t);
  for (const k of ['morning', 'day', 'evening', 'night', 'latenight', 'spring', 'summer', 'autumn', 'winter', 'mon', 'sun', 'first', 'comeback',
    'streak', 'streak_wait', 'goal_done', 'goal_near', 'levelup', 'levelup_plain', 'idle', 'tips', 'cheer', 'tap', 'garden',
    'res_perfect', 'res_great', 'res_good', 'res_tough', 'res_fast', 'ta_new', 'ta_done', 'combo', 'miss', 'motif', 'members', 'imp', 'ev_gachan_birthday', 'ev_debut', 'ev_departure', 'ev_period']) assert.ok(LINES[k] && LINES[k].length >= 5, k);
  // 使える置きかえ文字だけ
  for (const t of all) for (const m of t.matchAll(/\{(\w+)\}/g)) assert.ok(['days', 'next', 'goal', 'left', 'lv', 'unlock', 'rate', 'sec', 'n', 'best', 'gap', 'combo', 'quest', 'streak', 'deco'].includes(m[1]), t);
});

test('台詞：庭にまだないものの話はしない', () => {
  const lv1 = G.stateAt(1), lv60 = G.stateAt(60);
  assert.equal(G.allowed('池の魚とは…ライバル関係。', lv1), false);
  assert.equal(G.allowed('池の魚とは…ライバル関係。', lv60), true);
  assert.equal(G.allowed('池があったら魚と遊べるのになあ。', lv60), false);
  assert.equal(G.allowed('いつか噴水のある庭にしたい。', lv60), false);
  assert.equal(G.allowed('庭のちょうちょ、オレの友だちなんだ。', lv60), false);
  assert.equal(G.allowed('小屋の窓から見る夕日がいちばん好き。', lv1), false);
});

test('台詞の選び方：レベルアップ・はじめて・ひさしぶりが優先、置きかえ文字が埋まる', () => {
  const rng = () => 0.42;
  const base = { level: 16, seenLevel: 16, now: new Date(2026, 11, 19, 21), total: 50, daysSince: 0, streak: { days: 4, doneToday: true }, today: 12, goal: 30 };
  const up = G.homeLine(LINES, { ...base, seenLevel: 14 }, { rng });
  assert.equal(up.cat, 'levelup');
  assert.ok(up.levelUp);
  assert.equal(G.homeLine(LINES, { ...base, total: 0 }, { rng }).cat, 'first');
  const back = G.homeLine(LINES, { ...base, today: 0, daysSince: 5 }, { rng });
  assert.equal(back.cat, 'comeback');
  assert.ok(!/\{/.test(back.text));
  for (let i = 0; i < 200; i++) {
    const l = G.homeLine(LINES, base);
    assert.ok(l && l.text && !/\{\w+\}/.test(l.text), JSON.stringify(l));
  }
  const r = G.resultLine(LINES, { level: 3, rate: 1, answered: 10, correct: 10, avgMs: 3000 }, { rng });
  assert.equal(r.cat, 'res_perfect');
  const ta = G.resultLine(LINES, { level: 3, ta: true, newRecord: true, correct: 14, best: 12 }, { rng });
  assert.equal(ta.cat, 'ta_new');
  assert.ok(ta.text && !/\{\w+\}/.test(ta.text));
  // 最近言った台詞は避ける
  const once = G.pickLine(LINES, 'tap', G.stateAt(1), { rng });
  const again = G.pickLine(LINES, 'tap', G.stateAt(1), { rng, recent: [once.raw] });
  assert.notEqual(once.raw, again.raw);
});

test('行事の日付', () => {
  assert.equal(G.eventOf(new Date(2026, 11, 24)), 'ev_christmas');
  assert.equal(G.eventOf(new Date(2027, 0, 1)), 'ev_newyear');
  assert.equal(G.eventOf(new Date(2026, 6, 7)), 'ev_tanabata');
  assert.equal(G.eventOf(new Date(2026, 5, 10)), null);
  assert.equal(G.eventOf(new Date(2027, 11, 19), '2026-12-19'), 'ev_birthday_app');
  assert.equal(G.timeCategory(2), 'latenight');
  assert.equal(G.timeCategory(8), 'morning');
});

test('モチーフの特別な日：6月29日は誕生日、8月18日は記念日。飾りも出る', () => {
  assert.equal(G.eventOf(new Date(2027, 5, 29)), 'ev_gachan_birthday');
  assert.equal(G.eventOf(new Date(2027, 7, 18)), 'ev_debut');
  assert.equal(G.eventOf(new Date(2027, 4, 29)), 'ev_departure');
  assert.equal(G.eventOf(new Date(2027, 11, 14)), 'ev_period');
  const dot = { style: 'classic' };
  const bd = G.sceneSvg(10, { hour: 12, month: 6, date: new Date(2027, 5, 29), look: dot });
  const usual = G.sceneSvg(10, { hour: 12, month: 6, date: new Date(2027, 5, 28), look: dot });
  assert.ok(bd.length > usual.length);
  assert.ok(G.sceneSvg(10, { hour: 12, month: 8, date: new Date(2027, 7, 18), look: dot }).includes('#9a7cff'));
  assert.ok(G.sceneSvg(10, { hour: 12, month: 6, date: new Date(2027, 5, 29) }).includes('ev-balloons') && G.sceneSvg(10, { hour: 12, month: 8, date: new Date(2027, 7, 18) }).includes('ev-pennants'));
  // 誕生日は特別な台詞がよく出る
  const ctx = { level: 10, seenLevel: 10, now: new Date(2027, 5, 29, 12), total: 50, daysSince: 0, streak: { days: 2, doneToday: true }, today: 5, goal: 30 };
  let n = 0;
  let seed = 9;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) if (G.homeLine(LINES, ctx, { rng }).cat === 'ev_gachan_birthday') n++;
  assert.ok(n > 90, String(n));   // 重み 70 / 全体 約200 → だいたい3分の1以上
  assert.equal(G.allowed('マフラーとヘッドホン、合わせ方にこだわってるんだ。', G.stateAt(16)), false);
  assert.equal(G.allowed('マフラーとヘッドホン、合わせ方にこだわってるんだ。', G.stateAt(20)), true);
});

test('時刻に合わない台詞（夜に「朝」の話など）は、時間帯以外の場面では出さない', () => {
  assert.equal(G.fitsHour('土曜の朝って、なんかいいよね。', 22), false);
  assert.equal(G.fitsHour('土曜の朝って、なんかいいよね。', 8), true);
  assert.equal(G.fitsHour('日曜の夜はちょっとさみしい。オレがいるから大丈夫。', 13), false);
  assert.equal(G.fitsHour('朝顔が咲いた。ラッパみたいな形だ。', 22), true);
  const ctx = { level: 5, seenLevel: 5, now: new Date(2026, 11, 19, 22, 30), total: 50, daysSince: 0, streak: { days: 2, doneToday: true }, today: 5, goal: 30 };
  for (let i = 0; i < 400; i++) {
    const l = G.homeLine(LINES, ctx);
    if (!['morning', 'day', 'evening', 'night', 'latenight'].includes(l.cat)) assert.ok(G.fitsHour(l.raw, 22), l.raw);
  }
  // メンバーの台詞とガオガオガオ
  assert.ok(LINES.members.some(t => t.includes('椿くん、なにしてるかなぁ')));
  assert.ok(Object.values(LINES).flat().filter(t => t.includes('ガオガオガオ')).length >= 10);
});

test('ボスの台詞とIMP.カラーの台詞がある', async () => {
  const { LINES } = await import('../js/gachan-lines.js');
  assert.ok(LINES.boss.length >= 20);
  assert.ok(LINES.imp.some(t => t.includes('7色')));
});

test('着せ替え：場所ごとに1つ。手に入れていないものは身につけない。庭のものは隠せる', () => {
  const st = G.stateAt(30);
  const d = G.applyLook(st, null);
  assert.deepEqual(d.acc.sort(), ['badge', 'beret', 'glasses', 'phones', 'scarf'].sort());   // くびは、いちばん新しいマフラー
  const l = G.applyLook(st, { equip: { neck: 'bowtie', head: '', ears: 'phones', chest: '' } });
  assert.deepEqual(l.acc.sort(), ['bowtie', 'glasses', 'phones'].sort());
  const c = G.applyLook(st, { equip: { head: 'crown' } });                       // 王冠はまだ持っていない
  assert.ok(!c.acc.includes('crown'));
  const g = G.applyLook(st, { hut: 'kennel', food: 'milk', hide: ['tree', 'pond'] });
  assert.equal(g.hut, 'kennel'); assert.equal(g.food, 'milk');
  assert.ok(!g.garden.includes('tree') && !g.garden.includes('swing') && !g.garden.includes('pond'));
  const bad = G.applyLook(st, { hut: 'manor' });                                // まだ持っていない家
  assert.equal(bad.hut, 'house');
});

test('新しいがちゃん：大きさは今までと同じ。いままでのがちゃんに切り替えると今までの絵そのまま', () => {
  for (const k of ['baby', 'young', 'adult']) {
    const n = G.SPRITES_NEW[k], c = G.SPRITES[k];
    assert.equal(n.length, c.length, k);
    for (const row of n) assert.equal(row.length, c[0].length, k);
  }
  assert.equal(G.spritesFor('classic'), G.SPRITES);
  assert.equal(G.spritesFor('new'), G.SPRITES_NEW);
  assert.equal(G.applyLook(G.stateAt(5), null).style, '3d', '選んでいなければ立体');
  assert.equal(G.applyLook(G.stateAt(5), { style: 'classic' }).style, 'classic');
  const a = G.tigerSvg(30, 'x', { style: 'classic' }), b = G.tigerSvg(30, 'x', { style: '3d' });
  assert.notEqual(a, b);
});

/* 前の絵（立体・ドット）の組み立てを確かめるときだけ、新しい絵を一時的に切る */
async function withOldArt(fn) {
  const fs = await import('node:fs');
  const spec = fs.readFileSync(new URL('../js/gachan.js', import.meta.url), 'utf8').match(/from '\.\/(gachan-art-data\.js[^']*)'/)[1];
  const { ART } = await import('../js/' + spec);
  const keep = ART.ready;
  ART.ready = false;
  try { return await fn(); } finally { ART.ready = keep; }
}

test('がちゃんの見た目：なめらか版と立体版も、どのレベル・装備でも組み立てられ、立体版の画像がそろっている', () => withOldArt(async () => {
  const fs = await import('node:fs');
  assert.equal(G.applyLook(G.stateAt(5), { style: 'smooth' }).style, '3d', '「なめらか」は選べなくなったので立体');
  assert.equal(G.applyLook(G.stateAt(5), { style: 'new' }).style, '3d', '「新しいドット」も選べなくなったので立体');
  assert.equal(G.applyLook(G.stateAt(5), { style: '3d' }).style, '3d');
  assert.equal(G.applyLook(G.stateAt(5), { style: 'へんな値' }).style, '3d');
  const all = { equip: { head: 'crown', ears: 'phones', neck: 'scarf', chest: 'badge', back: 'cape', effect: 'aura', face: 'glasses', fur: 'goldfur' } };
  for (const style of ['3d']) {
    for (const lv of [1, 10, 30, 60, 99]) {
      for (const look of [{}, all]) {
        const svg = G.sceneSvg(lv, { hour: 12, month: 6, look: { style, ...look } });
        assert.ok(svg.includes('gc-eyes-closed') && svg.includes('gc-walk-b') && svg.includes('gc-side'), `${style} Lv${lv}`);
        assert.ok(!/NaN|undefined/.test(svg), `${style} Lv${lv}`);
        const mini = G.tigerSvg(lv, 'x', { style, ...look });
        assert.ok(!/NaN|undefined/.test(mini));
        for (const m of svg.matchAll(/href="([^"?]+)[^"]*"/g)) assert.ok(fs.existsSync(new URL('../' + m[1], import.meta.url)), m[1]);
      }
    }
  }
  assert.ok(G.sceneSvg(99, { hour: 12, month: 6, look: { style: '3d' } }).includes('-gold.webp'));
  // 立体版：庭も画像。冬は雪の地面、夜は窓の光を重ねる。身につけるものは体に合わせた画像
  const w = G.sceneSvg(40, { hour: 21, month: 1, look: { style: '3d', equip: { neck: 'scarf', head: 'beret', ears: 'phones' } } });
  assert.ok(w.includes('land-snow') && w.includes('-light.webp') && w.includes(G.FORM + '-front-scarf') && w.includes(G.FORM + '-front-beret-p') && w.includes(G.FORM + '-side-phones'));
  assert.ok(G.sceneSvg(40, { hour: 12, month: 6, look: { style: '3d' } }).includes(G.FORM + '-front-glasses'));
  assert.ok(!G.sceneSvg(40, { hour: 12, month: 7, look: { style: '3d' } }).includes('<rect x="0" y="50"'));
}));

test('新しい絵への差しかえ：小物を着た絵が丸ごとあれば、重ねずにその絵を使う', () => withOldArt(async () => {
  const fs = await import('node:fs');
  const spec = fs.readFileSync(new URL('../js/garden3d.js', import.meta.url), 'utf8').match(/from '\.\/(garden3d-data\.js[^']*)'/)[1];
  const { G3D } = await import('../js/' + spec);   // がちゃんの絵と同じ読みこみ先（?v= つき）
  const look = { style: '3d', equip: { neck: 'bowtie', head: '', ears: '', chest: '', face: '', fur: '' } };
  const before = G.tigerSvg(30, 'x', look);
  assert.ok(before.includes(G.FORM + '-front-bowtie'));
  const r = G3D.items[G.FORM + '-front'];
  for (const k of ['front', 'blink']) G3D.items[`${G.FORM}-${k}+bowtie`] = r;
  try {
    const after = G.tigerSvg(30, 'x', look);
    assert.ok(after.includes(`${G.FORM}-front+bowtie`) && !after.includes(G.FORM + '-front-bowtie'));
  } finally {
    for (const k of ['front', 'blink']) delete G3D.items[`${G.FORM}-${k}+bowtie`];
  }
}));

test('新しいがちゃんの絵：3つの表情がそろうまでは今の絵、そろったら新しい絵だけで描く', async () => {
  const fs = await import('node:fs');
  const spec = fs.readFileSync(new URL('../js/gachan.js', import.meta.url), 'utf8').match(/from '\.\/(gachan-art-data\.js[^']*)'/)[1];
  const { ART } = await import('../js/' + spec);
  const keep = JSON.parse(JSON.stringify(ART));
  assert.equal(G.artReady(), true, '公開版は新しい絵（6つの表情）');
  for (const f of ['normal', 'smile', 'happy', 'sad', 'sleep', 'surprise']) assert.ok(ART.faces[f] && fs.existsSync(new URL(`../img/gachan-art/${ART.faces[f]}.webp`, import.meta.url)), f);
  Object.assign(ART, { faces: { normal: 'normal', happy: 'happy' }, w: 300, h: 480, v: 't', ready: false });
  assert.equal(G.artReady(), false, '2つだけでは切りかえない');
  Object.assign(ART, { faces: { normal: 'normal', happy: 'happy', sad: 'sad' }, ready: true });
  try {
    assert.equal(G.artReady(), true);
    const mini = G.tigerSvg(30, 'x', { style: '3d' }, { faces: true });
    assert.ok(mini.includes('img/gachan-art/normal.webp') && mini.includes('img/gachan-art/sad.webp'));
    assert.ok(!mini.includes('img/g3d/'), '前の絵はまざらない');
    const sc = G.sceneSvg(30, { hour: 12, month: 6, look: { style: '3d' } });
    assert.ok(sc.includes('gc-walk-b') && sc.includes('gc-side') && sc.includes('img/gachan-art/normal.webp'));
    assert.ok(!/NaN|undefined/.test(sc + mini));
    ART.dressed = { bowtie: 'bowtie' };
    const d = G.tigerSvg(5, 'x', { style: '3d', equip: { neck: 'bowtie' } });
    assert.ok(d.includes('img/gachan-art/bowtie.webp'), '着た絵があればそれを使う');
    const [x, y, w, h] = G.artBox();
    assert.ok(Math.abs(x + w / 2 - 64) < 1e-9 && y + h <= 62.01);
  } finally {
    for (const k of Object.keys(ART)) delete ART[k];
    Object.assign(ART, keep);
  }
});
