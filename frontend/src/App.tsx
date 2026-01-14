import { useState, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [userId] = useState<string>(() => {
    // Generate or retrieve user ID
    let id = localStorage.getItem('userId');
    if (!id) {
      id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('userId', id);
    }
    return id;
  });

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(API_URL, {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('Connected to server');
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    setSocket(newSocket);

    // Create or get conversation
    const initConversation = async () => {
      try {
        const response = await axios.post(`${API_URL}/chat/conversations`, {
          userId,
        });
        setConversationId(response.data.id);
        
        // Join conversation room
        if (response.data.id) {
          newSocket.emit('join_conversation', {
            conversationId: response.data.id,
            userId,
          });
        }
      } catch (error) {
        console.error('Error creating conversation:', error);
      }
    };

    initConversation();

    return () => {
      newSocket.close();
    };
  }, [userId]);

  if (!socket || !conversationId) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Connecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <header className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Multi-Agent Customer Support
            </h1>
            <p className="text-gray-600">
              Intelligent support powered by specialized AI agents
            </p>
          </header>
          <ChatInterface
            socket={socket}
            conversationId={conversationId}
            userId={userId}
          />
        </div>
      </div>
    </div>
  );
}

export default App;

