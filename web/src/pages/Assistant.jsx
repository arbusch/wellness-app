import React from 'react';
import ChatInterface from '../components/Assistant/ChatInterface';

/**
 * Assistant Page - Full screen AI chat interface
 */
function Assistant() {
  return (
    <div style={{ height: '100vh', overflow: 'hidden' }}>
      <ChatInterface />
    </div>
  );
}

export default Assistant;