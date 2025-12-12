'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  Plus, Send, FileEdit, Check, Clock, MoreHorizontal,
  Trash2, Mail, FileText, Users, Building, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface SentDocument {
  id: string;
  title: string;
  content: string;
  recipient: string;
  recipient_type: string;
  document_type: string;
  status: string;
  sent_date: string | null;
  acknowledged_date: string | null;
  notes: string;
  tags: string[];
  created_at: string;
}

const recipientTypes = [
  { value: 'school', label: 'Schools', icon: Building },
  { value: 'parent', label: 'Parents', icon: Users },
  { value: 'staff', label: 'Staff', icon: Users },
  { value: 'department', label: 'Department', icon: Building },
  { value: 'other', label: 'Other', icon: Mail },
];

const documentTypes = [
  { value: 'letter', label: 'Letter' },
  { value: 'circular', label: 'Circular' },
  { value: 'notice', label: 'Notice' },
  { value: 'memo', label: 'Memo' },
  { value: 'email', label: 'Email' },
];

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: <FileEdit className="size-3" /> },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300', icon: <Send className="size-3" /> },
  acknowledged: { label: 'Acknowledged', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300', icon: <Check className="size-3" /> },
  follow_up: { label: 'Follow Up', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300', icon: <Clock className="size-3" /> },
};

export default function SentDocumentsPage() {
  const [documents, setDocuments] = useState<SentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('all');
  const [form, setForm] = useState({
    title: '',
    content: '',
    recipient: '',
    recipient_type: 'school',
    document_type: 'letter',
    status: 'draft',
    notes: ''
  });

  useEffect(() => {
    fetchDocuments();
  }, [tab]);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab !== 'all') params.set('status', tab);
      
      const res = await fetch(`/api/sent?${params}`);
      const data = await res.json();
      setDocuments(data || []);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.title || !form.recipient) {
      toast.error('Title and recipient are required');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/sent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (!res.ok) throw new Error('Failed to save');

      toast.success('Document saved');
      setDialogOpen(false);
      setForm({
        title: '',
        content: '',
        recipient: '',
        recipient_type: 'school',
        document_type: 'letter',
        status: 'draft',
        notes: ''
      });
      fetchDocuments();
    } catch {
      toast.error('Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await fetch('/api/sent', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      toast.success('Status updated');
      fetchDocuments();
    } catch {
      toast.error('Failed to update');
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      await fetch(`/api/sent?id=${id}`, { method: 'DELETE' });
      toast.success('Deleted');
      fetchDocuments();
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="p-4 lg:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold mb-1">Sent Documents</h1>
          <p className="text-sm text-muted-foreground">
            Track letters, circulars, and notices you've sent
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4 mr-2" />
              New Document
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Sent Document</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Document title..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={form.document_type} onValueChange={(v) => setForm({ ...form, document_type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {documentTypes.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Recipient Type</Label>
                  <Select value={form.recipient_type} onValueChange={(v) => setForm({ ...form, recipient_type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {recipientTypes.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Recipient</Label>
                <Input
                  value={form.recipient}
                  onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                  placeholder="Who is this sent to..."
                />
              </div>

              <div className="space-y-2">
                <Label>Content (Optional)</Label>
                <Textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Document content or summary..."
                  className="min-h-[100px]"
                />
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any additional notes..."
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleSave} disabled={saving} className="flex-1">
                  {saving ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                  Save as Draft
                </Button>
                <Button
                  onClick={() => {
                    setForm({ ...form, status: 'sent' });
                    handleSave();
                  }}
                  disabled={saving}
                  variant="default"
                >
                  <Send className="size-4 mr-2" />
                  Mark as Sent
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="draft">Drafts</TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
          <TabsTrigger value="acknowledged">Acknowledged</TabsTrigger>
          <TabsTrigger value="follow_up">Follow Up</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-12">
          <Send className="size-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No documents found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => {
            const status = statusConfig[doc.status] || statusConfig.draft;
            const RecipientIcon = recipientTypes.find(r => r.value === doc.recipient_type)?.icon || Mail;

            return (
              <Card key={doc.id} className="group">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-muted rounded-lg">
                      <FileText className="size-4 text-muted-foreground" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-sm truncate">{doc.title}</h3>
                        <Badge className={`text-[10px] h-5 ${status.color}`}>
                          {status.icon}
                          <span className="ml-1">{status.label}</span>
                        </Badge>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <RecipientIcon className="size-3" />
                          {doc.recipient}
                        </span>
                        <span className="capitalize">{doc.document_type}</span>
                        {doc.sent_date && (
                          <span>Sent {format(new Date(doc.sent_date), 'MMM d, yyyy')}</span>
                        )}
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => updateStatus(doc.id, 'draft')}>
                          <FileEdit className="size-3 mr-2" /> Mark Draft
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateStatus(doc.id, 'sent')}>
                          <Send className="size-3 mr-2" /> Mark Sent
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateStatus(doc.id, 'acknowledged')}>
                          <Check className="size-3 mr-2" /> Mark Acknowledged
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateStatus(doc.id, 'follow_up')}>
                          <Clock className="size-3 mr-2" /> Need Follow Up
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => deleteDocument(doc.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="size-3 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
