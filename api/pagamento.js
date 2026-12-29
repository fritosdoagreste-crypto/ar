const hyper = require('./_hyper');
// Os preços ficam no servidor: o navegador não consegue alterar o valor cobrado (em centavos)
const OFERTAS = { 1: ['ClimaLume 3 em 1 - 1 unidade', 18990], 2: ['Kit 2 ClimaLume + 2 brindes', 35990] };
const FRETES = { PAC: 1698, SEDEX: 3257 };
const num = v => String(v || '').replace(/\D/g, '');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });
  if (!process.env.HYPER_SECRET_KEY) return res.status(503).json({ erro: 'Pagamento ainda não configurado.' });
  const b = req.body || {};
  const oferta = OFERTAS[b.oferta], frete = FRETES[b.frete];
  const cartao = b.pagamento === 'cartao';
  if (!oferta || !frete || num(b.cpf).length !== 11 || !b.nome || !b.email || num(b.cep).length !== 8 || !b.rua || !b.numero || (cartao && !b.token))
    return res.status(400).json({ erro: 'Confira os dados preenchidos.' });

  const pedido = {
    amount: oferta[1] + frete,
    paymentMethod: cartao ? 'CREDIT_CARD' : 'PIX',
    customer: { name: b.nome, email: b.email, phone: num(b.fone), document: { number: num(b.cpf), type: 'CPF' } },
    shipping: { fee: frete, address: {
      street: b.rua, streetNumber: b.numero, complement: b.compl || '', zipCode: num(b.cep),
      neighborhood: b.bairro, city: b.cidade, state: String(b.uf).toUpperCase(), country: 'br' } },
    items: [{ title: oferta[0], unitPrice: oferta[1], quantity: 1, tangible: true }],
    traceable: true,
    ip: String(req.headers['x-forwarded-for'] || '').split(',')[0].trim(),
    metadata: { envio: b.frete }
  };
  if (cartao) { pedido.installments = 1; pedido.card = { hash: b.token }; }
  else pedido.pix = { expiresInDays: 1 };

  try {
    const r = await hyper('', pedido);
    if (!r.ok) {
      console.error('Gateway recusou o pedido', r.status, JSON.stringify(r.json));
      return res.status(502).json({ erro: 'Não foi possível processar o pagamento.' });
    }
    const t = r.dados;
    console.log('Transação criada', t.id, t.status);
    res.status(200).json({ id: t.id, status: String(t.status || '').toUpperCase(), pix: t.pix?.qrcode || '' });
  } catch (e) {
    console.error('Falha ao chamar o gateway', e.message);
    res.status(502).json({ erro: 'Não foi possível processar o pagamento.' });
  }
};
