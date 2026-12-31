// 지도 창들이 같이 쓰는 키보드·붙여넣기 처리
import { useEffect, useRef } from 'react';
import { pastedImage } from '../../lib/photos';

/** Esc 누르면 닫음 */
export function useEscape(onClose: () => void, on = true) {
  const f = useRef(onClose);
  useEffect(() => { f.current = onClose; });
  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') f.current(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [on]);
}

/** 어디에 포커스가 있든 Ctrl+V 로 사진 받음. 글 붙여넣기는 그대로 둠 */
export function usePasteImage(onImage: (f: File) => void, on: boolean) {
  const f = useRef(onImage);
  useEffect(() => { f.current = onImage; });
  useEffect(() => {
    if (!on) return;
    const p = (e: ClipboardEvent) => {
      const img = pastedImage(e);
      if (!img) return;
      e.preventDefault();
      f.current(img);
    };
    addEventListener('paste', p);
    return () => removeEventListener('paste', p);
  }, [on]);
}
