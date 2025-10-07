import React, { useState, useEffect } from 'react';
import MessageList from './MessageList';
import InputBox from './InputBox';
import ConversationList from './ConversationList';
import * as assistantService from '../../services/assistantService';
import './ChatInterface.css';

/**
 * Main AI Assistant Chat Interface
 */
function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  // Load conversation history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('assistant_current_conversation');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setMessages(data.messages || []);
        setCurrentConversationId(data.conversationId || null);
      } catch (err) {
        console.error('Failed to load conversation:', err);
      }
    }
  }, []);

  // Save conversation to localStorage whenever it changes
  useEffect(() => {
    if (messages.length > 0 || currentConversationId) {
      localStorage.setItem('assistant_current_conversation', JSON.stringify({
        messages,
        conversationId: currentConversationId
      }));
    }
  }, [messages, currentConversationId]);

  const loadConversations = async () => {
    try {
      const data = await assistantService.getConversations();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  };

  const loadConversation = async (conversationId) => {
    try {
      setIsLoading(true);
      const data = await assistantService.getConversation(conversationId);
      setMessages(data.messages || []);
      setCurrentConversationId(data.id);
      setError(null);
    } catch (err) {
      setError('Failed to load conversation: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (messageText) => {
    // Add user message immediately
    const userMessage = { role: 'user', content: messageText };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      // Send to API
      const response = await assistantService.sendMessage(
        messageText,
        currentConversationId
      );

      // Add assistant response
      const assistantMessage = { role: 'assistant', content: response.message };
      setMessages(prev => [...prev, assistantMessage]);
      
      // Update conversation ID if this was a new conversation
      if (!currentConversationId) {
        setCurrentConversationId(response.conversation_id);
        loadConversations(); // Refresh conversation list
      }

    } catch (err) {
      setError(err.message || 'Failed to send message');
      // Remove the optimistic user message on error
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConversation = () => {
    setMessages([]);
    setCurrentConversationId(null);
    setError(null);
    localStorage.removeItem('assistant_current_conversation');
  };

  const handleDeleteConversation = async (conversationId) => {
    try {
      await assistantService.deleteConversation(conversationId);
      
      // If we deleted the current conversation, start new one
      if (conversationId === currentConversationId) {
        handleNewConversation();
      }
      
      // Reload conversation list
      loadConversations();
    } catch (err) {
      setError('Failed to delete conversation: ' + err.message);
    }
  };

  return (
    <div className="chat-interface">
      {/* Sidebar */}
      <div className={`chat-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <ConversationList
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelectConversation={loadConversation}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
        />
      </div>

      {/* Main Chat Area */}
      <div className="chat-main">
        {/* Header */}
        <div className="chat-header">
          <button 
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>
          <div className="header-info">
            <h1>Wellness Assistant</h1>
            <p>Ask me about your health, nutrition, and wellness goals</p>
          </div>
          {currentConversationId && (
            <button 
              className="new-chat-button-header"
              onClick={handleNewConversation}
            >
              + New Chat
            </button>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="error-alert">
            <span>{error}</span>
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        {/* Messages */}
        <MessageList messages={messages} isLoading={isLoading} />

        {/* Input */}
        <InputBox 
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          disabled={false}
        />
      </div>
    </div>
  );
}

export default ChatInterface;