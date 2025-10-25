import React from 'react';
import { PaymentMessage } from '../types/payment';
import { FileText, Copy, Check } from 'lucide-react';

interface MessagePreviewProps {
  message: PaymentMessage;
  onCopy?: () => void;
  copied?: boolean;
}

export const MessagePreview: React.FC<MessagePreviewProps> = ({ message, onCopy, copied }) => {
  const formatContent = (content: any, indent = 0): string => {
    if (typeof content === 'object' && content !== null) {
      const spaces = '  '.repeat(indent);
      return Object.entries(content)
        .map(([key, value]) => {
          if (typeof value === 'object' && value !== null) {
            return `${spaces}${key}:\n${formatContent(value, indent + 1)}`;
          }
          return `${spaces}${key}: ${value}`;
        })
        .join('\n');
    }
    return String(content);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <FileText className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-semibold text-gray-900">Payment Message Preview</h3>
        </div>
        {onCopy && (
          <button
            onClick={onCopy}
            className="flex items-center space-x-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">Format</span>
          <span className="font-mono text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
            {message.format}
          </span>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">Type</span>
          <span className="text-sm text-gray-900">{message.type}</span>
        </div>

        <div className="p-4 bg-gray-900 rounded-lg overflow-hidden">
          <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap break-words overflow-x-auto">
            {formatContent(message.content)}
          </pre>
        </div>
      </div>
    </div>
  );
};