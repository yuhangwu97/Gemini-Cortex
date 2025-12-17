import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Sparkles, StopCircle, Trash2 } from 'lucide-react';
import { ChatMessage } from '../types';

export const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userText = input;
    setInput('');
    setIsStreaming(true);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
      timestamp: Date.now(),
    };

    // Placeholder for AI response
    const modelMsgId = (Date.now() + 1).toString();
    const modelMsgPlaceholder: ChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg, modelMsgPlaceholder]);

    try {
      // Convert current messages to history format for backend
      const history = messages.map(m => ({
        role: m.role,
        content: m.text
      }));

      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: history
        })
      });

      if (!response.ok) throw new Error("Backend connection failed");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;
        
        setMessages((prev) => 
          prev.map(msg => 
            msg.id === modelMsgId ? { ...msg, text: fullText } : msg
          )
        );
      }

    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => 
        prev.map(msg => 
          msg.id === modelMsgId ? { ...msg, text: 'Error: Could not connect to Python backend. Ensure it is running on port 8000.' } : msg
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  const renderMessageText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/```/);
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <div key={index} className="my-3 rounded-lg overflow-hidden border border-white/10 bg-[#1e1e1e] shadow-sm">
            <div className="bg-white/5 px-3 py-1 text-xs text-gray-400 border-b border-white/5 font-mono flex items-center gap-2">
               <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/20"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/20"></div>
               </div>
               <span className="ml-2">Code</span>
            </div>
            <pre className="p-3 overflow-x-auto text-sm font-mono text-indigo-100">
              <code>{part.trim()}</code>
            </pre>
          </div>
        );
      } else {
        return (
          <span key={index} className="whitespace-pre-wrap">
            {part.split(/(\*\*.*?\*\*)/).map((subPart, i) => {
              if (subPart.startsWith('**') && subPart.endsWith('**')) {
                return <strong key={i} className="text-white font-semibold">{subPart.slice(2, -2)}</strong>;
              }
              return subPart;
            })}
          </span>
        );
      }
    });
  };

  return (
    <div className="flex flex-col h-full relative">
      <div className="absolute top-0 left-0 right-0 z-20 px-6 py-4 bg-slate-950/80 backdrop-blur-md border-b border-white/5 flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-indigo-400" />
            LangGraph Chat
          </h2>
          <p className="text-xs text-slate-400">Powered by Python & LangGraph</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pt-20 pb-4 px-4 sm:px-6 space-y-6 scroll-smooth custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-indigo-500/30 blur-2xl rounded-full"></div>
              <div className="relative w-20 h-20 bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl">
                <Sparkles className="w-10 h-10 text-indigo-400" />
              </div>
            </div>
            <h3 className="text-2xl font-semibold text-white mb-3">System Online.</h3>
            <p className="text-slate-400 max-w-md leading-relaxed">
              LangGraph backend connected. I'm ready to handle complex workflows and reasoning tasks.
            </p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div
              className={`
                w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg border
                ${msg.role === 'user' 
                  ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-200' 
                  : 'bg-slate-800/50 border-white/10 text-emerald-400'}
              `}
            >
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            
            <div
              className={`
                max-w-[85%] sm:max-w-[75%] rounded-2xl px-5 py-4 shadow-lg backdrop-blur-sm
                ${msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-sm' 
                  : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-sm'}
              `}
            >
              <div className="text-sm leading-relaxed">
                {msg.text ? renderMessageText(msg.text) : (
                  <span className="flex items-center gap-2 text-slate-400 italic">
                    <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 sm:p-6 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent z-20">
        <div className="max-w-4xl mx-auto relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-20 group-hover:opacity-40 transition duration-500 blur"></div>
          <div className="relative flex items-center bg-slate-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Ask anything..."
              disabled={isStreaming}
              className="w-full bg-transparent text-white placeholder-slate-500 px-5 py-4 focus:outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="mr-2 p-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 transition-all duration-200 shadow-lg shadow-indigo-500/20"
            >
              {isStreaming ? <StopCircle className="w-5 h-5 animate-pulse" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};