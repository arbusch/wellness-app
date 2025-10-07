import React, { useEffect, useRef } from 'react';
import MessageItem from './MessageItem';
import './MessageList.css';

/**
 * Displays the list of messages in a conversation
 */
function MessageList({ messages, isLoading }) {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="message-list">
      {messages.length === 0 && !isLoading && (
        <div className="empty-state">
          <div className="empty-icon">💬</div>
          <h3>Start a Conversation</h3>
          <p>Ask me about your health metrics, meal plans, nutrition, or wellness goals!</p>
          
          <div className="example-questions">
            <p className="example-title">Try asking:</p>
            <div className="example-chips">
              <span className="example-chip">What's my current BMI?</span>
              <span className="example-chip">What's on my meal plan today?</span>
              <span className="example-chip">How close am I to my weight goal?</span>
              <span className="example-chip">Have I been getting enough protein?</span>
            </div>
          </div>
        </div>
      )}

      {messages.map((message, index) => (
        <MessageItem
          key={index}
          message={message}
          isUser={message.role === 'user'}
        />
      ))}

      {isLoading && (
        <div className="message-item assistant-message">
          <div className="message-avatar">
            <div className="avatar-circle assistant-avatar">AI</div>
          </div>
          <div className="message-content">
            <div className="message-sender">Wellness Assistant</div>
            <div className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}

export default MessageList;