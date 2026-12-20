/* Build both A4 handouts directly from the interactive lesson. Requires a Japanese font. */
const { chromium }=require('playwright');
const { resolve }=require('node:path');
const cases=require('../assets/gpr/seminar-cases.js');
const models=require('../assets/gpr/seminar-model.js');
const plots=require('../assets/gpr/seminar-plot.js');
const base='https://hirasunaryou.github.io/for_KT_family/study/machine-learning/gpr/seminar.html';
const groups=['予測と測定誤差','次の測定と検証','距離と予測の意味'];
const css=`
@page{size:A4;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.5pt/1.48 "Noto Sans CJK JP","Noto Sans JP","Yu Gothic",sans-serif;color:#153e48}
.sheet{padding:12mm 13mm 10mm;height:296mm;break-after:page;display:grid;grid-template-rows:28mm repeat(3,1fr) 11mm;gap:2mm}
.sheet:last-child{break-after:auto}
header{border-bottom:2px solid #14484b}
header div,footer,h2,.options span{display:flex;align-items:center;gap:3mm}
header div,footer{justify-content:space-between}
header div{font-weight:600;color:#076655;font-size:10pt}
header strong{color:white;background:#164552;padding:1mm 4mm;border-radius:1mm}
h1,h2,p{margin:0}
h1{font-size:18pt;line-height:1.6;font-weight:700}
p{margin-top:1.3mm}
header p{margin:0;color:#455e66;font-size:9.5pt}
article{padding-top:1.7mm;border-bottom:1px solid #b1c9ca}
h2{font-size:12.5pt;line-height:1.35}
h2 b{display:inline-block;color:#066655;font-size:12pt}
h2 a{margin-left:auto;font-size:8.5pt;color:#006353;font-weight:500}
h2 em{background:#e3f3ed;color:#005c53;font-size:10.5pt;font-style:normal;padding:1mm 2mm;border-radius:1mm}
.layout{display:grid;grid-template-columns:89mm 1fr;gap:4mm;margin-top:2mm;align-items:center}
svg{width:100%;display:block;font-family:"Noto Sans CJK JP",sans-serif}
.options span{gap:2mm;margin-bottom:1.5mm}
.options b{font-size:10pt;line-height:1.7;text-align:center;width:6mm;border:1px solid #599388;border-radius:1mm;flex-shrink:0}
.write{height:11mm;border-bottom:1px solid #81979c;font-size:9pt;color:#425961}
.memo{font-size:10pt;line-height:1.5}
.memo p{margin:0 0 2mm}
.memo b,.result{color:#006454}
.result{font-weight:700}
.answer{font-size:10.5pt;font-weight:600;margin-top:1.1mm}
footer{font-size:9pt;color:#3a5d69}
footer a{color:#08695b}
`;
function sheet(group,teacher) {
  const section=cases.slice(group*3,group*3+3);
  const cards=section.map((c,i)=>{
    const run=models[c.id](c.knob[4]);
    const body=teacher?
      `<div class="memo"><p><b>動かす</b>　${c.action}</p><p><b>進行のヒント</b>　${c.coach}</p><p><b>問い返す</b>　${c.ask}</p></div>`:
      `<div class="options">${c.choices.map((option,k)=>'<span><b>'+'ABC'[k]+'</b>'+option+'</span>').join('')}<div class="write">理由</div></div>`;
    const number=String(group*3+i+1).padStart(2,'0');
    return `<article>
      <h2><b>${number}</b>${c.title}${teacher?'<em>答え '+ 'ABC'[c.correct]+'</em>':''}<a href="${base}#${c.id}">図を動かす ↗</a></h2>
      <p class="${teacher?'answer':''}">${teacher?c.answer:c.setup}</p>
      <div class="layout"><div>${plots.chart(teacher?run.after:run.before,c.id,teacher)}</div>${body}</div>
    </article>`;
  }).join('');
  return `<div class="sheet">
    <header><div>家族のまなび帳　／　機械学習 03　ガウス過程回帰<strong>${teacher?'進行役用':'参加者用'}</strong></div>
    <h1>GPRをどう説明する？　${groups[group]}</h1>
    <p>${teacher?'最初の条件での答えです。予想を聞いてから図を見せ、違う考えが出た理由を一緒に確かめます。':'予想に丸をつけ、理由を一言書きましょう。実験後に変わった考えは、余白に書き足してください。'}</p></header>
    ${cards}
    <footer><a href="${base}#${section[0].id}">この3問をウェブで試す ↗</a><span>すべて架空の例です　／　${teacher?'実験後の図':'予想の手掛かり'}　　${group+1} / 3</span></footer>
  </div>`;
}
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.emulateMedia({media:'print'});
    for(const role of ['questions','facilitator']) {
      const teacher=role==='facilitator';
      await page.setContent(`<!doctype html><html lang="ja"><head><meta charset="utf-8">
        <title>GPRをどう説明する？ ${teacher?'進行役用の解説':'参加者用の問い'}</title>
        <style>${css}</style></head><body>${groups.map((_,i)=>sheet(i,teacher)).join('')}</body></html>`);
      await page.evaluate(()=>document.fonts.ready);
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.sheet,article,h2')].filter(el=>
        el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.innerText.slice(0,50)));
      if(overflow.length)throw Error('Handout overflow '+JSON.stringify(overflow));
      const file=resolve(__dirname,'../print/gpr-'+role+'.pdf');
      await page.pdf({path:file,printBackground:true,preferCSSPageSize:true,tagged:true});
      console.log(file);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
