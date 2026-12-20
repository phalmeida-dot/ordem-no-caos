import { useState, useRef, useEffect } from "react";
import { MessageCircle, Send, Loader2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useElecChatMessages, useSendElecChat, useSaveElecChatReply, useClearElecChat, useElecProfile } from "@/hooks/useElectronics";

const ElecAgent = () => {
  const { data: messages } = useElecChatMessages();
  const { data: profile } = useElecProfile();
  const healthProfile = null as any;
  const sendMsg = useSendElecChat();
  const saveReply = useSaveElecChatReply();
  const clearChat = useClearElecChat();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setLoading(true);

    try {
      await sendMsg.mutateAsync(text);

      const history = [
        ...(messages || []).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: text },
      ];

      const { data, error } = await supabase.functions.invoke("electronics-agent", {
        body: {
          messages: history,
          userProfile: {
            city: profile?.city,
            state: profile?.state,
            cep: profile?.cep,
            bigfive_openness: healthProfile?.bigfive_openness,
            bigfive_conscientiousness: healthProfile?.bigfive_conscientiousness,
            bigfive_extraversion: healthProfile?.bigfive_extraversion,
            bigfive_agreeableness: healthProfile?.bigfive_agreeableness,
            bigfive_neuroticism: healthProfile?.bigfive_neuroticism,
            activity_level: healthProfile?.activity_level,
            goal: healthProfile?.goal,
          },
        },
      });

      if (error) throw error;
      await saveReply.mutateAsync(data.reply);
    } catch {
      toast.error("Erro ao processar mensagem");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              Agente IA · Eletrônicos PRO
            </CardTitle>
            {messages && messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => clearChat.mutate()} className="text-xs text-muted-foreground">
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Limpar
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <ScrollArea className="h-[400px] pr-3" ref={scrollRef}>
            <div className="space-y-3">
              {(!messages || messages.length === 0) && (
                <div className="text-center py-8">
                  <MessageCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Olá! Sou seu assistente de eletrônicos. Pergunte sobre notebooks, celulares, eletrodomésticos...
                  </p>
                  <div className="flex flex-wrap gap-1 mt-3 justify-center">
                    {["notebook para dev no-code", "videogame gaming leve", "máquina lavar 12kg", "celular bom e barato"].map((s) => (
                      <Button key={s} variant="outline" size="sm" className="text-xs" onClick={() => { setInput(s); }}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {messages?.map((m) => (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground"
                  }`}>
                    {m.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p>{m.content}</p>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-secondary rounded-xl px-3 py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="flex gap-2">
            <Input
              placeholder="Pergunte sobre qualquer produto..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              disabled={loading}
              className="flex-1"
            />
            <Button onClick={send} disabled={loading || !input.trim()} size="icon">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ElecAgent;
