'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Filter, SlidersHorizontal, Plus, Inbox, FileQuestion } from 'lucide-react';
import DashboardStats from '@/components/DashboardStats';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Document } from '@/lib/types';
import DocumentCard from '@/components/DocumentCard';
import DocumentUpload from '@/components/DocumentUpload';
import { toast } from 'sonner';
import { format } from 'date-fns';

const categories = [
  { value: 'all', label: 'All Categories' },
  { value: 'circular', label: 'Circulars' },
  { value: 'letter', label: 'Letters' },
  { value: 'email', label: 'Emails' },
  { value: 'notice', label: 'Notices' },
  { value: 'meeting', label: 'Meetings' },
  { value: 'report', label: 'Reports' },
  { value: 'schedule', label: 'Schedules' },
  { value: 'form', label: 'Forms' },
];

const statuses = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

function EmptyState({ onAction }: { onAction: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-muted/10 rounded-2xl border-2 border-dashed border-muted-foreground/10 animate-in fade-in zoom-in-95 duration-500">
      <div className="bg-primary/5 p-6 rounded-full mb-6 relative">
        <Inbox className="size-12 text-primary/40" />
        <div className="absolute -right-1 -bottom-1 bg-background rounded-full p-1 shadow-sm">
           <FileQuestion className="size-6 text-muted-foreground" />
        </div>
      </div>
      <h3 className="text-xl font-bold tracking-tight mb-2">No documents found</h3>
      <p className="text-muted-foreground max-w-sm mb-8 text-sm leading-relaxed">
        It looks like you haven't uploaded any documents yet, or your search filters didn't match anything.
      </p>
      <Button onClick={onAction} className="shadow-lg shadow-primary/20">
        <Plus className="size-4 mr-2" />
        Upload Document
      </Button>
    </div>
  );
}

function DashboardContent() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category !== 'all') params.set('category', category);
      if (status !== 'all') params.set('status', status);

      const res = await fetch(`/api/documents?${params}`);
      const json = await res.json().catch(() => null);

      if (!res.ok) {
        const message =
          (json && typeof json === 'object' && 'error' in json && typeof (json as any).error === 'string'
            ? (json as any).error
            : 'Failed to load documents');
        toast.error(message);
        setDocuments([]);
        return;
      }

      const docs = Array.isArray(json)
        ? json
        : json && typeof json === 'object' && Array.isArray((json as any).documents)
          ? (json as any).documents
          : [];

      setDocuments(docs as Document[]);
    } catch (e) {
      toast.error('Failed to load documents');
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setUploadOpen(true);
      router.replace('/dashboard');
    }
  }, [searchParams, router]);

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      toast.success('Document deleted');
      fetchDocuments();
    } catch {
      toast.error('Failed to delete document');
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      toast.success('Status updated');
      fetchDocuments();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1600px] mx-auto space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {format(new Date(), 'EEEE, MMMM do, yyyy')}
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)} size="lg" className="shadow-lg shadow-primary/20">
          <Plus className="size-4 mr-2" />
          New Document
        </Button>
      </div>

      {/* Stats */}
      <DashboardStats />

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Documents</h2>
            <p className="text-sm text-muted-foreground">Manage and track your school correspondence.</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-card border rounded-xl p-1.5 shadow-sm flex flex-col md:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, summary, or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 border-0 bg-transparent shadow-none focus-visible:ring-0 h-10"
            />
          </div>
          
          <div className="h-px md:h-10 w-full md:w-px bg-border mx-0 md:mx-2" />
          
          <div className="flex gap-2 p-1">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full md:w-[160px] h-9 border-0 bg-muted/50 hover:bg-muted focus:ring-0">
                <Filter className="size-3.5 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 bg-muted/50 hover:bg-muted">
                  <SlidersHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={status} onValueChange={setStatus}>
                  {statuses.map((s) => (
                    <DropdownMenuRadioItem key={s.value} value={s.value}>
                      {s.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* List */}
        <div className="min-h-[400px]">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <EmptyState onAction={() => setUploadOpen(true)} />
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <DocumentUpload
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={fetchDocuments}
      />
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto">
        <div className="flex justify-between items-center mb-8">
           <Skeleton className="h-10 w-48" />
           <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2 mb-8">
           {[...Array(8)].map((_,i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
        </div>
        <Skeleton className="h-12 w-full rounded-xl mb-4" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
