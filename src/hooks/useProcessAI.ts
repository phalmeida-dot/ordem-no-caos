import { useState, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { ProcessResult } from './useProcessSearch';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function useProcessAI() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const analyzeProcess = useCallback(async (processo: ProcessResult) => {
    if (!user) return;

    setMessages([]);
    setStreaming(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analise-ia-processo`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            processo,
            movimentacoes: processo.movimentos?.slice(0, 30) || [],
            numero_processo: processo.numeroProcesso,
          }),
        }
      );

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) { toast.error('Rate limit. Tente novamente em breve.'); return; }
        if (resp.status === 402) { toast.error('Créditos insuficientes.'); return; }
        throw new Error('Erro na análise IA');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assistantContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantContent += content;
              setMessages([{ role: 'assistant', content: assistantContent }]);
            }
          } catch {}
        }
      }
    } catch (e) {
      toast.error('Erro na análise IA');
    } finally {
      setStreaming(false);
    }
  }, [user]);

  const sendMessage = useCallback(async (
    userMessage: string,
    processo: ProcessResult,
  ) => {
    if (!user || streaming) return;

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    setStreaming(true);

    try {
      const { data: { session: s } } = await supabase.auth.getSession();
      const tk = s?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analise-ia-processo`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tk}`,
          },
          body: JSON.stringify({
            messages: [
              { role: 'user', content: `Contexto do processo: ${JSON.stringify(processo)}` },
              ...newMessages,
            ],
            numero_processo: processo.numeroProcesso,
          }),
        }
      );

      if (!resp.ok || !resp.body) throw new Error('Erro');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assistantContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantContent += content;
              setMessages([
                ...newMessages,
                { role: 'assistant', content: assistantContent },
              ]);
            }
          } catch {}
        }
      }
    } catch {
      toast.error('Erro ao enviar mensagem');
    } finally {
      setStreaming(false);
    }
  }, [user, messages, streaming]);

  const clearChat = useCallback(() => setMessages([]), []);

  return { messages, streaming, analyzeProcess, sendMessage, clearChat };
}
