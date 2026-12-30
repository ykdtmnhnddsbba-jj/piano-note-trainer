/* 音符（おかね）・ショップ・ログインボーナス・季節の品・がちゃんの庭のもようがえ
 *
 * 音符は、もらった数と払った数を1行ずつ残し（settings.led。js/notes.js）、残りはその足し引き。
 * だから2台で同期しても、二重にもらったり消えたりしない。休んでもへらない。
 * もらい方や値段を変えても、前の分は変わらない。
 *
 * 設定（settings）に入るもの。どれも Google ドライブで同期される：
 *   own:    { 品のID: 買った時刻 }       … どちらかの端末で買った物は残す（足し合わせ）
 *   vis:    ['YYYY-MM-DD', …]             … アプリを開いた日（ログインボーナス）。足し合わせ
 *   led:    { 行の名前: 音符 }            … 音符の通帳（notes.js）。行ごとに足し合わせ
 *   wear:   { 場所: 品のID }               … がちゃんが身につけている物（新しい方の設定が勝つ）
 *   garden: { 置き場所: 品のID }           … 庭に置いている物（新しい方の設定が勝つ）。null ならおすすめの並べ方
 *   room:   { 置き場所: 品のID }           … 家の中に置いている物（room.js）。庭と同じ
 *   家の大きさは own の 'home-2'〜'home-5'（下の HOMES）。持ち物と同じく足し合わせなので、同期で小さくもどらない
 * 品のID・置き場所の名前は、公開したら変えない（記録がその名前で残るため） */

import { PAY, dayPay, settle, balance, mergeLedger } from './notes.js?v=202612302246';
export { PAY };

/* 品 [ID, 名前, 種類, 値段, 季節]
 * 種類（身につける）: H=あたま E=め R=みみ N=くび B=むね C=せなか T=上の服 P=下の服 S=足 G=手 A=まわり（オーラ・きらきら）
 *   上下がつながった服は T で、FULL にも書く（下の服とはいっしょに着られない。dressUp）
 * 種類（庭）: house=おうち（左の奥）tree=木（右の奥）big=大きな物（まん中の奥）small=小さな物（手前）sky=空の物 fence=さく
 * 種類（家の中）: r-big=大きな家具 r-tall=せの高い家具 r-small=小物 r-art=かべの物 r-win=まど r-rug=ラグ r-hang=天井からつるす物 r-wall=かべ紙 r-floor=ゆか
 * 値段：数は音符。'gift' はその季節に来たらもらえる物。0 ははじめから持っている物 */
export const ITEMS = [
  // 身につける物
  ['bowtie', '青いちょうネクタイ', 'N', 60], ['bell', '鈴の首わ', 'N', 80], ['bluescarf', '青いマフラー', 'N', 120], ['scarf', '赤いマフラー', 'N', 120],
  ['beret', '青いベレーぼう', 'H', 100], ['crown', '金のかんむり', 'H', 400], ['phones', 'ヘッドホン', 'H', 180],
  ['glasses', 'まるいめがね', 'E', 90], ['badge', '7色のバッジ', 'B', 150], ['cape', 'むらさきのマント', 'C', 260],
  ['santa', 'サンタのぼうし', 'H', 'gift', 'xmas'], ['muff-snow', '雪もようのマフラー', 'N', 140, 'winter'], ['kadomatsu-pin', '松のかみかざり', 'H', 'gift', 'newyear'],
  // 身につける物（季節。1年の順）
  ['tonakai', 'トナカイのつの', 'H', 140, 'xmas'], ['knitcap', 'ポンポンのニットぼう', 'H', 130, 'winter'], ['sensu', 'お正月のせんす', 'G', 90, 'newyear'],
  ['oni', 'おにのつの', 'H', 90, 'setsubun'], ['heartglasses', 'ハートのめがね', 'E', 120, 'valentine'], ['momo-pin', '桃の花のかみかざり', 'H', 90, 'hina'],
  ['flowercrown', '花かんむり', 'H', 140, 'spring'], ['kabuto', '紙のかぶと', 'H', 'gift', 'kodomo'], ['umbrella', '雨の日のかさ', 'G', 150, 'rainy'],
  ['starwand', '星のステッキ', 'G', 120, 'tanabata'], ['strawhat', '麦わらぼうし', 'H', 140, 'summer'], ['uchiwa', '朝顔のうちわ', 'G', 70, 'summer'],
  ['bunny', '月のうさぎの耳', 'H', 140, 'tsukimi'], ['acorn', 'どんぐりのぼうし', 'H', 130, 'autumn'], ['checkscarf', '秋のチェックマフラー', 'N', 140, 'autumn'],
  ['witch', '魔法使いのぼうし', 'H', 'gift', 'halloween'], ['batwing', 'こうもりのはね', 'C', 220, 'halloween'],
  // 身につける物（2026-12-23。季節に関係なく買える。値段の安い順）
  ['notepin', '音符のかみどめ', 'H', 80], ['headbow', 'リボンのカチューシャ', 'H', 90], ['cap', '音符のキャップ', 'H', 120], ['buckethat', '花のバケットハット', 'H', 130], ['silkhat', 'シルクハット', 'H', 260], ['tiara', '宝石のティアラ', 'H', 350],
  ['squareglasses', '青いしかくめがね', 'E', 90], ['eyepatch', '星の眼帯', 'E', 110], ['monocle', '金の片めがね', 'E', 130], ['sunglasses', 'サングラス', 'E', 140], ['starglasses', '星のめがね', 'E', 160], ['noteglasses', '音符のめがね', 'E', 180], ['mask', '仮面ぶとう会の仮面', 'E', 240],
  ['earribbon', '耳の水玉リボン', 'R', 80], ['ear-cherry', 'さくらんぼのイヤリング', 'R', 90], ['ear-star', '星のイヤリング', 'R', 110], ['ear-heart', 'ハートのイヤリング', 'R', 110], ['ear-pearl', 'しんじゅのイヤリング', 'R', 120], ['ear-hoop', '金の輪のイヤリング', 'R', 150], ['ear-note', '音符のイヤリング', 'R', 160], ['ear-drop', '月のしずくのイヤリング', 'R', 280],
  ['bandana', '水玉のバンダナ', 'N', 70], ['redbow', '大きな赤いリボン', 'N', 90], ['lei', '花の首かざり', 'N', 130], ['frillcollar', 'フリルのえり', 'N', 140], ['noteneck', '音符のペンダント', 'N', 150], ['keytie', 'けんばんのネクタイ', 'N', 160], ['pearlneck', 'しんじゅのネックレス', 'N', 240],
  ['nametag', 'がちゃんの名札', 'B', 50], ['starbadge', 'にこにこ星のバッジ', 'B', 100], ['corsage', '花のコサージュ', 'B', 110], ['rosette', '音符のロゼット', 'B', 140], ['clefpin', 'ト音記号のブローチ', 'B', 180], ['medal', '金メダル', 'B', 260], ['gembrooch', 'むらさきの宝石のブローチ', 'B', 320],
  ['balloons', '三つの風船', 'C', 150], ['backpack', '赤いリュック', 'C', 180], ['angel', '白い羽', 'C', 320], ['butterfly', 'ちょうの羽', 'C', 360], ['royalcape', '王さまのマント', 'C', 450],
  ['tee-stripe', 'しましまTシャツ', 'T', 120], ['tee-keys', 'けんばんのTシャツ', 'T', 160], ['vest', '茶色のベスト', 'T', 180], ['cardigan', 'ラベンダーのカーディガン', 'T', 200], ['hoodie', '黄色いパーカー', 'T', 220], ['sweater', '音符のセーター', 'T', 240], ['sailor', 'セーラーの上着', 'T', 260], ['denimjacket', 'デニムジャケット', 'T', 280], ['tailcoat', 'えんび服の上着', 'T', 480], ['pajama', '星と月のパジャマ', 'T', 300], ['dress', '水色のワンピース', 'T', 320], ['chick', 'ひよこの着ぐるみ', 'T', 420], ['gown', '音楽会のドレス', 'T', 700], ['stage', 'きらきらのステージ衣装', 'T', 900],
  ['shorts', 'ベージュの半ズボン', 'P', 110], ['jeans', 'デニムのズボン', 'P', 160], ['skirt', '赤いプリーツスカート', 'P', 160], ['checkpants', 'チェックのズボン', 'P', 180], ['slacks', '紺のスラックス', 'P', 220], ['pianoskirt', 'けんばんのスカート', 'P', 240], ['overalls', 'デニムのオーバーオール', 'P', 260], ['tutu', '星くずのチュチュ', 'P', 280],
  ['socks', 'しましまのくつ下', 'S', 60], ['rainboots', '黄色い長ぐつ', 'S', 120], ['sneakers', '赤いスニーカー', 'S', 130], ['slippers', 'うさぎのスリッパ', 'S', 140], ['ballet', 'バレエシューズ', 'S', 150], ['boots', '茶色のブーツ', 'S', 170], ['loafers', 'ぴかぴかの紺のくつ', 'S', 200], ['wingboots', '羽のはえたくつ', 'S', 380],
  ['score', '楽譜', 'G', 90], ['baton', '指揮棒', 'G', 100], ['tambourine', 'タンバリン', 'G', 130], ['bouquet', '花たば', 'G', 140], ['mic', 'マイク', 'G', 160], ['violin', 'バイオリン', 'G', 420],
  ['a-bubble', 'しゃぼん玉', 'A', 160], ['a-kira', 'きらきら', 'A', 200], ['a-note', 'ふわふわの音符', 'A', 220], ['a-heart', 'ふわふわのハート', 'A', 220], ['a-petal', '花びら', 'A', 240], ['a-firefly', 'ほたるの光', 'A', 280], ['a-star', '星空のオーラ', 'A', 400], ['a-staff', '五線譜のリボン', 'A', 450], ['a-gold', '金色のオーラ', 'A', 500], ['a-rainbow', '7色のオーラ', 'A', 800],
  // 庭
  ['kennel', '小さな木のおうち', 'house', 150], ['house', '赤い屋根のおうち', 'house', 420],
  ['tree', '大きな木', 'tree', 160],
  ['piano', '庭のグランドピアノ', 'big', 500], ['swing', 'ブランコ', 'big', 260],
  ['flowers', '花だん', 'small', 50], ['mushroom', 'きのこ', 'small', 40], ['pond', '小さな池', 'small', 220], ['lamp', 'ランタン', 'small', 90], ['sign', 'がちゃんのかんばん', 'small', 70],
  ['fence', '白いさく', 'fence', 80],
  ['balloon', '空の気球', 'sky', 240],
  ['xmastree', 'クリスマスツリー', 'big', 'gift', 'xmas'], ['snowman', '雪だるま', 'small', 100, 'winter'], ['kagami', 'かがみもち', 'small', 'gift', 'newyear'],
  ['bench', 'クッションのベンチ', 'small', 110], ['hedge', '花のいけがき', 'fence', 140], ['rosearch', 'バラのアーチ', 'big', 300], ['fountain', '音符のふんすい', 'big', 420], ['rainbow', 'にじ', 'sky', 320],
  // 庭（季節。1年の順）
  ['presents', 'プレゼントの山', 'small', 90, 'xmas'], ['kamakura', 'かまくら', 'big', 280, 'winter'], ['kadomatsu', '門松', 'small', 120, 'newyear'], ['kite', 'がちゃんのたこ', 'sky', 140, 'newyear'],
  ['mame', '節分の豆', 'small', 60, 'setsubun'], ['choco', 'ハートのチョコの箱', 'small', 90, 'valentine'], ['hina', 'ひな人形', 'small', 220, 'hina'],
  ['tulip', 'チューリップ', 'small', 80, 'spring'], ['sakura', 'さくらの木', 'tree', 260, 'sakura'], ['koinobori', 'こいのぼり', 'big', 240, 'kodomo'],
  ['ajisai', 'あじさい', 'small', 90, 'rainy'], ['sasa', '七夕のささ', 'tree', 'gift', 'tanabata'],
  ['himawari', 'ひまわり', 'small', 90, 'summer'], ['pool', 'あひるのプール', 'small', 180, 'summer'], ['hanabi', '花火', 'sky', 240, 'summer'],
  ['tsukimi', 'お月見だんご', 'small', 100, 'tsukimi'], ['momiji', 'もみじの木', 'tree', 240, 'autumn'], ['jack', 'かぼちゃのランタン', 'small', 'gift', 'halloween'],
  // 家の中（ねだん 0 は、はじめからある物）
  ['bed-wood', '木のベッド', 'r-big', 0], ['stool', '青いスツール', 'r-small', 0], ['rug-blue', '青いまるいラグ', 'r-rug', 0], ['win-wood', '木のまど', 'r-win', 0],
  ['teatable', 'おやつのテーブル', 'r-big', 160], ['sofa', '青いソファ', 'r-big', 220], ['bed-flower', '花もようのベッド', 'r-big', 260], ['bed-cloud', '雲と月のベッド', 'r-big', 380], ['upright', 'アップライトピアノ', 'r-big', 400], ['grandwhite', '白いグランドピアノ', 'r-big', 600],
  ['plant', '大きな葉っぱの木', 'r-tall', 80], ['floorlamp', 'すずらんのランプ', 'r-tall', 130], ['dresser', '鏡のドレッサー', 'r-tall', 160], ['bookshelf', '楽譜の本だな', 'r-tall', 180], ['pendulum', 'ふりこの大時計', 'r-tall', 280],
  ['books', 'つんだ本とココア', 'r-small', 40], ['cushion', '肉球クッション', 'r-small', 50], ['yarn', '毛糸のかご', 'r-small', 60], ['toybox', 'おもちゃ箱', 'r-small', 90], ['teddy', 'くまのぬいぐるみ', 'r-small', 100], ['fishbowl', '金魚ばち', 'r-small', 130], ['gramophone', 'ちくおんき', 'r-small', 200],
  ['notepic', '音符の絵', 'r-art', 40], ['mirror', '花かざりの鏡', 'r-art', 80], ['cuckoo', 'はと時計', 'r-art', 140],
  ['win-lace', 'ピンクのカーテンのまど', 'r-win', 120], ['win-round', '花のまるいまど', 'r-win', 180], ['win-stained', '音符のステンドグラス', 'r-win', 350],
  ['rug-paw', '肉球のラグ', 'r-rug', 100], ['rug-flower', '花のラグ', 'r-rug', 120], ['rug-piano', 'けんばんのラグ', 'r-rug', 200],
  ['garland', '7色のガーランド', 'r-hang', 80], ['pendant', '緑のペンダントライト', 'r-hang', 100], ['mobile', '星と月のモビール', 'r-hang', 140], ['chandelier', 'シャンデリア', 'r-hang', 360],
  ['wall-stripe', '青いストライプのかべ', 'r-wall', 100], ['wall-flower', '小花のかべ', 'r-wall', 120], ['wall-brick', 'れんがのかべ', 'r-wall', 140], ['wall-note', '五線と音符のかべ', 'r-wall', 160], ['wall-star', '星空のかべ', 'r-wall', 200],
  ['floor-tatami', 'たたみのゆか', 'r-floor', 100], ['floor-tile', 'テラコッタのゆか', 'r-floor', 100], ['floor-check', '青と白のタイルのゆか', 'r-floor', 120], ['floor-carpet', 'ピンクのじゅうたん', 'r-floor', 140],
  // 家の中（季節。1年の順）
  ['roomtree', 'お部屋のツリー', 'r-tall', 160, 'xmas'], ['wreath-xmas', 'クリスマスリース', 'r-art', 80, 'xmas'], ['kotatsu', 'こたつ', 'r-big', 240, 'winter'], ['mikan', 'みかんのかご', 'r-small', 40, 'winter'], ['shimenawa', 'しめなわ', 'r-art', 80, 'newyear'],
  ['wreath-spring', '花のリース', 'r-art', 90, 'spring'], ['teruteru', 'てるてるぼうず', 'r-hang', 60, 'rainy'], ['fan', 'せんぷうき', 'r-small', 100, 'summer'], ['kayaributa', 'かやりぶた', 'r-small', 80, 'summer'],
  ['susuki', 'すすきのかびん', 'r-small', 70, 'tsukimi'], ['ghosts', 'おばけのガーランド', 'r-hang', 100, 'halloween'],
].map(([id, name, kind, price, season]) => ({ id, name, kind, price, season: season || null }));
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const WEAR_SLOTS = [['H', 'あたま'], ['E', 'め'], ['R', 'みみ'], ['N', 'くび'], ['B', 'むね'], ['C', 'せなか'], ['T', '上の服'], ['P', '下の服'], ['S', '足'], ['G', '手'], ['A', 'まわり']];
export const isWear = it => it.kind.length === 1;
/* 上下がつながった服。着ると下の服をぬぎ、下の服をはくと、この服をぬぐ */
export const FULL = new Set(['pajama', 'dress', 'chick', 'gown', 'stage']);
/* それを着ると、いっしょに着られない場所（なければ ''） */
export const clashOf = (wear, k, id) => (k === 'T' && FULL.has(id) && wear.P ? 'P' : k === 'P' && id && FULL.has(wear.T) ? 'T' : '');
/* 着る・ぬぐ（id が ''）。いっしょに着られない物は、ぬぐ */
export function dressUp(wear, k, id) {
  const c = clashOf(wear, k, id), w = { ...wear, [k]: id };
  if (c) w[c] = '';
  return w;
}
export const isRoom = it => it.kind.startsWith('r-');
/* 部屋ぜんたいに使う物。いくつの部屋にも同じ品を使える */
const isWholeKind = id => !!ITEM[id] && (ITEM[id].kind === 'r-wall' || ITEM[id].kind === 'r-floor');
/* 庭の置き場所 [名前, 置ける種類, 見出し] */
export const SPOTS = [
  ['tree', ['tree'], '右の奥'], ['big', ['big'], 'まん中の奥'],
  ['s1', ['small'], '左の手前'], ['s2', ['small'], '右の手前'], ['s3', ['small'], 'おうちの前'],
  ['fence', ['fence'], 'さくの所'], ['sky', ['sky'], '空'],
];
/* 庭の物の種類の名前（お店のしぼりこみと、もようがえの案内） */
export const KIND_NAMES = { tree: '木', big: '大きな物', small: '小さな物', fence: 'さく', sky: '空の物',
  'r-big': '大きな家具', 'r-tall': 'せの高い家具', 'r-small': '小物', 'r-art': 'かべの物', 'r-win': 'まど', 'r-rug': 'ラグ', 'r-hang': 'つるす物', 'r-wall': 'かべ紙', 'r-floor': 'ゆか' };

/* がちゃんの家 [段階, 名前, 値段]。決まった場所にあり、動かしたり片づけたりはしない。1つずつ大きくする
 * 記録は own に 'home-2'〜。前に売っていた家の品（HOME_FROM）を持っている人は、その段階から始まる */
export const HOMES = [
  [1, 'ちいさなおうち', 0], [2, 'えんとつのおうち', 200], [3, '部屋がふえたおうち', 450], [4, '二階建てのおうち', 800], [5, '塔のあるおやしき', 1300],
].map(([n, name, price]) => ({ n, id: 'home-' + n, name, price }));
const HOME_FROM = { kennel: 2, house: 3 };
const homeStart = has => Math.max(1, ...Object.entries(HOME_FROM).map(([id, n]) => (has(id) ? n : 1)));
export function homeStage(settings, { legacy = [], dev = false } = {}) {
  if (dev) return HOMES.length;
  const own = settings.own || {};
  return Math.max(homeStart(id => id in own || legacy.includes(id)), ...HOMES.map(h => (h.id in own ? h.n : 1)));
}
export function buyHome(settings, n, { balance, stage, now = new Date().toISOString() }) {
  const h = HOMES[n - 1];
  if (!h) return 'ない家です';
  if (n <= stage) return 'もう建てました';
  if (n !== stage + 1) return 'ひとつ前の家のあとに建てられます';
  if (balance < h.price) return '音符がたりません';
  settings.own = Object.assign({}, settings.own, { [h.id]: now });
  settings.led = Object.assign({}, settings.led, { ['b:' + h.id]: h.price });
  return null;
}

/* 季節 [名前, はじまり, おわり]（月日の数）。のがしても次の年にまた来る */
export const SEASONS = {
  xmas: ['クリスマス', 1201, 1225], winter: ['冬', 1201, 228], newyear: ['お正月', 1229, 115],
  setsubun: ['節分', 125, 203], valentine: ['バレンタイン', 201, 214], hina: ['ひな祭り', 215, 303],
  spring: ['春', 301, 531], sakura: ['お花見', 320, 420], kodomo: ['こどもの日', 420, 505],
  rainy: ['梅雨', 601, 715], tanabata: ['七夕', 625, 707], summer: ['夏', 701, 831],
  tsukimi: ['お月見', 901, 1010], autumn: ['秋', 901, 1130], halloween: ['ハロウィン', 1010, 1031],
};
export function inSeason(key, day) {
  const s = SEASONS[key];
  if (!s) return true;
  const md = +day.slice(5, 7) * 100 + +day.slice(8, 10);
  return s[1] <= s[2] ? md >= s[1] && md <= s[2] : md >= s[1] || md <= s[2];
}
/* その季節がいつ終わるか（YYYY-MM-DD）と、あと何日か（今日が最後の日なら 0） */
export function seasonEnd(key, day) {
  const s = SEASONS[key], md = +day.slice(5, 7) * 100 + +day.slice(8, 10), y = +day.slice(0, 4) + (s[2] < md ? 1 : 0);
  return `${y}-${String(Math.floor(s[2] / 100)).padStart(2, '0')}-${String(s[2] % 100).padStart(2, '0')}`;
}
export const seasonLeft = (key, day) => Math.round((Date.parse(seasonEnd(key, day)) - Date.parse(day)) / 864e5);
/* お店にならぶ物（季節の物は、その季節だけ） */
export const shopItems = day => ITEMS.filter(i => i.kind !== 'house' && typeof i.price === 'number' && i.price > 0 && (!i.season || inSeason(i.season, day)));

/* この記録で、ぜんぶでいくつもらえるか（いまの決まりで）。結果画面の「♪+いくつ」に使う。残りは notesNow */
export function notesEarned(answers, vis = [], questDays = 0, level = 1) {
  const perDay = new Map();
  for (const a of answers) {
    if (a.v === 'fail' || !a.d) continue;
    const p = perDay.get(a.d) || { n: 0, ok: 0 };
    p.n++; if (a.ok) p.ok++;
    perDay.set(a.d, p);
  }
  let total = 0;
  for (const p of perDay.values()) total += dayPay(p, PAY);
  const days = new Set(vis).size;
  total += days * PAY.visit + Math.floor(days / 7) * PAY.stamp7;
  total += questDays * PAY.quest;
  total += Math.max(0, level - 1) * PAY.level;
  return total;
}

/* 新しい仕組みにする前に、レベルとおつかいで手に入れていた物（記録から計算するので、同期してもずれない） */
export const SWITCH_DAY = '2026-12-24';
const OLD_UNLOCK = { bowtie: 2, flowers: 3, bell: 5, fence: 6, beret: 7, kennel: 8, tree: 10, bluescarf: 13, mushroom: 14, scarf: 15, pond: 18, phones: 20, badge: 24, glasses: 25, swing: 26, house: 28, lamp: 33, cape: 35, crown: 50 };
const OLD_DECO = { sign: 5, balloon: 10, piano: 14 };
export function legacyOwned(oldLevel = 1, oldQuestBest = 0) {
  const out = [];
  for (const [id, lv] of Object.entries(OLD_UNLOCK)) if (oldLevel >= lv && ITEM[id]) out.push(id);
  for (const [id, d] of Object.entries(OLD_DECO)) if (oldQuestBest >= d && ITEM[id]) out.push(id);
  return out;
}

/* 季節のおくり物：その季節のあいだに来た日があれば、もらえる */
export function giftsOwned(vis = []) {
  return ITEMS.filter(i => i.price === 'gift' && vis.some(d => inSeason(i.season, d))).map(i => i.id);
}

/* 持っている物。free はお金を使わずに手に入れた物 */
export function ownedSet(settings, { legacy = [], dev = false } = {}) {
  if (dev) return new Set(ITEMS.map(i => i.id));
  const s = new Set([...ITEMS.filter(i => i.price === 0).map(i => i.id), ...legacy, ...giftsOwned(settings.vis || [])]);
  for (const id of Object.keys(settings.own || {})) if (ITEM[id]) s.add(id);
  return s;
}
/* 音符を使わずに持っている物（引きつぎと、季節のおくり物）。家は、引きつぎではじめから持っている段階まで */
function freeSet(settings, legacy) {
  const own = settings.own || {}, start = homeStart(id => id in own || legacy.includes(id));
  return new Set([...legacy, ...giftsOwned(settings.vis || []), ...HOMES.filter(h => h.n <= start).map(h => h.id)]);
}
/* 品の値段（通帳に書く数）。売り物でなければ null */
function priceOf(id) {
  const it = ITEM[id] || HOMES.find(h => h.id === id);
  return it && typeof it.price === 'number' ? it.price : null;
}
/* 通帳（settings.led）に、まだ書いていない分を書き足す。書いたら true（そのあと保存する） */
export function settleNotes(settings, answers, { legacy = [], level = 1, day = '', questDone } = {}) {
  const free = freeSet(settings, legacy);
  const led = settle(settings.led || {}, { answers, vis: settings.vis || [], own: settings.own || {}, level, day, questDone, priceOf: id => (free.has(id) ? 0 : priceOf(id)) });
  if (led) settings.led = led;
  return !!led;
}
/* いまの音符の残り。先に settleNotes を呼んでおく */
export const notesNow = (settings, legacy = []) => balance(settings.led || {}, freeSet(settings, legacy));

/* 買う。買えないときは理由を返す（settings はそのまま） */
export function buy(settings, id, { balance, owned, day, now = new Date().toISOString() }) {
  const it = ITEM[id];
  if (!it) return 'ない品です';
  if (it.kind === 'house') return 'お店では買えません';
  if (owned.has(id)) return 'もう持っています';
  if (typeof it.price !== 'number' || it.price <= 0) return 'お店では買えません';
  if (it.season && !inSeason(it.season, day)) return 'いまは売っていません';
  if (balance < it.price) return '音符がたりません';
  settings.own = Object.assign({}, settings.own, { [id]: now });
  settings.led = Object.assign({}, settings.led, { ['b:' + id]: it.price });
  return null;
}

/* ログインボーナス：はじめて開いた日に1回。来た日の合計で7日ごとにスタンプ
 * visitOf は中身を見るだけ（何も書かない）。visit は受け取り（vis に書く）。もう受け取った日は、どちらも null */
export function visitOf(settings, day) {
  const vis = settings.vis || [];
  if (vis.includes(day)) return null;
  const n = new Set([...vis, day]).size;
  return { day, count: n, stamp: ((n - 1) % 7) + 1, notes: PAY.visit + (n % 7 === 0 ? PAY.stamp7 : 0),
    gifts: ITEMS.filter(i => i.price === 'gift' && inSeason(i.season, day) && !vis.some(d => inSeason(i.season, d))).map(i => i.id) };
}
export function visit(settings, day) {
  const r = visitOf(settings, day);
  if (r) settings.vis = [...(settings.vis || []), day].sort();
  return r;
}

/* 庭の並べ方。garden が null（一度も変えていない）なら、持っている物から、おすすめに並べる */
export function gardenOf(settings, owned) {
  if (settings.garden) {
    const g = {};
    for (const [sp, id] of Object.entries(settings.garden)) if (id && owned.has(id) && spotFits(sp, id)) g[sp] = id;
    return g;
  }
  const g = {};
  const pick = kind => [...owned].map(id => ITEM[id]).filter(i => i && i.kind === kind).sort((a, b) => (+b.price || 0) - (+a.price || 0)).map(i => i.id);
  for (const [sp, kinds] of SPOTS) {
    const used = new Set(Object.values(g));
    const c = kinds.flatMap(pick).find(id => !used.has(id));
    if (c) g[sp] = c;
  }
  return g;
}
export const spotFits = (sp, id) => { const s = SPOTS.find(x => x[0] === sp); return !!(s && ITEM[id] && s[1].includes(ITEM[id].kind)); };

/* 庭の sp に id を置く（'' なら片づける）。ほかの所にあった物は、入れかわる */
export function placeAt(g, sp, id, fits = spotFits) {
  const out = { ...g }, from = id && !isWholeKind(id) && Object.keys(out).find(k => out[k] === id), was = out[sp] || '';
  if (from === sp) return out;
  if (from) out[from] = was && fits(from, was) ? was : '';
  out[sp] = id;
  return out;
}

/* 身につけている物。wear が null なら、なにもつけない（持っている物は、きせかえで選ぶ） */
export function wearOf(settings, owned) {
  const w = {};
  for (const [sl, id] of Object.entries(settings.wear || {})) if (id && owned.has(id) && ITEM[id] && ITEM[id].kind === sl) w[sl] = id;
  if (w.P && FULL.has(w.T)) delete w.P;
  return w;
}

/* 同期：持ち物と来た日と音符の通帳は、どちらの端末の分も残す */
export function mergeShop(a = {}, b = {}) {
  const own = Object.assign({}, b.own || {}, a.own || {});
  for (const [k, t] of Object.entries(b.own || {})) if (a.own && a.own[k] && t < a.own[k]) own[k] = t;
  const vis = [...new Set([...(a.vis || []), ...(b.vis || [])])].sort();
  return { own, vis, led: mergeLedger(a.led || {}, b.led || {}) };
}
