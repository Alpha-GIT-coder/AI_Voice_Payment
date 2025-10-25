import { PaymentData, PaymentMessage } from '../types/payment';

export const composePaymentMessage = (data: PaymentData): PaymentMessage => {
  const { paymentScheme, currency } = data;
  
  if (currency === 'USD') {
    switch (paymentScheme) {
      case 'ACH':
      case 'Zelle':
        return composeNACHAMessage(data);
      case 'RTP':
      case 'FedNow':
        return composeRTPMessage(data);
      case 'FedWire':
        return composeRTPMessage(data);
      default:
        return composeNACHAMessage(data);
    }
  } else {
    return composeISO20022Message(data);
  }
};

const composeNACHAMessage = (data: PaymentData): PaymentMessage => {
  return {
    format: 'NACHA',
    type: 'Credit Transfer',
    content: {
      batchHeader: {
        serviceClassCode: '220',
        companyName: 'PAYMENT_INITIATOR',
        companyDiscretionaryData: '',
        companyIdentification: '1234567890',
        standardEntryClassCode: 'PPD',
        companyEntryDescription: 'PAYMENT',
        companyDescriptiveDate: new Date().toISOString().slice(0, 10),
        effectiveEntryDate: new Date().toISOString().slice(0, 10),
        originatingDFIIdentification: '12345678'
      },
      entryDetail: {
        transactionCode: '22',
        receivingDFIIdentification: data.routingNumber.slice(0, 8),
        checkDigit: data.routingNumber.slice(8),
        dfiAccountNumber: data.accountNumber,
        amount: Math.round(data.amount * 100),
        individualIdentificationNumber: '',
        individualName: data.payeeName,
        discretionaryData: '',
        addendaRecordIndicator: '1',
        traceNumber: Date.now().toString().slice(-15)
      },
      addenda: {
        paymentRelatedInformation: data.purpose || 'Payment'
      }
    }
  };
};

const composeRTPMessage = (data: PaymentData): PaymentMessage => {
  return {
    format: 'RTP',
    type: 'Credit Transfer',
    content: {
      msgId: `RTP${Date.now()}`,
      creationDateTime: new Date().toISOString(),
      numberOfTransactions: '1',
      instructingAgent: {
        financialInstitutionId: {
          bicfi: 'ORIGBANKXXX'
        }
      },
      instructedAgent: {
        financialInstitutionId: {
          bicfi: 'DESTBANKXXX'
        }
      },
      paymentInstruction: {
        paymentInformationId: `PI${Date.now()}`,
        paymentMethod: 'TRA',
        requestedExecutionDate: new Date().toISOString().slice(0, 10),
        debtor: {
          name: 'Payment Initiator'
        },
        debtorAccount: {
          identification: data.sourceAccount
        },
        creditor: {
          name: data.payeeName,
          postalAddress: {
            addressLine: [data.address]
          }
        },
        creditorAccount: {
          identification: data.accountNumber
        },
        instructedAmount: {
          value: data.amount.toFixed(2),
          currency: data.currency
        },
        remittanceInformation: {
          unstructured: data.purpose || 'Payment'
        }
      }
    }
  };
};

const composeISO20022Message = (data: PaymentData): PaymentMessage => {
  return {
    format: 'ISO20022',
    type: 'pacs.008 - FIToFICstmrCdtTrf',
    content: {
      grpHdr: {
        msgId: `MSG${Date.now()}`,
        creDtTm: new Date().toISOString(),
        nbOfTxs: '1',
        sttlmInf: {
          sttlmMtd: 'COVE'
        },
        instgAgt: {
          finInstnId: {
            bic: 'ORIGBANKXXX'
          }
        },
        instdAgt: {
          finInstnId: {
            bic: data.bicIban?.slice(0, 11) || 'DESTBANKXXX'
          }
        }
      },
      cdtTrfTxInf: {
        pmtId: {
          instrId: `INSTR${Date.now()}`,
          endToEndId: `E2E${Date.now()}`
        },
        intrBkSttlmAmt: {
          value: data.amount.toFixed(2),
          ccy: data.currency
        },
        dbtr: {
          nm: 'Payment Initiator'
        },
        dbtrAcct: {
          id: {
            othr: {
              id: data.sourceAccount
            }
          }
        },
        dbtrAgt: {
          finInstnId: {
            bic: 'ORIGBANKXXX'
          }
        },
        cdtr: {
          nm: data.payeeName,
          pstlAdr: {
            adrLine: data.address
          }
        },
        cdtrAcct: {
          id: {
            iban: data.bicIban?.startsWith('GB') ? data.bicIban : undefined,
            othr: data.bicIban?.startsWith('GB') ? undefined : {
              id: data.accountNumber
            }
          }
        },
        cdtrAgt: {
          finInstnId: {
            bic: data.bicIban?.slice(0, 11) || data.bankName
          }
        },
        rmtInf: {
          ustrd: data.purpose || 'Cross-border payment'
        }
      }
    }
  };
};