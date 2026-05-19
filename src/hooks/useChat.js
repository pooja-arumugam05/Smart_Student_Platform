import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient';
import { callGroq } from '../lib/groqClient';
import { useAuth } from '../context/AuthContext';

function mapSaveError(error) {
  if (error.code === '42501') {
    return 'Chat could not be saved (permission denied). Make sure you are logged in and the database schema is set up in Supabase.';
  }
  if (error.code === '42P01') {
    return 'Chat table is missing. Run schema.sql in your Supabase SQL editor.';
  }
  return error.message || 'Failed to save chat message';
}

async function saveChatMessage(message, userId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error('You must be signed in to save chat history.');
  }

  const { error } = await supabase.from('chat_messages').insert({
    id: message.id,
    user_id: userId,
    session_id: message.session_id,
    role: message.role,
    content: message.content,
    subject_tag: message.subject_tag || null,
  });

  if (error) {
    const err = new Error(mapSaveError(error));
    err.code = error.code;
    throw err;
  }
}

export function useChat() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [sessionId, setSessionId] = useState(() => uuidv4());
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [historyReady, setHistoryReady] = useState(false);

  const buildSystemPrompt = useCallback((subjectTag = '') => {
    return `You are an intelligent academic assistant for a ${profile?.education_type || 'student'} student named ${profile?.full_name || 'student'}. Your goal is to provide clear, accurate, well-structured responses. Use simple language appropriate for a ${profile?.education_type || 'student'} student.${subjectTag ? `\nCurrent subject context: ${subjectTag}.` : ''}\nAcademic goals: ${profile?.academic_goals || 'general academic excellence'}.\nFormat responses with proper headings, bullet points, and numbered steps where appropriate. Use markdown formatting.`;
  }, [profile]);

  const fetchSessions = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('session_id, content, created_at')
        .eq('user_id', user.id)
        .eq('role', 'user')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Sessions fetch error:', error);
        if (error.code === '42P01') {
          toast.error('Chat history table not found. Run schema.sql in Supabase.');
        }
        return;
      }

      if (!data) return;
      const seen = new Set();
      const unique = [];
      data.forEach(msg => {
        if (!seen.has(msg.session_id)) {
          seen.add(msg.session_id);
          unique.push(msg);
        }
      });
      setSessions(unique);
    } catch (err) {
      console.error('Sessions fetch error:', err);
    } finally {
      setHistoryReady(true);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchSessions();
    } else {
      setSessions([]);
      setHistoryReady(false);
    }
  }, [user, fetchSessions]);

  async function loadSession(sid) {
    if (!user) return;
    setSessionId(sid);
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_id', sid)
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Load session error:', error);
        toast.error('Could not load this chat.');
        return;
      }
      if (data) setMessages(data);
    } catch (err) {
      console.error('Load session error:', err);
    }
  }

  async function newChat() {
    const sid = uuidv4();
    setSessionId(sid);
    setMessages([]);
    return sid;
  }

  async function sendMessage(content, subjectTag = '') {
    if (!user || !content.trim()) return;

    const userMsg = {
      id: uuidv4(),
      user_id: user.id,
      session_id: sessionId,
      role: 'user',
      content: content.trim(),
      subject_tag: subjectTag,
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      try {
        await saveChatMessage(userMsg, user.id);
      } catch (saveErr) {
        console.error('User message save error:', saveErr);
        toast.error(saveErr.message);
      }

      const historyForGroq = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content,
      }));

      const aiContent = await callGroq(
        historyForGroq,
        buildSystemPrompt(subjectTag),
        2048
      );

      const assistantMsg = {
        id: uuidv4(),
        user_id: user.id,
        session_id: sessionId,
        role: 'assistant',
        content: aiContent,
        subject_tag: subjectTag,
        created_at: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMsg]);

      try {
        await saveChatMessage(assistantMsg, user.id);
        await fetchSessions();
      } catch (saveErr) {
        console.error('Assistant message save error:', saveErr);
        toast.error(saveErr.message);
      }

      return assistantMsg;
    } catch (err) {
      console.error('Send message error:', err);
      const detail = err?.message || 'Unknown error';
      toast.error(detail);
      const errMsg = {
        id: uuidv4(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${detail}`,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }

  async function deleteSession(sid) {
    if (!user) return;
    const { error } = await supabase
      .from('chat_messages')
      .delete()
      .eq('session_id', sid)
      .eq('user_id', user.id);
    if (error) {
      toast.error('Could not delete chat');
      return;
    }
    setSessions(prev => prev.filter(s => s.session_id !== sid));
    if (sid === sessionId) await newChat();
  }

  return {
    messages,
    setMessages,
    sessionId,
    isLoading,
    sessions,
    historyReady,
    fetchSessions,
    loadSession,
    newChat,
    sendMessage,
    deleteSession,
    buildSystemPrompt,
  };
}
