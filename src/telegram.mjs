export async function sendTelegram(botToken, chatId, text) {
  const chunks = []; let cur = '';
  for (const line of text.split('\n')) {
    if ((cur + line).length > 3800) { chunks.push(cur); cur = ''; }
    cur += line + '\n';
  }
  if (cur.trim()) chunks.push(cur);
  for (const c of chunks) {
    const r = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: c, parse_mode: 'HTML', disable_web_page_preview: true })
    });
    if (!r.ok) throw new Error('Telegram: ' + await r.text());
  }
}
