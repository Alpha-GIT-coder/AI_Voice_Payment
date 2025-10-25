import React from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

interface VoiceIndicatorProps {
  isListening: boolean;
  isSpeaking: boolean;
  onToggleListening: () => void;
  isSupported: boolean;
}

export const VoiceIndicator: React.FC<VoiceIndicatorProps> = ({
  isListening,
  isSpeaking,
  onToggleListening,
  isSupported
}) => {
  return (
    <div className="flex items-center justify-center space-x-4 mb-6">
      <button
        onClick={onToggleListening}
        disabled={!isSupported}
        className={`relative p-4 rounded-full transition-all duration-300 transform hover:scale-105 ${
          isListening
            ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
            : isSupported
            ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
            : 'bg-gray-400 text-white cursor-not-allowed'
        } ${!isSupported ? 'opacity-50' : ''}`}
        title={!isSupported ? 'Voice input not supported in this browser' : isListening ? 'Stop listening' : 'Start voice input'}
      >
        {isListening ? (
          <Mic className="w-8 h-8" />
        ) : (
          <MicOff className="w-8 h-8" />
        )}
        
        {isListening && (
          <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30"></div>
        )}
      </button>
      
      {/* Listening Status */}
      {isListening && (
        <div className="flex items-center space-x-2 text-red-600">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium">Listening...</span>
        </div>
      )}
      
      {/* Speaking Status */}
      {isSpeaking && (
        <div className="flex items-center space-x-2 text-blue-600">
          <Volume2 className="w-6 h-6 animate-pulse" />
          <span className="text-sm font-medium mr-2">Speaking</span>
          <div className="flex space-x-1">
            <div className="w-2 h-6 bg-blue-500 rounded animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-4 bg-blue-500 rounded animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-8 bg-blue-500 rounded animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      )}
    </div>
  );
};