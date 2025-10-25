import React, { useState, useCallback } from 'react';
import { VoiceIndicator } from './components/VoiceIndicator';
import { ChatMessage } from './components/ChatMessage';
import { PaymentSummary } from './components/PaymentSummary';
import { AuthenticationModal } from './components/AuthenticationModal';
import { MessagePreview } from './components/MessagePreview';
import { useVoiceBot } from './hooks/useVoiceBot';
import { useVoiceRecognition } from './hooks/useVoiceRecognition';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { composePaymentMessage } from './utils/messageComposer';
import { PaymentData } from './types/payment';
import { Headphones, CreditCard, RefreshCw, Send, CheckCircle, AlertCircle } from 'lucide-react';

function App() {
  const { state, messages, addMessage, processVoiceInput, validateAndPrepare, reset } = useVoiceBot();
  const [inputText, setInputText] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState(null);
  const [isComplete, setIsComplete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const { speak, isSpeaking } = useTextToSpeech({
    rate: 0.9,
    pitch: 1,
    volume: 0.8
  });

  const handleVoiceResult = useCallback((transcript: string) => {
    console.log('Voice input received:', transcript);
    setVoiceError(null);
    handleTextInput(transcript);
  }, []);

  const handleVoiceError = useCallback((error: string) => {
    console.error('Voice recognition error:', error);
    setVoiceError(error);
  }, []);

  const { isListening, isSupported, toggleListening } = useVoiceRecognition({
    onResult: handleVoiceResult,
    onError: handleVoiceError,
    continuous: false,
    interimResults: false
  });

  const handleVoiceToggle = useCallback(() => {
    if (!isSupported) {
      setVoiceError('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }
    setVoiceError(null);
    toggleListening();
  }, [isSupported, toggleListening]);

  const handleTextInput = useCallback((text: string) => {
    if (!text.trim()) return;
    
    addMessage(text, false);
    setInputText('');
    
    const response = processVoiceInput(text);
    
    // Add bot response and speak it
    addMessage(response.text, true);
    speak(response.text);
    
    if (response.action === 'validate') {
      setTimeout(() => {
        const validationMessage = validateAndPrepare() 
          ? "All details look good! Please review the payment summary below and proceed with authentication."
          : "I found some issues with the payment details. Please check the errors and provide the missing information.";
        
        addMessage(validationMessage, true);
        speak(validationMessage);
      }, 1000);
    }
  }, [addMessage, processVoiceInput, validateAndPrepare]);

  const handleAuthenticate = useCallback(async (otp: string, pin: string) => {
    setIsAuthenticating(true);
    
    // Simulate authentication process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate payment message
    const message = composePaymentMessage(state.data as PaymentData);
    setPaymentMessage(message);
    
    setIsAuthenticating(false);
    setShowAuth(false);
    setIsComplete(true);
    
    const successMessage = "Payment has been successfully processed and forwarded to the payment engine! 🎉";
    addMessage(successMessage, true);
    speak(successMessage);
  }, [state.data, addMessage]);

  const handleCopyMessage = useCallback(() => {
    if (paymentMessage) {
      navigator.clipboard.writeText(JSON.stringify(paymentMessage, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [paymentMessage]);

  const proceedToAuth = () => {
    if (validateAndPrepare()) {
      setShowAuth(true);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="p-3 bg-blue-500 rounded-full">
              <Headphones className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">AI Voice Payment Bot</h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Intelligent voice-powered payment assistant for seamless domestic and cross-border transactions. 
            Simply speak or type to initiate payments with advanced security and validation.
          </p>
        </div>

        {/* Voice Interface */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          {/* Voice Support Warning */}
          {!isSupported && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4 flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-amber-800">Voice Input Not Available</h4>
                <p className="text-sm text-amber-700 mt-1">
                  Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari for voice input, or continue with text input.
                </p>
              </div>
            </div>
          )}

          {/* Voice Error Display */}
          {voiceError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-red-800">Voice Input Error</h4>
                <p className="text-sm text-red-700 mt-1">{voiceError}</p>
              </div>
            </div>
          )}

          <VoiceIndicator
            isListening={isListening}
            isSpeaking={isSpeaking}
            onToggleListening={handleVoiceToggle}
            isSupported={isSupported}
          />
          
          {/* Text Input */}
          <div className="flex space-x-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleTextInput(inputText)}
              placeholder={isSupported ? "Type your message or use voice..." : "Type your message..."}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={isSpeaking || isListening}
            />
            <button
              onClick={() => handleTextInput(inputText)}
              disabled={!inputText.trim() || isSpeaking || isListening}
              className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6 max-h-96 overflow-y-auto">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <CreditCard className="w-5 h-5 mr-2 text-blue-500" />
            Conversation
          </h2>
          <div className="space-y-4">
            {messages.map((message, index) => (
              <ChatMessage
                key={index}
                message={message.text}
                isBot={message.isBot}
                timestamp={message.timestamp}
              />
            ))}
          </div>
        </div>

        {/* Payment Summary */}
        {state.phase === 'validation' && state.data.amount && (
          <div className="mb-6">
            <PaymentSummary 
              data={state.data as PaymentData} 
              exchangeRate={state.exchangeRate}
            />
            
            {state.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-medium text-red-800 mb-2">Please fix the following issues:</h3>
                <ul className="text-sm text-red-700 space-y-1">
                  {state.errors.map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}
            
            <div className="flex justify-center">
              <button
                onClick={proceedToAuth}
                disabled={state.errors.length > 0}
                className="bg-green-500 text-white px-8 py-3 rounded-lg font-medium hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                <CheckCircle className="w-5 h-5" />
                <span>Proceed to Authentication</span>
              </button>
            </div>
          </div>
        )}

        {/* Payment Message Preview */}
        {paymentMessage && (
          <div className="mb-6">
            <MessagePreview 
              message={paymentMessage} 
              onCopy={handleCopyMessage}
              copied={copied}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center space-x-4">
          <button
            onClick={reset}
            className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors flex items-center space-x-2"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Start New Payment</span>
          </button>
          
          {isComplete && (
            <div className="flex items-center space-x-2 text-green-600">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Payment Successfully Processed</span>
            </div>
          )}
        </div>

        {/* Authentication Modal */}
        <AuthenticationModal
          isOpen={showAuth}
          onClose={() => setShowAuth(false)}
          onAuthenticate={handleAuthenticate}
          isLoading={isAuthenticating}
        />

        {/* Features Footer */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-6 bg-white rounded-xl shadow-lg">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Headphones className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Voice-First Design</h3>
            <p className="text-sm text-gray-600">
              {isSupported 
                ? "Natural language processing with intelligent conversation flow" 
                : "Text-based intelligent conversation flow (voice not supported in this browser)"
              }
            </p>
          </div>
          
          <div className="p-6 bg-white rounded-xl shadow-lg">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CreditCard className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Multi-Payment Support</h3>
            <p className="text-sm text-gray-600">ACH, Zelle, RTP, FedNow, FedWire, and cross-border payments</p>
          </div>
          
          <div className="p-6 bg-white rounded-xl shadow-lg">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Enterprise Security</h3>
            <p className="text-sm text-gray-600">2FA authentication with OTP and PIN verification</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;