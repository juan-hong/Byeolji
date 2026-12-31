// 캡처 읽기를 따로 도는 스레드에서. 그동안 지도가 안 멈춤
import { readShot, type Pixels, type Site, type Spot } from './shotImport';

export type ShotJob = { im: Pixels; spots: Spot[]; site: Site };

addEventListener('message', (e: MessageEvent<ShotJob>) => {
  const { im, spots, site } = e.data;
  postMessage(readShot(im, spots, site));
});
