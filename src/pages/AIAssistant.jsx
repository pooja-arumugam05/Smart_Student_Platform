import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Send, Plus, Search, Trash2, Bot, Copy, Check, Menu, X, ChevronRight } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { v4 as uuidv4 } from 'uuid';
import Navbar from '../components/common/Navbar';
import { useChat } from '../hooks/useChat';
import { useAuth } from '../context/AuthContext';
import { callGroqJSON } from '../lib/groqClient';
import { groupByDate, truncate, formatRelativeTime } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function AIAssistant() {
  const { user } = useAuth();
  const location = useLocation();
  const { messages, sessionId, isLoading, sessions, historyReady, fetchSessions, loadSession, newChat, sendMessage, deleteSession } = useChat();
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [subjectTag, setSubjectTag] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const state = location.state;
    if (state?.subject) setSubjectTag(state.subject);
    if (state?.preload) setInput(state.preload);
  }, [location.state]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  async function handleSend() {
    if (!input.trim() || isLoading) return;
    const text = input.trim();
    if (text.length < 10) {
      toast.error('Please enter at least 10 characters.');
      return;
    }
    setInput('');
    setSuggestions([]);
    if (!user) {
      toast.error('Please sign in to use the AI assistant.');
      return;
    }
    const response = await sendMessage(text, subjectTag);
    if (!response) return;
    fetchSuggestions(response.content);
  }

  async function fetchSuggestions(aiResponse) {
    try {
      const topic = aiResponse.slice(0, 100);
      const result = await callGroqJSON(
        `Based on this response about "${topic}", suggest 3 short follow-up questions a student might ask. Return as JSON array of 3 strings.`,
        'You are a helpful tutor. Return only a JSON array of exactly 3 question strings.'
      );
      if (Array.isArray(result)) setSuggestions(result.slice(0, 3));
    } catch { setSuggestions([]); }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  async function copyMessage(content, id) {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('Copied!');
  }

  async function handleNewChat() {
    await newChat();
    setSuggestions([]);
    setInput('');
  }

  const filteredSessions = sessions.filter(s =>
    !searchQuery || s.content.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const grouped = groupByDate(filteredSessions, 'created_at');

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-very-dark-blue overflow-hidden">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'w-72' : 'w-0'} flex-shrink-0 transition-all duration-300 overflow-hidden bg-white dark:bg-dark-gray border-r border-gray-200 dark:border-muted-blue flex flex-col`}>
          <div className="p-4 border-b border-gray-200 dark:border-muted-blue flex-shrink-0">
            <button
              onClick={handleNewChat}
              className="w-full flex items-center justify-center gap-2 bg-dark-teal hover:bg-opacity-80 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> New Chat
            </button>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-blue" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-muted-blue bg-gray-50 dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {Object.entries(grouped).map(([group, items]) => (
              items.length > 0 && (
                <div key={group}>
                  <p className="text-xs font-semibold text-muted-blue dark:text-muted-blue/60 px-2 mb-1 uppercase tracking-wide">{group}</p>
                  <div className="space-y-1">
                    {items.map(s => (
                      <div
                        key={s.session_id}
                        onClick={() => loadSession(s.session_id)}
                        className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${s.session_id === sessionId ? 'bg-muted-blue/20 dark:bg-muted-blue/30 text-dark-teal dark:text-muted-blue' : 'hover:bg-gray-100 dark:hover:bg-dark-gray/50 text-gray-700 dark:text-gray-300'}`}
                      >
                        <Bot className="w-4 h-4 flex-shrink-0 opacity-60" />
                        <span className="text-xs flex-1 truncate">{truncate(s.content, 35)}</span>
                        <button
                          onClick={e => { e.stopPropagation(); deleteSession(s.session_id); }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
            {!historyReady && (
              <p className="text-xs text-muted-blue dark:text-muted-blue/60 text-center py-4">Loading history...</p>
            )}
            {historyReady && filteredSessions.length === 0 && (
              <p className="text-xs text-muted-blue dark:text-muted-blue/60 text-center py-4">No chat history yet</p>
            )}
          </div>
        </aside>

        {/* Main Chat */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chat toolbar */}
          <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-dark-gray border-b border-gray-200 dark:border-muted-blue flex-shrink-0">
            <button onClick={() => setSidebarOpen(v => !v)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-gray/50 transition-colors">
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-dark-teal to-muted-blue flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-dark-teal dark:text-muted-blue mb-2">ThinkMate AI</p>
                <p className="text-xs text-green-500">● Online</p>
              </div>
            </div>
            {subjectTag && (
              <span className="ml-auto px-3 py-1 bg-muted-blue/20 dark:bg-muted-blue/30 text-dark-teal dark:text-muted-blue text-xs font-semibold rounded-full">
                {subjectTag}
              </span>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-dark-teal to-muted-blue flex items-center justify-center mb-4 shadow-lg">
                  <Bot className="w-9 h-9 text-white" />
                </div>
                <h2 className="text-xl font-bold text-dark-gray dark:text-white mb-2">Hi, I'm ThinkMate AI! 👋</h2>
                <p className="text-muted-blue dark:text-muted-blue/70 text-sm max-w-sm">
                  I'm your personal academic assistant. Ask me anything about your studies, get explanations, or explore topics!
                </p>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                  {['Explain photosynthesis', 'Help me with algebra', 'What is Newton\'s 3rd law?', 'Tips for studying effectively'].map(s => (
                    <button key={s} onClick={() => setInput(s)} className="text-left px-4 py-3 rounded-xl border border-gray-200 dark:border-muted-blue text-sm text-gray-600 dark:text-gray-400 hover:bg-muted-blue/20 dark:hover:bg-muted-blue/30 hover:border-muted-blue dark:hover:border-muted-blue transition-colors">
                      {s} <ChevronRight className="inline w-3 h-3 ml-1" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map(msg => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-dark-teal to-muted-blue flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}
                <div className={`max-w-[75%] group relative ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${msg.role === 'user'
                    ? 'bg-dark-teal text-white rounded-tr-sm'
                    : 'bg-white dark:bg-dark-gray text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-muted-blue rounded-tl-sm'}`}
                  >
                    {msg.role === 'assistant' ? (
                      <div className="prose-custom">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : msg.content}
                  </div>
                  <div className={`flex items-center gap-2 mt-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <span className="text-xs text-muted-blue dark:text-muted-blue/60">
                      {formatRelativeTime(msg.created_at)}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        onClick={() => copyMessage(msg.content, msg.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-gray-100 dark:hover:bg-dark-gray/50 text-gray-400 hover:text-gray-600 transition-all"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-dark-teal to-muted-blue flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white dark:bg-dark-gray border border-gray-200 dark:border-muted-blue rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1 items-center h-4">
                    <div className="w-2 h-2 bg-muted-blue rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-blue rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            {/* Follow-up suggestions */}
            {suggestions.length > 0 && !isLoading && (
              <div className="flex flex-wrap gap-2 pl-11">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => { setInput(s); setSuggestions([]); }}
                    className="text-xs px-3 py-1.5 rounded-full border border-muted-blue dark:border-muted-blue text-dark-teal dark:text-muted-blue hover:bg-muted-blue/20 dark:hover:bg-muted-blue/30 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="flex-shrink-0 bg-white dark:bg-dark-gray border-t border-gray-200 dark:border-muted-blue px-4 py-4">
            <div className="max-w-4xl mx-auto flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => {
                    setInput(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="w-full px-4 py-3 pr-16 rounded-2xl border border-gray-200 dark:border-muted-blue bg-gray-50 dark:bg-dark-gray text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-dark-teal resize-none text-sm leading-relaxed overflow-hidden"
                  style={{ maxHeight: '120px' }}
                />
                <span className="absolute bottom-3 right-3 text-xs text-muted-blue">{input.length}</span>
              </div>
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="w-11 h-11 flex-shrink-0 bg-dark-teal hover:bg-opacity-80 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
