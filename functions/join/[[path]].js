// 通關密語短網址（2026-12-08）：/join/<代號> 轉到 /members/join/?c=<代號>，登入後密語自動帶入
// QR Code 只放這條短網址，背後規則改了圖也不用換；LINE 連結可加 ?openExternalBrowser=1 讓 LINE 改用手機瀏覽器開（Google 擋 LINE 內建瀏覽器登入）
export const onRequest = ({ request }) => {
  const m = new URL(request.url).pathname.match(/^\/join\/([a-z0-9][a-z0-9-]{1,40})\/?$/);
  return new Response(null, { status: 302, headers: { Location: m ? '/members/join/?c=' + m[1] : '/members/join/',
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
};
