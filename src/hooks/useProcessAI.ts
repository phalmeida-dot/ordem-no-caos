import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import type { ProcessResult } from './useProcessSearch';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function useProcessAI() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);

  const analyzeProcess = useCallback(async (processo: ProcessResult) => {
    setStreaming(true);
    const movCount = processo.movimentos?.length ?? 0;
    const resumoLocal = [
      `### Resumo local do processo ${processo.numeroProcesso}`,
      '',
      '- **Modo 100% offline ativo:** nenhuma informação processual é enviada para servidores externos.',
      `- **Movimentações registradas localmente:** ${movCount}`,
      '- Utilize o histórico local e suas anotações para acompanhar prazos e decisões com total privacidade.',
    ].join('\n');
    setMessages([{ role: 'assistant', content: resumoLocal }]);
    toast.info('Resumo gerado localmente (modo 100% offline).');
    setStreaming(false);
  }, []);

  const sendMessage = useCallback(async (question: string, _processo?: ProcessResult) => {
    if (!question.trim()) return;
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: question },
      {
        role: 'assistant',
        content:
          'O Ordem no Caos opera 100% offline, sem conexão com servidores de IA na nuvem. Registre suas notas diretamente no processo.',
      },
    ]);
  }, []);

  const stopStreaming = useCallback(() => {
    setStreaming(false);
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    streaming,
    analyzeProcess,
    sendMessage,
    stopStreaming,
    clearChat,
  };
}
