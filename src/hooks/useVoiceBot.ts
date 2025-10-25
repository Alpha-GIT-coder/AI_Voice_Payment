import { useState, useCallback } from 'react';
import { ConversationState, PaymentData, VoiceResponse } from '../types/payment';
import { validatePaymentData, deriveBankFromRouting, calculateFees } from '../utils/paymentValidation';

const initialState: ConversationState = {
  phase: 'initial',
  step: 0,
  data: {},
  isVoiceActive: false,
  errors: [],
  fees: { flatFee: 0, fxMarkup: 0 }
};

export const useVoiceBot = () => {
  const [state, setState] = useState<ConversationState>(initialState);
  const [messages, setMessages] = useState<Array<{ text: string; isBot: boolean; timestamp: Date }>>([
    {
      text: "Hello! I'm your AI payment assistant. Say 'Send payment' or click the microphone to get started.",
      isBot: true,
      timestamp: new Date()
    }
  ]);

  const addMessage = useCallback((text: string, isBot: boolean = false) => {
    setMessages(prev => [...prev, { text, isBot, timestamp: new Date() }]);
  }, []);

  const processVoiceInput = useCallback((input: string): VoiceResponse => {
    const normalizedInput = input.toLowerCase().trim();
    
    //Initial trigger
    if (state.phase === 'initial' && (normalizedInput.includes('send payment') || normalizedInput.includes('make payment'))) {
      setState(prev => ({ ...prev, phase: 'initial', step: 1 }));
      return {
        text: "Great! I'll help you send a payment. Who should the payment be sent to?",
        action: 'continue',
        nextStep: 1
      };
    }

    //Phase-based processing
    switch (state.phase) {
      case 'initial':
        return handleInitialPhase(normalizedInput);
      case 'domestic':
        return handleDomesticPhase(normalizedInput);
      case 'crossBorder':
        return handleCrossBorderPhase(normalizedInput);
      case 'payeeDetails':
        return handlePayeeDetailsPhase(normalizedInput);
      default:
        return { text: "I'm sorry, I didn't understand. Could you please repeat that?" };
    }
  }, [state]);

  const handleInitialPhase = (input: string): VoiceResponse => {
    switch (state.step) {
      case 1: // Payee name
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, payeeName: input },
          step: 2 
        }));
        return {
          text: `Perfect! I'll send a payment to ${input}. Which currency would you like to use?`,
          action: 'continue',
          nextStep: 2
        };
      
      case 2: // Currency selection
        const currency = input.toUpperCase();
        if (currency === 'USD' || currency.includes('dollar')) {
          setState(prev => ({ 
            ...prev, 
            data: { ...prev.data, currency: 'USD' },
            phase: 'domestic',
            step: 1
          }));
          return {
            text: "I'll process this as a domestic USD payment. How much would you like to send?",
            action: 'continue'
          };
        } else {
          setState(prev => ({ 
            ...prev, 
            data: { ...prev.data, currency: currency },
            phase: 'crossBorder',
            step: 1,
            exchangeRate: 1.2 // Mock exchange rate
          }));
          return {
            text: `I'll process this as a cross-border ${currency} payment. How much would you like to send?`,
            action: 'continue'
          };
        }
      
      default:
        return { text: "Let's start over. Who should the payment be sent to?" };
    }
  };

  const handleDomesticPhase = (input: string): VoiceResponse => {
    switch (state.step) {
      case 1: // Amount
        const amount = parseFloat(input.replace(/[^\d.]/g, ''));
        if (isNaN(amount) || amount <= 0) {
          return { text: "Please provide a valid amount. How much would you like to send?" };
        }
        
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, amount },
          step: 2
        }));
        return {
          text: `Got it! $${amount.toFixed(2)}. What payment scheme would you prefer? I support ACH, Zelle, RTP, FedNow, or FedWire.`,
          action: 'continue'
        };
      
      case 2: // Payment scheme
        const schemes = ['ach', 'zelle', 'rtp', 'fednow', 'fedwire'];
        const selectedScheme = schemes.find(scheme => input.includes(scheme));
        
        if (!selectedScheme) {
          return { text: "Please choose from ACH, Zelle, RTP, FedNow, or FedWire." };
        }
        
        const fees = calculateFees(state.data.amount || 0, 'USD');
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, paymentScheme: selectedScheme.toUpperCase() },
          fees,
          step: 3
        }));
        
        return {
          text: `Great! I've selected ${selectedScheme.toUpperCase()}. There's a 2% transaction fee of $${fees.flatFee.toFixed(2)}. Is this payment for a single entity or multiple recipients?`,
          action: 'continue'
        };
      
      case 3: // Single or multiple
        const isSingle = input.includes('single') || input.includes('one');
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, payeeType: isSingle ? 'single' : 'multiple' },
          step: 4
        }));
        
        return {
          text: `Understood, ${isSingle ? 'single' : 'multiple'} recipient(s). Which account should be used to initiate the payment?`,
          action: 'continue'
        };
      
      case 4: // Source account
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, sourceAccount: input },
          phase: 'payeeDetails',
          step: 1
        }));
        
        return {
          text: `Perfect! Now I need the recipient's banking details. What's their account number?`,
          action: 'continue'
        };
      
      default:
        return { text: "Let me get the payment amount. How much would you like to send?" };
    }
  };

  const handleCrossBorderPhase = (input: string): VoiceResponse => {
    // Similar structure to domestic but with additional cross-border fields
    switch (state.step) {
      case 1: // Amount
        const amount = parseFloat(input.replace(/[^\d.]/g, ''));
        if (isNaN(amount) || amount <= 0) {
          return { text: "Please provide a valid amount." };
        }
        
        const fees = calculateFees(amount, state.data.currency || 'EUR', state.exchangeRate);
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, amount },
          fees,
          step: 2
        }));
        
        return {
          text: `${amount} ${state.data.currency}. With our 2% FX markup and 2% transaction fee, the total cost will be $${(amount + fees.flatFee + fees.fxMarkup).toFixed(2)}. Which account should initiate this payment?`,
          action: 'continue'
        };
      
      case 2: // Source account
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, sourceAccount: input },
          phase: 'payeeDetails',
          step: 1
        }));
        
        return {
          text: "Now I need the recipient's international banking details. What's their BIC or IBAN?",
          action: 'continue'
        };
      
      default:
        return { text: "Please provide the payment amount." };
    }
  };

  const handlePayeeDetailsPhase = (input: string): VoiceResponse => {
    switch (state.step) {
      case 1: // Account number or BIC/IBAN
        if (state.data.currency === 'USD') {
          // Domestic - account number
          setState(prev => ({ 
            ...prev, 
            data: { ...prev.data, accountNumber: input },
            step: 2
          }));
          return {
            text: "Got the account number. What's the routing number or bank name?",
            action: 'continue'
          };
        } else {
          // Cross-border - BIC/IBAN
          setState(prev => ({ 
            ...prev, 
            data: { ...prev.data, bicIban: input },
            step: 2
          }));
          return {
            text: "Perfect! What's their account number?",
            action: 'continue'
          };
        }
      
      case 2: // Routing number or account number
        if (state.data.currency === 'USD') {
          // Try to extract routing number
          const routingMatch = input.match(/\d{9}/);
          if (routingMatch) {
            const bankName = deriveBankFromRouting(routingMatch[0]);
            setState(prev => ({ 
              ...prev, 
              data: { 
                ...prev.data, 
                routingNumber: routingMatch[0],
                bankName 
              },
              step: 3
            }));
            return {
              text: `Found routing number for ${bankName}. What's the recipient's address?`,
              action: 'continue'
            };
          } else {
            setState(prev => ({ 
              ...prev, 
              data: { ...prev.data, bankName: input },
              step: 3
            }));
            return {
              text: `Bank: ${input}. I'll need the routing number later. What's the recipient's address?`,
              action: 'continue'
            };
          }
        } else {
          setState(prev => ({ 
            ...prev, 
            data: { ...prev.data, accountNumber: input },
            step: 3
          }));
          return {
            text: "Great! What's the recipient's address?",
            action: 'continue'
          };
        }
      
      case 3: // Address
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, address: input },
          step: 4
        }));
        return {
          text: "Perfect! Finally, what's the purpose of this payment?",
          action: 'continue'
        };
      
      case 4: // Purpose
        setState(prev => ({ 
          ...prev, 
          data: { ...prev.data, purpose: input },
          phase: 'validation'
        }));
        return {
          text: "Excellent! I have all the information needed. Let me validate the details and prepare your payment.",
          action: 'validate'
        };
      
      default:
        return { text: "Let me get the banking details. What's the account information?" };
    }
  };

  const validateAndPrepare = useCallback(() => {
    const errors = validatePaymentData(state.data);
    setState(prev => ({ ...prev, errors }));
    
    if (errors.length === 0) {
      setState(prev => ({ ...prev, phase: 'auth' }));
      return true;
    }
    return false;
  }, [state.data]);

  const reset = useCallback(() => {
    setState(initialState);
    setMessages([{
      text: "Hello! I'm your AI payment assistant. Say 'Send payment' or click the microphone to get started.",
      isBot: true,
      timestamp: new Date()
    }]);
  }, []);

  return {
    state,
    messages,
    addMessage,
    processVoiceInput,
    validateAndPrepare,
    reset
  };
};