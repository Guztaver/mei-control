const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Get the dev user
  const devUser = await prisma.user.findUnique({
    where: { email: 'dev@test.com' }
  });

  if (!devUser) {
    console.log('Dev user not found. Please create the dev user first.');
    return;
  }

  console.log('Creating sample transactions for user:', devUser.email);

  // Sample transactions
  const sampleTransactions = [
    // Income transactions
    {
      userId: devUser.id,
      type: 'income',
      amount: 5000.00,
      category: 'Vendas',
      description: 'Venda de produtos - Cliente A',
      date: new Date('2025-01-15'),
      paymentMethod: 'Transferência Bancária'
    },
    {
      userId: devUser.id,
      type: 'income',
      amount: 1200.00,
      category: 'Serviços',
      description: 'Consultoria - Projeto X',
      date: new Date('2025-01-18'),
      paymentMethod: 'PIX'
    },
    {
      userId: devUser.id,
      type: 'income',
      amount: 3500.00,
      category: 'Vendas',
      description: 'Venda de equipamentos',
      date: new Date('2025-01-20'),
      paymentMethod: 'Cartão'
    },
    {
      userId: devUser.id,
      type: 'income',
      amount: 800.00,
      category: 'Outras Receitas',
      description: 'Reembolso de despesas',
      date: new Date('2025-01-22'),
      paymentMethod: 'Dinheiro'
    },
    
    // Expense transactions
    {
      userId: devUser.id,
      type: 'expense',
      amount: 1500.00,
      category: 'Aluguel',
      description: 'Aluguel do escritório - Janeiro',
      date: new Date('2025-01-05'),
      paymentMethod: 'Transferência Bancária'
    },
    {
      userId: devUser.id,
      type: 'expense',
      amount: 350.00,
      category: 'Contas',
      description: 'Conta de energia - Janeiro',
      date: new Date('2025-01-10'),
      paymentMethod: 'PIX'
    },
    {
      userId: devUser.id,
      type: 'expense',
      amount: 200.00,
      category: 'Contas',
      description: 'Internet e telefone',
      date: new Date('2025-01-12'),
      paymentMethod: 'Cartão'
    },
    {
      userId: devUser.id,
      type: 'expense',
      amount: 450.00,
      category: 'Marketing',
      description: 'Anúncios online - Janeiro',
      date: new Date('2025-01-08'),
      paymentMethod: 'Cartão'
    },
    {
      userId: devUser.id,
      type: 'expense',
      amount: 300.00,
      category: 'Outras Despesas',
      description: 'Material de escritório',
      date: new Date('2025-01-25'),
      paymentMethod: 'Dinheiro'
    }
  ];

  // Insert transactions
  for (const transaction of sampleTransactions) {
    await prisma.transaction.create({
      data: transaction
    });
  }

  console.log(`Created ${sampleTransactions.length} sample transactions`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });