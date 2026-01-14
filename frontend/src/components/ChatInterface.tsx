import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import { Send, Bot, User, AlertCircle, CheckCircle } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;
  metadata?: any;
  timestamp: string;
}

interface ChatInterfaceProps {
  socket: Socket;
  conversationId: string;
  userId: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  socket,
  conversationId,
  userId,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEscalated, setIsEscalated] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load conversation history
    const loadHistory = async () => {
      try {
        const response = await fetch(
          `${API_URL}/chat/conversations/${conversationId}`,
        );
        const data = await response.json();
        if (data.messages) {
          setMessages(
            data.messages.map((msg: any) => ({
              role: msg.role,
              content: msg.content,
              agent: msg.agent,
              metadata: msg.metadata,
              timestamp: msg.createdAt,
            })),
          );
        }
      } catch (error) {
        console.error('Error loading history:', error);
      }
    };

    loadHistory();

    // Socket event listeners
    socket.on('message', (message: Message) => {
      setMessages((prev) => [...prev, message]);
      setIsLoading(false);
      scrollToBottom();
    });

    socket.on('escalated', (data: { ticketId: string }) => {
      setIsEscalated(true);
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content: `Your conversation has been escalated. Ticket ID: ${data.ticketId}`,
          timestamp: new Date().toISOString(),
        },
      ]);
      scrollToBottom();
    });

    socket.on('error', (error: { message: string }) => {
      setIsLoading(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'system',
          content: `Error: ${error.message}`,
          timestamp: new Date().toISOString(),
        },
      ]);
      scrollToBottom();
    });

    return () => {
      socket.off('message');
      socket.off('escalated');
      socket.off('error');
    };
  }, [socket, conversationId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Send message via socket
    socket.emit('send_message', {
      conversationId,
      userId,
      message: input,
    });

    inputRef.current?.focus();
  };

  const getAgentBadge = (agent?: string) => {
    if (!agent) return null;

    const badges: Record<string, { label: string; color: string }> = {
      faq: { label: 'FAQ Bot', color: 'bg-blue-100 text-blue-800' },
      troubleshooting: {
        label: 'Troubleshooting',
        color: 'bg-yellow-100 text-yellow-800',
      },
      escalation: {
        label: 'Escalation',
        color: 'bg-red-100 text-red-800',
      },
    };

    const badge = badges[agent] || { label: agent, color: 'bg-gray-100 text-gray-800' };

    return (
      <span
        className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${badge.color} ml-2`}
      >
        {badge.label}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-xl overflow-hidden flex flex-col h-[600px]">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bot className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Support Chat</h2>
          </div>
          {isEscalated && (
            <div className="flex items-center space-x-1 text-sm bg-white/20 px-3 py-1 rounded-full">
              <AlertCircle className="w-4 h-4" />
              <span>Escalated</span>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 mt-8">
            <Bot className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p>Start a conversation! Ask a question or describe an issue.</p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[75%] rounded-lg px-4 py-2 ${
                message.role === 'user'
                  ? 'bg-primary-600 text-white'
                  : message.role === 'system'
                    ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                    : 'bg-gray-100 text-gray-800'
              }`}
            >
              <div className="flex items-start space-x-2">
                {message.role === 'user' ? (
                  <User className="w-4 h-4 mt-1 flex-shrink-0" />
                ) : (
                  <Bot className="w-4 h-4 mt-1 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <div className="flex items-center flex-wrap">
                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                    {message.role === 'assistant' && getAgentBadge(message.agent)}
                  </div>
                  {message.metadata?.sources && message.metadata.sources.length > 0 && (
                    <div className="mt-2 text-xs opacity-75">
                      <p className="font-semibold mb-1">Sources:</p>
                      <ul className="list-disc list-inside space-y-1">
                        {message.metadata.sources.map((source: string, i: number) => (
                          <li key={i}>{source}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {message.metadata?.steps && message.metadata.steps.length > 0 && (
                    <div className="mt-2 text-xs opacity-75">
                      <p className="font-semibold mb-1">Steps:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        {message.metadata.steps.map((step: string, i: number) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-4 py-2">
              <div className="flex items-center space-x-2">
                <Bot className="w-4 h-4" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '0.1s' }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '0.2s' }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="border-t border-gray-200 p-4">
        <div className="flex space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Ask a question, describe an issue, or type "speak to human" to escalate
        </p>
      </form>
    </div>
  );
};

export default ChatInterface;

