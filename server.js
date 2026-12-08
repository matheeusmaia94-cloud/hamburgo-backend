// Pix dinâmico - gera QR com valor do pedido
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
