const express = require('express');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
const { createClient } = require('@supabase/supabase-js');
const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

const mp = new MercadoPagoConfig({ accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

app.get('/', (req, res) => res.send('Hamburgo1 backend rodando'));

app.post('/criar-pagamento', async (req, res) => {
  try {
    const { itens, total, nome, celular, entrega, endereco } = req.body;
    const pref = new Preference(mp);
    const result = await pref.create({
      body: {
        items: itens.map(i => ({ title: i.nome, quantity: Number(i.qtd), unit_price: Number(i.preco) })),
        payer: { name: nome, phone: { number: celular } },
        metadata: { nome, celular, entrega, endereco },
        back_urls: { success: 'https://wa.me/5561993660530', failure: 'https://wa.me/5561993660530' },
        auto_return: 'approved'
      }
    });
    await supabase.from('pedidos').insert([{ nome, celular, total, status: 'aguardando', entrega, endereco }]);
    res.json({ link: result.init_point });
  } catch (e) { res.status(500).json({ erro: 'Erro ao criar pagamento' }); }
});

// Pix dinâmico - AGORA NO LUGAR CERTO, depois do app
app.post('/criar-pix', async (req, res) => {
  try {
    const { total, nome, celular } = req.body;
    const payment = new Payment(mp);
    const result = await payment.create({
      body: {
        transaction_amount: Number(total),
        payment_method_id: 'pix',
        payer: { email: 'cliente@hamburgo1.com', first_name: nome, phone: { number: celular } },
        description: 'Pedido Hamburgo1'
      }
    });
    res.json({
      qr_code: result.point_of_interaction.transaction_data.qr_code,
      qr_code_base64: result.point_of_interaction.transaction_data.qr_code_base64
    });
  } catch (e) { res.status(500).json({ erro: 'Erro ao gerar Pix' }); }
});

app.post('/webhook/mercado-pago', async (req, res) => {
  try {
    const payment = new Payment(mp);
    const info = await payment.get({ id: req.body.data.id });
    if (info.status === 'approved') {
      await supabase.from('pagamentos').insert([{ status: 'pago', valor: info.transaction_amount, metodo: 'mercado_pago' }]);
      await supabase.from('pedidos').update({ status: 'pago' }).eq('nome', info.metadata?.nome);
    }
    res.sendStatus(200);
  } catch (e) { res.sendStatus(200); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Hamburgo1 rodando na porta ' + PORT));
