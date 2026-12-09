// Náhledy modelů pro index (thumbs/<soubor>.jpg, barevný 960×240 = 4:1, první snímek úvodní animace).
// Postup (spouští Claude):
//   1) přijímač na pozadí:  python -I .claude/skills/splat-publish/scripts/thumb_receiver.py H:/JonGaussianSplatts/thumbs   (port 8766)
//   2) lokální web (preview "site", http://localhost:8765/) otevřít v prohlížeči a do stránky vložit tento (.claude/skills/splat-publish/scripts/thumb_capture.js)
//      soubor (obsah) přes javascript_tool, pak zavolat:
//        await jgsThumbs([['Soubor.sog', 15], ['Stavba_X.sog', 55]])   // druhé číslo = minpitch (nadir 55)
//        interiér: ['Garaz.sog', 0, '&settings=../Garaz.settings.json&interior']   // třetí = parametry navíc
//      Model se načítá z GitHub Pages (lokální python server velké SOG nezvládá), takže soubor už musí být nasazený.
//      Vrací pole „soubor: ok <bajty>“; každý model trvá ~10–40 s, při delším seznamu volat po částech.
//   3) přijímač ukončit, thumbs/*.jpg commitnout.
window.jgsThumb = async (file, mp = 15, extra = '') => {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px;z-index:99999;border:0';
  fr.src = 'viewer2/?' + (mp ? 'minpitch=' + mp + '&' : '') + 'content=' + encodeURIComponent('https://jongold83.github.io/JonGaussianSplatts/' + file) + extra;
  document.body.appendChild(fr);
  try {
    for (let i = 0; i < 240 && typeof fr.contentWindow?.captureFrame !== 'function'; i++) await new Promise(r => setTimeout(r, 1000));
    await new Promise(r => setTimeout(r, 5000));
    const r = await fr.contentWindow.captureFrame({ time: 0, width: 960, height: 240 });
    const bin = atob(r.data); const c = document.createElement('canvas'); c.width = r.width; c.height = r.height;
    const ctx = c.getContext('2d'); const img = ctx.createImageData(r.width, r.height);
    for (let i = 0; i < bin.length; i += 4) { img.data[i] = bin.charCodeAt(i); img.data[i + 1] = bin.charCodeAt(i + 1); img.data[i + 2] = bin.charCodeAt(i + 2); img.data[i + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
    const name = file.replace(/\.sog$/, '.jpg');
    return file + ': ' + await (await fetch('http://127.0.0.1:8766/' + encodeURIComponent(name), { method: 'POST', body: blob })).text();
  } catch (e) { return file + ': ERR ' + e; } finally { fr.remove(); }
};
window.jgsThumbs = async list => { const out = []; for (const [f, mp, extra] of list) out.push(await window.jgsThumb(f, mp, extra)); return out; };
'jgsThumb ready';
