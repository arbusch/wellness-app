import React from 'react';
import './MessageItem.css';

/**
 * Renders a single chat message
 */
function MessageItem({ message, isUser }) {
  const formatContent = (content) => {
    // Convert markdown-style bold to HTML
    let formatted = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert bullet points to proper lists
    const lines = formatted.split('\n');
    let inList = false;
    let result = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('-') || line.startsWith('•')) {
        if (!inList) {
          result.push('<ul>');
          inList = true;
        }
        result.push(`<li>${line.substring(1).trim()}</li>`);
      } else {
        if (inList) {
          result.push('</ul>');
          inList = false;
        }
        if (line) {
          result.push(`<p>${line}</p>`);
        }
      }
    }
    
    if (inList) {
      result.push('</ul>');
    }
    
    return result.join('');
  };

  return (
    <div className={`message-item ${isUser ? 'user-message' : 'assistant-message'}`}>
      <div className="message-avatar">
        {isUser ? (
          <div className="avatar-circle user-avatar">You</div>
        ) : (
          <div className="avatar-circle assistant-avatar">AI</div>
        )}
      </div>
      <div className="message-content">
        <div className="message-sender">
          {isUser ? 'You' : 'Wellness Assistant'}
        </div>
        <div 
          className="message-text"
          dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
        />
      </div>
    </div>
  );
}

export default MessageItem;