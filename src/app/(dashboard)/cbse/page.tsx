'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { 
  RefreshCw, ExternalLink, Download, Check, 
  FileText, Loader2, AlertCircle, Globe 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface CBSECircular {
  id: string;
  circular_no: string;
  month: string;
  subject: string;
  document_url: string;
  year: number;
  is_imported: boolean;
  created_at: string;
}

export default function CBSECircularsPage() {
  const [circulars, setCirculars] = useState<CBSECircular[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    fetchCirculars();
  }, []);

  const fetchCirculars = async (showRefreshToast = false, pageNum = 1, append = false) => {
    try {
      const res = await fetch(`/api/cbse?page=${pageNum}&limit=${ITEMS_PER_PAGE}`);
      const data = await res.json();
      
      if (data.error) throw new Error(data.error);
      
      const newCirculars = data.circulars || [];
      
      if (append) {
        setCirculars(prev => [...prev, ...newCirculars]);
      } else {
        setCirculars(newCirculars);
      }
      
      setHasMore(newCirculars.length === ITEMS_PER_PAGE);
      
      if (showRefreshToast) {
        if (data.newCount > 0) {
          toast.success(`Found ${data.newCount} new circular(s)`);
        } else {
          toast.info('No new circulars found');
        }
      }
    } catch (e) {
      toast.error('Failed to fetch circulars');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await fetchCirculars(true, 1, false);
  };

  const loadMore = async () => {
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchCirculars(false, nextPage, true);
  };

  const handleImport = async (circularNo: string) => {
    setImporting(circularNo);
    try {
      const res = await fetch('/api/cbse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ circular_no: circularNo })
      });
      
      const data = await res.json();
      
      if (res.status === 409) {
        toast.info('Already imported to your documents');
      } else if (!res.ok) {
        throw new Error(data.error);
      } else {
        const actionCount = data.actionItems?.length || 0;
        toast.success('Circular imported successfully', {
          description: data.pdfExtracted 
            ? `PDF parsed. Found ${actionCount} action item(s).`
            : 'PDF could not be parsed.'
        });
        setCirculars(circulars.map(c => 
          c.circular_no === circularNo ? { ...c, is_imported: true } : c
        ));
      }
    } catch (e) {
      toast.error('Failed to import circular');
    } finally {
      setImporting(null);
    }
  };

  const importAll = async () => {
    const unimported = circulars.filter(c => !c.is_imported);
    if (unimported.length === 0) return;
    
    toast.info(`Starting import of ${unimported.length} circulars...`);
    
    for (const circular of unimported) {
      await handleImport(circular.circular_no);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1600px] mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CBSE Circulars</h1>
          <div className="flex items-center gap-2 mt-2 text-muted-foreground">
             <Globe className="size-4" />
             <p className="text-sm">Synced from CBSE Academic Official Website</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="shadow-sm"
            onClick={importAll}
            disabled={loading || circulars.every(c => c.is_imported)}
          >
            <Download className="size-4 mr-2" />
            Import All
          </Button>
          <Button
            variant="default"
            className="shadow-md shadow-primary/20"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`size-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Sync Now
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-card border rounded-xl shadow-sm min-h-[400px]">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : circulars.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="bg-muted/30 p-4 rounded-full mb-4">
              <AlertCircle className="size-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-lg mb-1">No circulars found</h3>
            <p className="text-muted-foreground mb-4">Try syncing to fetch the latest data.</p>
            <Button onClick={handleRefresh} variant="outline">
              Refresh
            </Button>
          </div>
        ) : (
          <div className="divide-y">
            {circulars.map((circular) => (
              <div key={circular.id} className="group p-4 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="hidden sm:flex p-3 bg-primary/5 rounded-lg text-primary flex-shrink-0 mt-1">
                  <FileText className="size-5" />
                </div>
                
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="font-mono text-xs bg-muted/50">
                      #{circular.circular_no}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                      {circular.month} {circular.year}
                    </span>
                    {circular.is_imported && (
                      <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-200">
                        <Check className="size-3 mr-1" />
                        Imported
                      </Badge>
                    )}
                  </div>
                  
                  <h3 className="font-medium text-base text-foreground group-hover:text-primary transition-colors leading-relaxed">
                    {circular.subject}
                  </h3>

                  <div className="flex items-center gap-2 pt-1">
                    {circular.document_url && (
                      <a 
                        href={circular.document_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-muted-foreground hover:text-primary flex items-center gap-1 hover:underline"
                      >
                        <ExternalLink className="size-3" />
                        View PDF Source
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0">
                  <Button
                    variant={circular.is_imported ? "ghost" : "default"}
                    size="sm"
                    className={cn(
                      "w-full sm:w-auto h-9 text-xs font-medium transition-all",
                      circular.is_imported ? "text-muted-foreground hover:text-foreground" : "shadow-sm"
                    )}
                    onClick={() => handleImport(circular.circular_no)}
                    disabled={importing === circular.circular_no}
                  >
                    {importing === circular.circular_no ? (
                      <>
                        <Loader2 className="size-3 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : circular.is_imported ? (
                      'Re-import'
                    ) : (
                      <>
                        <Download className="size-3 mr-2" />
                        Import to Dashboard
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
            
            {/* Load More Button */}
            {hasMore && (
              <div className="p-4 text-center border-t">
                <Button 
                  variant="outline" 
                  onClick={loadMore} 
                  disabled={loadingMore}
                  className="w-full sm:w-auto"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Load More Circulars'
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
