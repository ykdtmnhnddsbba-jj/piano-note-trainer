// がちゃんの形の数字（js/gachan-vec.js）を Blender の台本用に geo.json へ書き出す
import fs from 'node:fs';
const V = await import('../../js/gachan-vec.js');
const o = {};
for (const k of ['baby', 'young', 'adult']) o[k] = { front: V.frontGeo(k), side: V.sideGeo(k) };
fs.writeFileSync(new URL('./geo.json', import.meta.url), JSON.stringify(o, null, 1));
console.log('geo.json');
