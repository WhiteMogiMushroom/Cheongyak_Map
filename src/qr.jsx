// QR 코드: 링크를 화면에 띄워 다른 기기 카메라로 찍게 한다 (qrcode-generator, 오프라인)
import { useEffect, useState } from 'react';
import { Sheet } from './ui.jsx';

// 링크 → SVG 문자열. 너무 길어 QR에 안 들어가면 null. QR 라이브러리는 처음 쓸 때 불러온다
export async function qrSvg(text) {
  const { default: qrcode } = await import('qrcode-generator');
  try {
    const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
  } catch { return null; }
}

// make: 링크를 만드는 async 함수 (열 때 만든다)
export function QrSheet({ open, onClose, make, title = 'QR 코드', note }) {
  const [svg, setSvg] = useState(undefined);
  useEffect(() => { if (!open) return; setSvg(undefined); let on = true; make().then(qrSvg).then(v => on && setSvg(v)).catch(() => on && setSvg(null)); return () => { on = false; }; }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {svg === undefined ? <p className="py-10 text-center text-[14px] text-slate-500">만드는 중…</p>
        : svg ? <div className="mx-auto w-full max-w-[320px] rounded-2xl bg-white p-2 ring-1 ring-slate-200 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        : <p className="rounded-xl bg-amber-50 p-3 text-[14px] text-amber-800">내용이 많아 QR 하나에 다 안 들어가요. "나에게 보내기" 링크로 옮겨 주세요.</p>}
      <p className="mt-3 text-[13px] leading-relaxed text-slate-600">{note || '새 기기의 카메라로 찍으면 링크가 열리고, 확인을 누르면 옮겨져요.'}</p>
    </Sheet>
  );
}
