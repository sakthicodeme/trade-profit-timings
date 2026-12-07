// Google Calendar via a service account (no extra npm packages).
import crypto from 'node:crypto';
const b64u = b => Buffer.from(b).toString('base64url');

async function token(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/calendar',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3300
  }));
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` })
  });
  if (!r.ok) throw new Error('Google token: ' + await r.text());
  return (await r.json()).access_token;
}

// Deterministic id (hex is valid for Google event ids) -> re-running the job never duplicates events.
const eventId = key => 'tp' + crypto.createHash('sha1').update(key).digest('hex');

export async function addEvents(saJson, calendarId, events, cfg) {
  const sa = JSON.parse(saJson);
  const tk = await token(sa);
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
  const hdr = { authorization: `Bearer ${tk}`, 'content-type': 'application/json' };
  let created = 0, updated = 0;
  for (const ev of events) {
    const id = eventId(`${ev.city}|${ev.startMs}`);
    const body = {
      id, summary: ev.summary, description: ev.description, colorId: cfg.calendarColorId,
      start: { dateTime: new Date(ev.startMs).toISOString(), timeZone: cfg.timezone },
      end:   { dateTime: new Date(Math.max(ev.endMs, ev.startMs + 60000)).toISOString(), timeZone: cfg.timezone },
      reminders: { useDefault: false, overrides: cfg.reminderMinutesBefore.map(m => ({ method: 'popup', minutes: m })) }
    };
    let r = await fetch(base, { method: 'POST', headers: hdr, body: JSON.stringify(body) });
    if (r.status === 409) { r = await fetch(`${base}/${id}`, { method: 'PUT', headers: hdr, body: JSON.stringify(body) }); updated++; }
    else created++;
    if (!r.ok) throw new Error(`Calendar (${ev.summary}): ${r.status} ${await r.text()}`);
  }
  return { created, updated };
}
