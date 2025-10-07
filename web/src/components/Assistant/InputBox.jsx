import React, { useState } from 'react';
import './InputBox.css';

/**
 * Input box for sending messages to the assistant
 */
function InputBox({ onSendMessage, isLoading, disabled }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validation
    const trimmedMessage = message.trim();
    
    if (!trimmedMessage) {
      setError('Please enter a message');
      return;
    }

    if (trimmedMessage.length > 2000) {
      setError('Message is too long (max 2000 characters)');
      return;
    }

    // Clear error and send
    setError('');
    onSendMessage(trimmedMessage);
    setMessage('');
  };

  const handleKeyPress = (e) => {
    // Send on Enter, new line on Shift+Enter
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleChange = (e) => {
    setMessage(e.target.value);
    if (error) setError('');
  };

  return (
    <div className="input-box-container">
      {error && (
        <div className="input-error">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="input-box-form">
        <textarea
          className="message-input"
          placeholder="Ask about your health, meals, or wellness goals..."
          value={message}
          onChange={handleChange}
          onKeyPress={handleKeyPress}
          disabled={disabled || isLoading}
          rows={1}
          maxLength={2000}
        />
        
        <button
          type="submit"
          className="send-button"
          disabled={disabled || isLoading || !message.trim()}
        >
          {isLoading ? (
            <span className="button-spinner">⏳</span>
          ) : (
            <span>Send</span>
          )}
        </button>
      </form>
      
      <div className="input-hint">
        Press Enter to send, Shift+Enter for new line
      </div>
    </div>
  );
}

export default InputBox;