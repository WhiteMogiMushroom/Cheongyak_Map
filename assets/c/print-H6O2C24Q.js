import{D as i,F as h,G as f,ba as b,s as m,y as p}from"./chunk-6AO2PGUL.js";var e=o=>String(o??"").replace(/[&<>"]/g,d=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[d]),l=o=>o?"<sup>*</sup>":"";function c(o,d,a={}){let n=o.some(t=>t.offer),$=o.map((t,u)=>{let r=d[t.id]||{},s=!!(t.assumed?.price||t.depAsm),g=!!t.liveFrom;return`<tr>
<td>${a.numbered?`<b>${u+1}.</b> `:""}<b>${e(t.name)}</b><br><small>${e(t.area)} \xB7 ${e(t.type||"")}</small></td>
<td>${e(m[t.pan]?.label||t.pan)}<br><small>${e(a.verdict?.(t)||"")}</small></td>
<td>${e(t.size)}\u33A1${l(t.assumed?.size)}</td>
<td>${r.hasPrice?i(t.dep)+l(s):"-"}</td>
<td><b>${r.hasPrice?h(r.monthly)+"\uB9CC"+l(s||t.mgmtAsm):"-"}</b></td>
<td>${r.hasPrice?i(r.cashTotal)+l(s):"-"}</td>
<td>${r.mainName?e(r.mainName.replace(/역$/,""))+" "+(r.mainTime??"-")+"\uBD84"+l(r.mainSrc==="est"):"-"}</td>
${n?`<td>${t.offer?t.offer.now?`${t.offer.n}\uD638<br><small>\uC785\uC8FC ${t.offer.now}${t.offer.wait?` \xB7 \uC608\uBE44 ${t.offer.wait}`:""}</small>`:`\uC608\uBE44\uB9CC ${t.offer.wait}\uBA85`:"-"}</td>`:""}
<td>${e(t.apply)}${l(!g&&!t.schedFrom&&!t.fixed)}<br><small>\uC785\uC8FC ${f(t.movein)}</small></td>
<td>${e(b(t))}</td>
</tr>`}).join(`
`);return`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${e(a.title||"\uCCAD\uC57D\uB9F5 \uC694\uC57D")}</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
body { font-family: Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; color: #111; font-size: 11px; margin: 0; padding: 16px; }
h1 { font-size: 18px; margin: 0 0 2px; } .sub { color: #444; margin: 0 0 10px; }
table { width: 100%; border-collapse: collapse; } th, td { border-bottom: 1px solid #ccc; padding: 5px 6px; text-align: left; vertical-align: top; }
th { background: #f1f3f5; font-size: 10.5px; } small { color: #555; } sup { color: #b45309; font-weight: 700; }
.note { margin-top: 10px; color: #444; font-size: 10px; line-height: 1.5; }
.bar { margin-bottom: 12px; } .bar button { font-size: 14px; padding: 8px 16px; }
@media print { .bar { display: none; } body { padding: 0; } }
</style></head><body>
<div class="bar"><button onclick="print()">\uC778\uC1C4 \xB7 PDF\uB85C \uC800\uC7A5</button></div>
<h1>${e(a.title||"\uCCAD\uC57D\uB9F5 \uC694\uC57D")}</h1>
${a.lead?`<p class="sub">${e(a.lead)}</p>`:""}
<p class="sub">${p()} \uAE30\uC900 \xB7 ${o.length}\uACF3${a.saved>0?` \xB7 \uBAA8\uC544 \uB454 \uB3C8 ${i(a.saved)}`:""}</p>
<table><thead><tr><th>\uB2E8\uC9C0</th><th>\uD310\uC815</th><th>\uBA74\uC801</th><th>\uCD1D \uBCF4\uC99D\uAE08</th><th>\uC6D4 \uC8FC\uAC70\uBE44</th><th>\uD544\uC694 \uD604\uAE08</th><th>\uCD9C\uD1F4\uADFC</th>${n?"<th>\uC774\uBC88 \uACF5\uAE09</th>":""}<th>\uC811\uC218 \xB7 \uC785\uC8FC</th><th>\uCD5C\uADFC \uACBD\uC7C1\uB960</th></tr></thead>
<tbody>${$}</tbody></table>
<p class="note"><sup>*</sup> \uCD94\uC815\uAC12: \uACF5\uACE0\uB85C \uC544\uC9C1 \uD655\uC778 \uBABB \uD55C \uAC12\uC774\uC5D0\uC694. \uCD5C\uC885 \uAE08\uC561\xB7\uC77C\uC815\xB7\uC790\uACA9\uC740 \uBC18\uB4DC\uC2DC \uACF5\uACE0\uBB38\uC73C\uB85C \uD655\uC778\uD558\uC138\uC694.<br>
\uC6D4 \uC8FC\uAC70\uBE44 = \uC6D4\uC138 + \uBCF4\uC99D\uAE08 \uB300\uCD9C \uC774\uC790 + \uAD00\uB9AC\uBE44. \uD544\uC694 \uD604\uAE08 = \uACC4\uC57D\uAE08 + \uC785\uC8FC \uB54C \uC794\uAE08 \uC911 \uB300\uCD9C \uC678 \uAE08\uC561 + \uAC00\uAD6C\xB7\uC774\uC0AC \uBE44\uC6A9.</p>
</body></html>`}function v(o,d,a){let n=window.open("","_blank");if(!n){alert("\uC0C8 \uCC3D\uC774 \uB9C9\uD614\uC5B4\uC694. \uD31D\uC5C5\uC744 \uD5C8\uC6A9\uD574 \uC8FC\uC138\uC694.");return}n.document.open(),n.document.write(c(o,d,a)),n.document.close()}export{v as openPrint,c as printHtml};
