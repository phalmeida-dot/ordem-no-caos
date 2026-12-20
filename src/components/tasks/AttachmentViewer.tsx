import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, ExternalLink, Download, FileText, Image as ImageIcon, Video, Link2, File } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DemandAttachment } from '@/lib/demands-api';
import { openExternal } from '@/lib/open-external';

interface AttachmentViewerProps {
  attachment: DemandAttachment & { link_url?: string | null };
  open: boolean;
  onClose: () => void;
  t: (key: string) => string;
}

const isGoogleDriveLink = (url: string) =>
  /drive\.google\.com\/(file\/d\/|open\?id=|drive\/folders\/)/i.test(url) ||
  /docs\.google\.com\/(document|spreadsheets|presentation|forms)/i.test(url);

const getGoogleDriveEmbedUrl = (url: string): string => {
  // Google Docs/Sheets/Slides/Forms - change /edit to /preview
  if (/docs\.google\.com\/(document|spreadsheets|presentation|forms)/.test(url)) {
    return url.replace(/\/(edit|view)(#.*)?(\?.*)?$/, '/preview');
  }
  // Google Drive file - extract ID and use preview
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match) {
    return `https://drive.google.com/file/d/${match[1]}/preview`;
  }
  return url;
};

const getFileCategory = (att: DemandAttachment & { link_url?: string | null }) => {
  if (att.link_url) {
    if (isGoogleDriveLink(att.link_url)) return 'google-drive';
    if (/youtube\.com|youtu\.be/i.test(att.link_url)) return 'youtube';
    return 'external-link';
  }
  const type = att.file_type || '';
  const name = att.file_name.toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv')) return 'text';
  return 'file';
};

const getYouTubeEmbedUrl = (url: string): string | null => {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

export const AttachmentViewer = ({ attachment, open, onClose, t }: AttachmentViewerProps) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const category = getFileCategory(attachment);

  const loadSignedUrl = async () => {
    if (signedUrl || attachment.link_url) return;
    setLoading(true);
    const { data } = await supabase.storage.from('attachments').createSignedUrl(attachment.file_path, 3600);
    if (data?.signedUrl) setSignedUrl(data.signedUrl);
    setLoading(false);
  };

  // Load URL when opening
  if (open && !signedUrl && !attachment.link_url && !loading) {
    loadSignedUrl();
  }

  const url = attachment.link_url || signedUrl;

  const handleOpenExternal = () => {
    if (url) openExternal(url);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-4 pb-2 flex-row items-center justify-between gap-2 space-y-0">
          <DialogTitle className="text-sm font-medium truncate flex items-center gap-2">
            {category === 'image' && <ImageIcon className="w-4 h-4 text-primary shrink-0" />}
            {category === 'video' && <Video className="w-4 h-4 text-primary shrink-0" />}
            {category === 'pdf' && <FileText className="w-4 h-4 text-destructive shrink-0" />}
            {(category === 'google-drive' || category === 'external-link' || category === 'youtube') && <Link2 className="w-4 h-4 text-primary shrink-0" />}
            {(category === 'file' || category === 'text') && <File className="w-4 h-4 text-muted-foreground shrink-0" />}
            <span className="truncate">{attachment.file_name}</span>
          </DialogTitle>
          <div className="flex items-center gap-1 shrink-0">
            {url && (
              <Button variant="ghost" size="sm" onClick={handleOpenExternal} className="gap-1">
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            )}
            {!attachment.link_url && url && (
              <Button variant="ghost" size="sm" onClick={handleOpenExternal} className="gap-1">
                <Download className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 p-4 pt-2 overflow-auto">
          {loading && (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
              {t('tasks.loading')}...
            </div>
          )}

          {!loading && url && category === 'image' && (
            <div className="flex items-center justify-center">
              <img src={url} alt={attachment.file_name} className="max-w-full max-h-[70vh] rounded-lg object-contain" />
            </div>
          )}

          {!loading && url && category === 'video' && (
            <div className="flex items-center justify-center">
              <video src={url} controls className="max-w-full max-h-[70vh] rounded-lg" />
            </div>
          )}

          {!loading && url && category === 'pdf' && (
            <iframe src={url} className="w-full h-[70vh] rounded-lg border border-border" title={attachment.file_name} />
          )}

          {!loading && url && category === 'google-drive' && (
            <iframe
              src={getGoogleDriveEmbedUrl(url)}
              className="w-full h-[70vh] rounded-lg border border-border"
              title={attachment.file_name}
              allow="autoplay"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          )}

          {!loading && url && category === 'youtube' && (
            <div className="flex items-center justify-center">
              <iframe
                src={getYouTubeEmbedUrl(url) || url}
                className="w-full aspect-video max-w-3xl rounded-lg border border-border"
                title={attachment.file_name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {!loading && url && category === 'external-link' && (
            <div className="flex flex-col items-center justify-center h-48 gap-4">
              <Link2 className="w-12 h-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground text-center break-all max-w-md">{url}</p>
              <Button onClick={handleOpenExternal} className="gap-2">
                <ExternalLink className="w-4 h-4" /> {t('tasks.openLink')}
              </Button>
            </div>
          )}

          {!loading && url && category === 'text' && (
            <iframe src={url} className="w-full h-[70vh] rounded-lg border border-border bg-card" title={attachment.file_name} />
          )}

          {!loading && url && category === 'file' && (
            <div className="flex flex-col items-center justify-center h-48 gap-4">
              <File className="w-12 h-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{attachment.file_name}</p>
              <Button onClick={handleOpenExternal} className="gap-2">
                <Download className="w-4 h-4" /> {t('tasks.downloadFile')}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const getAttachmentIcon = (att: DemandAttachment & { link_url?: string | null }) => {
  const cat = getFileCategory(att);
  if (cat === 'image') return <ImageIcon className="w-4 h-4 text-primary" />;
  if (cat === 'video') return <Video className="w-4 h-4 text-primary" />;
  if (cat === 'pdf') return <FileText className="w-4 h-4 text-destructive" />;
  if (cat === 'google-drive') return <Link2 className="w-4 h-4 text-emerald-500" />;
  if (cat === 'youtube') return <Video className="w-4 h-4 text-destructive" />;
  if (cat === 'external-link') return <Link2 className="w-4 h-4 text-primary" />;
  if (cat === 'text') return <FileText className="w-4 h-4 text-muted-foreground" />;
  return <File className="w-4 h-4 text-muted-foreground" />;
};
