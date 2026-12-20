import { useState } from "react";
import { Youtube, Search, Loader2, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { openExternal } from "@/lib/open-external";
interface Video {
  videoId: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  description: string;
}

const ElecYouTubeReviews = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);


  const searchReviews = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("youtube-search", {
        body: {
          query: `review ${query} 2025 2026`,
          maxResults: 9,
          order: "relevance",
          locationFilter: "BR",
        },
      });
      if (error) throw error;
      setVideos(data.videos || []);

      // Cache reviews
      if (user && data.videos?.length) {
        const rows = data.videos.slice(0, 6).map((v: Video) => ({
          user_id: user.id,
          product_name: query,
          video_id: v.videoId,
          channel_name: v.channelTitle,
          title: v.title,
          thumbnail_url: v.thumbnail,
        }));
        await supabase.from("electronics_yt_reviews").insert(rows);
      }
    } catch {
      toast.error("Erro ao buscar vídeos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Youtube className="w-5 h-5 text-red-500" />
            Reviews YouTube Integrados
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Busque reviews dos principais canais BR: Canaltech, TudoCelular, TecMundo, TecnoArt, EuTestei e mais.
          </p>

          <div className="flex gap-2">
            <Input
              placeholder='Ex: "Lenovo IdeaPad Slim 3" ou "PS5"'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchReviews()}
              className="flex-1"
            />
            <Button onClick={searchReviews} disabled={loading || !query.trim()} variant="outline">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {videos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {videos.map((v) => (
            <Card key={v.videoId} className="overflow-hidden hover:border-primary/30 transition-colors">
              <button
                type="button"
                onClick={() => openExternal(`https://www.youtube.com/watch?v=${v.videoId}`)}
                className="w-full text-left"
                title="Abrir vídeo no YouTube"
              >
                {v.thumbnail && (
                  <img src={v.thumbnail} alt={v.title} className="w-full h-36 object-cover" loading="lazy" />
                )}
                <CardContent className="p-3 space-y-1">
                  <p className="text-xs font-medium text-foreground line-clamp-2">{v.title}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">{v.channelTitle}</span>
                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                  </div>
                </CardContent>
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ElecYouTubeReviews;
