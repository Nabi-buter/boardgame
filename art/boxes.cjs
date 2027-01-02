// 책장에 꽂히는 작은 상자 그림을 만든다. `npx vite --port 5199`를 켠 뒤: node art/boxes.cjs [게임…]
// 표지를 새로 그리거나 이름·인원·시간을 바꾸면 다시 돌린다
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), out = path.join(__dirname, '../client/assets/box'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.route('**/client/main.tsx', (r) => r.fulfill({ contentType: 'text/javascript', body: "import '/client/style.css';" })); await p.goto('http://localhost:5199/');
  const all = await p.evaluate(async (only) => {
    await document.fonts.load('40px "Black Han Sans"', '보드게임방'); const { CATALOG } = await import('/shared/catalog.ts'), A = await import('/client/three/assets.ts'), C = await import('/client/three/covers.ts'), res = {};
    for (const { id } of CATALOG.filter((g) => !only.length || only.includes(g.id))) { await A.ensureCover(id); const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 294; c.height = 328; x.imageSmoothingQuality = 'high'; x.drawImage(C.spineTexture(id).image, 0, 0, 54, 328); x.drawImage(C.coverTexture(id).image, 54, 0, 240, 328); res[id] = c.toDataURL('image/webp', 0.82); C.freeBox(id); }
    return res;
  }, process.argv.slice(2));
  for (const [id, u] of Object.entries(all)) fs.writeFileSync(`${out}/${id}.webp`, Buffer.from(u.split(',')[1], 'base64')); console.log(Object.keys(all).length, '개'); await b.close();
})();
