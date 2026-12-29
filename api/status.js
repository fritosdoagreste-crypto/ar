const hyper = require('./_hyper');
module.exports = async (req, res) => {
  const id = String(req.query.id || '');
  if (!/^[\w-]{6,64}$/.test(id)) return res.status(400).json({ erro: 'Pedido inválido' });
  try {
    const r = await hyper('/' + id);
    res.status(r.ok ? 200 : 502).json({ status: String(r.dados.status || '').toUpperCase() });
  } catch { res.status(502).json({ erro: 'Indisponível' }); }
};
