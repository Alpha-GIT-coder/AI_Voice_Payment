import { PaymentData } from '../types/payment';

export const validateRoutingNumber = (routingNumber: string): boolean => {
  if (!/^\d{9}$/.test(routingNumber)) return false;
  
  // Simple checksum validation (ABA routing number algorithm)
  const digits = routingNumber.split('').map(Number);
  const checksum = (3 * (digits[0] + digits[3] + digits[6]) +
                   7 * (digits[1] + digits[4] + digits[7]) +
                   (digits[2] + digits[5] + digits[8])) % 10;
  return checksum === 0;
};

export const validateAccountNumber = (accountNumber: string): boolean => {
  return /^\d{4,17}$/.test(accountNumber);
};

export const validateBIC = (bic: string): boolean => {
  return /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic.toUpperCase());
};

export const validateIBAN = (iban: string): boolean => {
  const cleanIban = iban.replace(/\s/g, '').toUpperCase();
  return /^[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}$/.test(cleanIban);
};

export const deriveBankFromRouting = (routingNumber: string): string => {
  const bankMap: Record<string, string> = {
    '021000021': 'JPMorgan Chase Bank',
    '026009593': 'Bank of America',
    '111000025': 'Wells Fargo Bank',
    '121000248': 'Wells Fargo Bank',
    '031100649': 'JPMorgan Chase Bank',
    '044000804': 'Wells Fargo Bank',
    // Add more as needed
  };
  return bankMap[routingNumber] || 'Unknown Bank';
};

export const calculateFees = (amount: number, currency: string, exchangeRate?: number) => {
  const flatFeePercent = 0.02; // 2%
  const fxMarkupPercent = 0.02; // 2%
  
  let flatFee = amount * flatFeePercent;
  let fxMarkup = 0;
  
  if (currency !== 'USD' && exchangeRate) {
    fxMarkup = amount * fxMarkupPercent;
  }
  
  return { flatFee, fxMarkup };
};

export const validatePaymentData = (data: Partial<PaymentData>): string[] => {
  const errors: string[] = [];
  
  if (!data.amount || data.amount <= 0) {
    errors.push('Amount must be greater than 0');
  }
  
  if (!data.payeeName?.trim()) {
    errors.push('Payee name is required');
  }
  
  if (data.accountNumber && !validateAccountNumber(data.accountNumber)) {
    errors.push('Invalid account number format');
  }
  
  if (data.routingNumber && !validateRoutingNumber(data.routingNumber)) {
    errors.push('Invalid routing number');
  }
  
  if (data.bicIban && !validateBIC(data.bicIban) && !validateIBAN(data.bicIban)) {
    errors.push('Invalid BIC/IBAN format');
  }
  
  return errors;
};