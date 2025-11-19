export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (password.length < 6) {
    return { isValid: false, message: 'A senha deve ter pelo menos 6 caracteres' };
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    return { isValid: false, message: 'A senha deve conter pelo menos uma letra minúscula' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { isValid: false, message: 'A senha deve conter pelo menos uma letra maiúscula' };
  }
  
  if (!/(?=.*\d)/.test(password)) {
    return { isValid: false, message: 'A senha deve conter pelo menos um número' };
  }
  
  return { isValid: true };
};

export const validateCNPJ = (cnpj: string): boolean => {
  const cleaned = cnpj.replace(/\D/g, '');
  
  if (cleaned.length !== 14) {
    return false;
  }
  
  // Elimina CNPJs invalidos conhecidos
  if (/^(\d)\1{13}$/.test(cleaned)) {
    return false;
  }
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  let weight = 5;
  
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cleaned.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  let remainder = sum % 11;
  const digit1 = remainder < 2 ? 0 : 11 - remainder;
  
  if (parseInt(cleaned.charAt(12)) !== digit1) {
    return false;
  }
  
  // Validação do segundo dígito verificador
  sum = 0;
  weight = 6;
  
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cleaned.charAt(i)) * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  
  remainder = sum % 11;
  const digit2 = remainder < 2 ? 0 : 11 - remainder;
  
  return parseInt(cleaned.charAt(13)) === digit2;
};

export const validatePhone = (phone: string): boolean => {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 || cleaned.length === 11;
};

export const validateName = (name: string): boolean => {
  return name.trim().length >= 3 && name.trim().length <= 100;
};

export const validateAmount = (amount: string): boolean => {
  const num = parseFloat(amount.replace(',', '.'));
  return !isNaN(num) && num > 0 && num <= 999999.99;
};

export const validateRequired = (value: string): boolean => {
  return value.trim().length > 0;
};

export const validateDate = (date: string): boolean => {
  const dateObj = new Date(date);
  return !isNaN(dateObj.getTime());
};

export const validateFutureDate = (date: string): boolean => {
  const dateObj = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return dateObj >= today;
};

export const validatePastDate = (date: string): boolean => {
  const dateObj = new Date(date);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return dateObj <= today;
};

export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.length <= 2) {
    return cleaned;
  }
  
  if (cleaned.length <= 7) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`;
  }
  
  if (cleaned.length <= 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  
  return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7, 11)}`;
};

export const formatCNPJ = (cnpj: string): string => {
  const cleaned = cnpj.replace(/\D/g, '');
  
  if (cleaned.length <= 2) {
    return cleaned;
  }
  
  if (cleaned.length <= 5) {
    return `${cleaned.slice(0, 2)}.${cleaned.slice(2)}`;
  }
  
  if (cleaned.length <= 8) {
    return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5)}`;
  }
  
  if (cleaned.length <= 12) {
    return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8)}`;
  }
  
  return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8, 12)}-${cleaned.slice(12, 14)}`;
};

// Invoice-specific validations
export const validateInvoiceNumber = (number: string): boolean => {
  // Invoice number should be between 1 and 999999999
  const num = parseInt(number);
  return !isNaN(num) && num > 0 && num <= 999999999;
};

export const validateInvoiceAmount = (amount: string): { isValid: boolean; message?: string } => {
  const num = parseFloat(amount.replace(',', '.'));
  
  if (isNaN(num)) {
    return { isValid: false, message: 'Valor inválido' };
  }
  
  if (num <= 0) {
    return { isValid: false, message: 'Valor deve ser maior que zero' };
  }
  
  if (num > 999999.99) {
    return { isValid: false, message: 'Valor não pode exceder R$ 999.999,99' };
  }
  
  return { isValid: true };
};

export const validateInvoiceClient = (name: string, cnpj: string): { isValid: boolean; message?: string } => {
  if (!validateRequired(name)) {
    return { isValid: false, message: 'Nome do cliente é obrigatório' };
  }
  
  if (!validateName(name)) {
    return { isValid: false, message: 'Nome do cliente deve ter entre 3 e 100 caracteres' };
  }
  
  if (!validateRequired(cnpj)) {
    return { isValid: false, message: 'CNPJ do cliente é obrigatório' };
  }
  
  if (!validateCNPJ(cnpj)) {
    return { isValid: false, message: 'CNPJ inválido' };
  }
  
  return { isValid: true };
};

export const validateInvoiceDates = (issueDate: string, dueDate?: string): { isValid: boolean; message?: string } => {
  if (!validateRequired(issueDate)) {
    return { isValid: false, message: 'Data de emissão é obrigatória' };
  }
  
  if (!validateDate(issueDate)) {
    return { isValid: false, message: 'Data de emissão inválida' };
  }
  
  if (dueDate && validateRequired(dueDate)) {
    if (!validateDate(dueDate)) {
      return { isValid: false, message: 'Data de vencimento inválida' };
    }
    
    const issue = new Date(issueDate);
    const due = new Date(dueDate);
    
    if (due < issue) {
      return { isValid: false, message: 'Data de vencimento não pode ser anterior à data de emissão' };
    }
  }
  
  return { isValid: true };
};

export const validateInvoiceForNFE = (invoice: {
  clientName?: string;
  clientCnpj?: string;
  amount: number;
  description?: string;
}): { isValid: boolean; message?: string } => {
  // NF-e requires client information
  if (!validateRequired(invoice.clientName || '')) {
    return { isValid: false, message: 'Nome do cliente é obrigatório para emissão de NF-e' };
  }
  
  if (!validateRequired(invoice.clientCnpj || '')) {
    return { isValid: false, message: 'CNPJ do cliente é obrigatório para emissão de NF-e' };
  }
  
  if (!validateCNPJ(invoice.clientCnpj || '')) {
    return { isValid: false, message: 'CNPJ do cliente inválido para emissão de NF-e' };
  }
  
  if (invoice.amount <= 0) {
    return { isValid: false, message: 'Valor da nota fiscal deve ser maior que zero' };
  }
  
  // MEI limit: cannot issue NF-e for amounts above R$ 10.000 per month (simplified rule)
  // In a real implementation, this would check monthly accumulated
  if (invoice.amount > 10000) {
    return { 
      isValid: false, 
      message: 'MEI não pode emitir NF-e com valor acima de R$ 10.000,00' 
    };
  }
  
  return { isValid: true };
};

export const generateInvoiceNumber = (userId: string): string => {
  // In a real implementation, this would query the database for the last number
  // For now, generate a sequential number based on timestamp
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${timestamp}${random}`;
};