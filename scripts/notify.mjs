// 디스코드 웹후크 알림. GitHub Secret DISCORD_WEBHOOK_URL 에 웹후크 주소를 넣으면 켜진다.
// (디스코드 채널 → 설정 → 연동 → 웹후크 → 새 웹후크 → 웹후크 URL 복사)
const SITE = process.env.SITE_URL || 'https://whitemogimushroom.github.io/Cheongyak_Map/';
const COLOR = { new: 0x2563eb, due: 0xf59e0b, comp: 0x16a34a };
const HEAD = { new: '🆕 새 공고', due: '⏰ 마감 임박', comp: '📊 경쟁률 게시' };

const dday = (d, now) => Math.round((Date.parse(d) - Date.parse(now)) / 864e5);
export function embedOf(x, kind, now, names = {}) {
  const lines = [];
  if (x.date) lines.push(`공고 ${x.date}${x.close ? ` · 마감 ${x.close} (D-${Math.max(0, dday(x.close, now))})` : ''}`);
  if (x.detail?.apply) lines.push(`접수 ${x.detail.apply[0]} ~ ${x.detail.apply[1]}${x.detail.win ? ` · 발표 ${x.detail.win}` : ''}`);
  const units = (x.supply || []).filter(u => u.area || u.type).slice(0, 4);
  if (units.length) lines.push(units.map(u => `${u.type || ''}${u.area ? ` ${u.area}㎡` : ''}${u.count ? ` ${u.count}세대` : ''}${u.dep != null ? ` · ${u.dep.toLocaleString('ko-KR')}만/${u.rent ?? '-'}만` : ''}`.trim()).join('\n'));
  const own = (x.match || []).filter(m => m.how === 'name').map(m => names[m.id] || m.id);
  if (own.length) lines.push(`⭐ 관심 단지: ${own.join(', ')}`);
  else if (x.match?.length) lines.push(`같은 유형 후보 ${x.match.length}곳 (포함 여부는 공고문 확인)`);
  return { title: `${HEAD[kind]} · [${x.src}] ${x.title}`.slice(0, 256), url: x.url, description: lines.join('\n').slice(0, 1000) || undefined, color: COLOR[kind] };
}

// groups: { new: [...], due: [...], comp: [...] } → 디스코드 메시지 (메시지당 임베드 10개)
export function buildMessages(groups, now, names) {
  const embeds = [];
  for (const kind of ['due', 'new', 'comp']) for (const x of groups[kind] || []) embeds.push(embedOf(x, kind, now, names));
  if (!embeds.length) return [];
  const total = ['due', 'new', 'comp'].map((k) => groups[k]?.length ? `${HEAD[k]} ${groups[k].length}` : '').filter(Boolean).join(' · ');
  const msgs = [];
  for (let i = 0; i < embeds.length; i += 10) msgs.push({ username: '청약맵', content: i ? undefined : `🏠 **청약맵** ${total}\n<${SITE}#home>`, embeds: embeds.slice(i, i + 10), allowed_mentions: { parse: [] } });
  return msgs;
}

export async function notify(groups, now, names, { dry = false } = {}) {
  const msgs = buildMessages(groups, now, names);
  if (!msgs.length) return 0;
  if (dry) { console.log('--- 디스코드 (dry) ---\n' + JSON.stringify(msgs, null, 1).slice(0, 3000)); return msgs.length; }
  const hook = process.env.DISCORD_WEBHOOK_URL;
  if (!hook) { console.log('알림 설정 없음 (DISCORD_WEBHOOK_URL)'); return 0; }
  for (const m of msgs) {
    const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) }).catch(e => ({ ok: false, status: e.message }));
    console.log('discord', r.status);
    await new Promise(res => setTimeout(res, 800));   // 웹후크 속도 제한
  }
  return msgs.length;
}
