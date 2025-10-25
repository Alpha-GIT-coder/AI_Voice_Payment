import React from 'react';
import { PaymentData } from '../types/payment';
import { calculateFees } from '../utils/paymentValidation';
import { DollarSign, ArrowRight, Building, CreditCard } from 'lucide-react';

interface PaymentSummaryProps {
  data: PaymentData;
  exchangeRate?: number;
}

export const PaymentSummary: React.FC<PaymentSummaryProps> = ({ data, exchangeRate }) => {
  const fees = calculateFees(data.amount, data.currency, exchangeRate);
  const totalAmount = data.amount + fees.flatFee + fees.fxMarkup;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
        <DollarSign className="w-5 h-5 mr-2 text-blue-500" />
        Payment Summary
      </h3>
      
      <div className="space-y-4">
        {/* Amount Section */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">Transfer Amount</span>
          <span className="text-lg font-bold text-gray-900">
            {data.currency} {data.amount.toFixed(2)}
          </span>
        </div>
        
        {/* Exchange Rate */}
        {data.currency !== 'USD' && exchangeRate && (
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <span className="text-sm font-medium text-blue-600">Exchange Rate</span>
            <span className="text-sm font-semibold text-blue-800">
              1 {data.currency} = {exchangeRate.toFixed(4)} USD
            </span>
          </div>
        )}
        
        {/* Fees */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Transaction Fee (2%)</span>
            <span className="text-gray-900">${fees.flatFee.toFixed(2)}</span>
          </div>
          {fees.fxMarkup > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">FX Markup (2%)</span>
              <span className="text-gray-900">${fees.fxMarkup.toFixed(2)}</span>
            </div>
          )}
        </div>
        
        <hr className="border-gray-200" />
        
        {/* Total */}
        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
          <span className="text-sm font-medium text-green-700">Total Charge</span>
          <span className="text-lg font-bold text-green-800">
            ${totalAmount.toFixed(2)}
          </span>
        </div>
        
        {/* Payment Flow */}
        <div className="flex items-center justify-between pt-4">
          <div className="flex items-center space-x-2">
            <Building className="w-4 h-4 text-gray-500" />
            <div>
              <p className="text-xs text-gray-500">From</p>
              <p className="text-sm font-medium">{data.sourceAccount}</p>
            </div>
          </div>
          
          <ArrowRight className="w-5 h-5 text-gray-400" />
          
          <div className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-gray-500" />
            <div className="text-right">
              <p className="text-xs text-gray-500">To</p>
              <p className="text-sm font-medium">{data.payeeName}</p>
              <p className="text-xs text-gray-400">{data.bankName}</p>
            </div>
          </div>
        </div>
        
        {/* Payment Method */}
        <div className="text-center pt-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {data.paymentScheme} Payment
          </span>
        </div>
      </div>
    </div>
  );
};