const BASE = 'https://api.hypercashbrasil.com.br/api/user/transactions';
module.exports = async (caminho, corpo) => {
  const auth = Buffer.from('x:' + process.env.HYPER_SECRET_KEY).toString('base64');
  const r = await fetch(BASE + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  const json = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, json, dados: json.data || json };
};
