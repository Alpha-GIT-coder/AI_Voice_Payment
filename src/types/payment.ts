export interface PaymentData {
  currency: string;
  amount: number;
  paymentScheme: string;
  payeeType: 'single' | 'multiple';
  sourceAccount: string;
  payeeName: string;
  accountNumber: string;
  bankName: string;
  routingNumber: string;
  address: string;
  purpose: string;
  bicIban?: string;
  sortCode?: string;
  walletAlias?: string;
  cardNumber?: string;
}

export interface ConversationState {
  phase: 'initial' | 'domestic' | 'crossBorder' | 'payeeDetails' | 'validation' | 'auth' | 'complete';
  step: number;
  data: Partial<PaymentData>;
  isVoiceActive: boolean;
  errors: string[];
  exchangeRate?: number;
  fees: {
    flatFee: number;
    fxMarkup: number;
  };
}

export interface PaymentMessage {
  format: 'NACHA' | 'RTP' | 'ISO8583' | 'ISO20022';
  type: string;
  content: Record<string, any>;
}

export interface VoiceResponse {
  text: string;
  action?: 'continue' | 'validate' | 'error' | 'complete';
  nextStep?: number;
}