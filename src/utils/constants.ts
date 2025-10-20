export const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3001/api' 
  : 'https://api.meicontrol.com.br/api';

export const APP_NAME = 'MEIControl';
export const APP_VERSION = '1.0.0';

export const COLORS = {
  primary: '#2E7D32', // Green for growth
  secondary: '#1976D2', // Blue for trust
  accent: '#FF6F00', // Orange for energy
  background: '#FFFFFF',
  surface: '#F5F5F5',
  text: '#212121',
  textSecondary: '#757575',
  border: '#E0E0E0',
  error: '#D32F2F',
  warning: '#F57C00',
  success: '#388E3C',
  info: '#0288D1',
};

export const SIZES = {
  small: 12,
  medium: 16,
  large: 20,
  xlarge: 24,
  xxlarge: 32,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const TRANSACTION_CATEGORIES = {
  income: [
    'Vendas',
    'Serviços',
    'Aluguéis',
    'Reembolsos',
    'Outras Receitas',
  ],
  expense: [
    'Aluguel',
    'Água e Luz',
    'Internet e Telefone',
    'Material de Escritório',
    'Marketing',
    'Transporte',
    'Alimentação',
    'Impostos',
    'Despesas Bancárias',
    'Outras Despesas',
  ],
};

export const PAYMENT_METHODS = [
  'Dinheiro',
  'PIX',
  'Transferência Bancária',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Boleto',
];

export const BUSINESS_CATEGORIES = [
  'Comércio',
  'Serviços',
  'Indústria',
  'Agropecuária',
  'Turismo',
  'Tecnologia',
  'Educação',
  'Saúde',
  'Construção Civil',
  'Transporte',
  'Alimentação',
  'Beleza e Estética',
  'Moda',
  'Outros',
];

export const REVENUE_RANGES = [
  'Até R$ 1.000/mês',
  'R$ 1.000 - R$ 2.500/mês',
  'R$ 2.500 - R$ 5.000/mês',
  'R$ 5.000 - R$ 10.000/mês',
  'Acima de R$ 10.000/mês',
];

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const DATE_FORMATS = {
  display: 'DD/MM/YYYY',
  api: 'YYYY-MM-DD',
  datetime: 'DD/MM/YYYY HH:mm',
  monthYear: 'MM/YYYY',
};

export const SUBSCRIPTION_PLANS = {
  trial: {
    name: 'Grátis',
    price: 0,
    features: [
      'Até 50 transações/mês',
      'Relatórios básicos',
      'Cálculo de DAS',
    ],
    limitations: [
      'Sem insights de IA',
      'Sem integração com NF-e',
      'Suporte limitado',
    ],
  },
  premium: {
    name: 'Premium',
    price: 29.90,
    features: [
      'Transações ilimitadas',
      'Relatórios avançados',
      'Insights de IA',
      'Integração com NF-e',
      'Suporte prioritário',
      'Exportação de dados',
    ],
    limitations: [],
  },
};