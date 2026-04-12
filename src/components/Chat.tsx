import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, X } from 'lucide-react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Chat as ChatSession } from '@google/genai';

interface ChatProps {
  chatSession: ChatSession | null;
  onClose?: () => void;
}

export function Chat({ chatSession, onClose }: ChatProps) {
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !chatSession) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const response = await chatSession.sendMessage({ message: userMsg });
      setMessages(prev => [...prev, { role: 'model', text: response.text || "I couldn't generate a response." }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, an error occurred while processing your request." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      height: '100%',
      display: 'flex', flexDirection: 'column',
      background: '#FAFAFA',
      overflow: 'hidden'
    }}>
      <div style={{
        background: '#FFFFFF', borderBottom: '1px solid #EEEEEE',
        padding: '16px 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0066FF' }} />
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '1.2rem', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>
            Assistant
          </h3>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            style={{ 
              background: 'transparent', border: 'none', cursor: 'pointer', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              padding: 4, color: '#111' 
            }}
          >
            <X size={24} />
          </button>
        )}
      </div>

      <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#888', marginTop: 40 }}>
            <MessageSquare size={32} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem' }}>
              Ask questions about the analyzed document.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                background: msg.role === 'user' ? '#111' : '#FFF',
                color: msg.role === 'user' ? '#FFF' : '#111',
                border: msg.role === 'user' ? 'none' : '1px solid #EEE',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0',
                boxShadow: msg.role === 'user' ? 'none' : '0 2px 8px rgba(0,0,0,0.02)'
              }}
            >
              <div className="markdown-body" style={{ color: 'inherit', fontSize: '0.9rem' }}>
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>
            </motion.div>
          ))
        )}
        
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              alignSelf: 'flex-start',
              background: '#FFF', border: '1px solid #EEE',
              padding: '12px 16px', borderRadius: '12px 12px 12px 0',
              display: 'flex', gap: 6, alignItems: 'center'
            }}
          >
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#CCC', animation: 'blink 1s infinite' }} />
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#CCC', animation: 'blink 1s infinite 0.2s' }} />
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#CCC', animation: 'blink 1s infinite 0.4s' }} />
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ padding: 24, background: '#FFFFFF', borderTop: '1px solid #EEEEEE', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a question..."
            disabled={!chatSession || isLoading}
            style={{
              flex: 1, padding: '12px 16px', border: '1px solid #DDD',
              borderRadius: 0, fontFamily: 'var(--font-display)', 
              fontSize: window.innerWidth < 768 ? '16px' : '0.9rem',
              outline: 'none', transition: 'border-color 0.2s'
            }}
            onFocus={e => e.currentTarget.style.borderColor = '#111'}
            onBlur={e => e.currentTarget.style.borderColor = '#DDD'}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || !chatSession || isLoading}
            className="touch-base"
            style={{
              width: 44, height: 44, background: '#111', color: '#FFF',
              border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: (!input.trim() || !chatSession || isLoading) ? 'not-allowed' : 'pointer',
              opacity: (!input.trim() || !chatSession || isLoading) ? 0.3 : 1,
              transition: 'opacity 0.2s'
            }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
