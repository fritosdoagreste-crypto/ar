// Entrega só a chave PÚBLICA para o navegador criptografar o cartão
module.exports = (req, res) => res.status(200).json({ publicKey: process.env.HYPER_PUBLIC_KEY || '' });
