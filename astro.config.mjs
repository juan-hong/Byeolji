import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// 정적 사이트. 결과는 dist/ (Cloudflare 가 그대로 게시)
export default defineConfig({
  site: 'https://byeolji.app',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // 개편 전 HTML 과 비교하려고 줄바꿈 그대로 둠
  compressHTML: false,
  integrations: [react()],
});
