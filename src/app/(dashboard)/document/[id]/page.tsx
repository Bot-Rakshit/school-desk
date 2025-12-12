'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import {
  ArrowLeft, Calendar, Tag, CheckSquare, FileText,
  Plus, Trash2, Bell, Loader2, ExternalLink, Save
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Document, Note, Reminder } from '@/lib/types';

const priorityOptions = [
  { value: 'urgent', label: 'Urgent', color: 'bg-red-500' },
  { value: 'high', label: 'High', color: 'bg-orange-500' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-500' },
  { value: 'low', label: 'Low', color: 'bg-green-500' },
];

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [document, setDocument] = useState<Document | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNote, setNewNote] = useState('');
  const [newReminder, setNewReminder] = useState({ title: '', due_date: '' });
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [id]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [docRes, notesRes, remindersRes] = await Promise.all([
        fetch(`/api/documents/${id}`),
        fetch(`/api/notes?document_id=${id}`),
        fetch(`/api/reminders?document_id=${id}`)
      ]);

      const [doc, notesData, remindersData] = await Promise.all([
        docRes.json(),
        notesRes.json(),
        remindersRes.json()
      ]);

      setDocument(doc);
      setNotes(notesData);
      setReminders(remindersData);
    } catch (e) {
      toast.error('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const updateDocument = async (updates: Partial<Document>) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const updated = await res.json();
      setDocument(updated);
      toast.success('Document updated');
    } catch {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const addNote = async () => {
    if (!newNote.trim()) return;
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: id, content: newNote })
      });
      const note = await res.json();
      setNotes([note, ...notes]);
      setNewNote('');
      toast.success('Note added');
    } catch {
      toast.error('Failed to add note');
    }
  };

  const deleteNote = async (noteId: string) => {
    try {
      await fetch(`/api/notes?id=${noteId}`, { method: 'DELETE' });
      setNotes(notes.filter(n => n.id !== noteId));
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete note');
    }
  };

  const addReminder = async () => {
    if (!newReminder.title || !newReminder.due_date) return;
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_id: id, ...newReminder })
      });
      const reminder = await res.json();
      setReminders([...reminders, reminder]);
      setNewReminder({ title: '', due_date: '' });
      setReminderDialogOpen(false);
      toast.success('Reminder added');
    } catch {
      toast.error('Failed to add reminder');
    }
  };

  const toggleReminder = async (reminderId: string, isCompleted: boolean) => {
    try {
      await fetch('/api/reminders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reminderId, is_completed: isCompleted })
      });
      setReminders(reminders.map(r => 
        r.id === reminderId ? { ...r, is_completed: isCompleted } : r
      ));
    } catch {
      toast.error('Failed to update reminder');
    }
  };

  const deleteReminder = async (reminderId: string) => {
    try {
      await fetch(`/api/reminders?id=${reminderId}`, { method: 'DELETE' });
      setReminders(reminders.filter(r => r.id !== reminderId));
      toast.success('Reminder deleted');
    } catch {
      toast.error('Failed to delete reminder');
    }
  };

  if (loading) {
    return (
      <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!document) {
    return (
      <div className="p-4 lg:p-6 text-center">
        <p className="text-muted-foreground">Document not found</p>
        <Link href="/">
          <Button variant="link">Go back</Button>
        </Link>
      </div>
    );
  }

  const priority = priorityOptions.find(p => p.value === document.priority);

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/">
          <Button variant="ghost" size="icon" className="size-8">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={`size-2 rounded-full ${priority?.color}`} />
            <h1 className="text-lg font-semibold truncate">{document.title}</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Added {format(new Date(document.created_at), 'MMMM d, yyyy')}
          </p>
        </div>
        {saving && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">AI Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{document.summary}</p>
            </CardContent>
          </Card>

          {/* Action Items */}
          {document.action_items && document.action_items.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckSquare className="size-4" />
                  Action Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {document.action_items.map((item, i) => (
                    <li key={i} className="flex items-start justify-between gap-2 text-sm group">
                      <div className="flex items-start gap-2">
                        <span className="text-muted-foreground mt-1">•</span>
                        <span>{item}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => {
                          setNewReminder({ ...newReminder, title: item });
                          setReminderDialogOpen(true);
                        }}
                      >
                        <Plus className="size-3 mr-1" /> Reminder
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Original Content */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <FileText className="size-4" />
                  Original Content
                </CardTitle>
                {document.file_url && (
                  <a href={document.file_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm" className="h-7 text-xs">
                      <ExternalLink className="size-3 mr-1" />
                      View File
                    </Button>
                  </a>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 rounded-lg p-4 max-h-64 overflow-auto">
                <pre className="text-xs whitespace-pre-wrap font-mono">
                  {document.original_content}
                </pre>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Notes</CardTitle>
              <CardDescription className="text-xs">Add your own notes and observations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Textarea
                  placeholder="Add a note..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="min-h-[80px] text-sm"
                />
              </div>
              <Button onClick={addNote} disabled={!newNote.trim()} size="sm">
                <Plus className="size-3 mr-1" />
                Add Note
              </Button>

              {notes.length > 0 && (
                <div className="space-y-3 pt-4 border-t">
                  {notes.map((note) => (
                    <div key={note.id} className="group flex gap-3 p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <p className="text-sm">{note.content}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {format(new Date(note.created_at), 'MMM d, h:mm a')}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 opacity-0 group-hover:opacity-100"
                        onClick={() => deleteNote(note.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Properties */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Properties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs">Status</Label>
                <Select
                  value={document.status}
                  onValueChange={(value) => updateDocument({ status: value as Document['status'] })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((s) => (
                      <SelectItem key={s.value} value={s.value} className="text-xs">
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Priority</Label>
                <Select
                  value={document.priority}
                  onValueChange={(value) => updateDocument({ priority: value as Document['priority'] })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {priorityOptions.map((p) => (
                      <SelectItem key={p.value} value={p.value} className="text-xs">
                        <div className="flex items-center gap-2">
                          <div className={`size-2 rounded-full ${p.color}`} />
                          {p.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-xs flex items-center gap-1">
                  <Tag className="size-3" /> Tags
                </Label>
                <div className="flex flex-wrap gap-1">
                  {document.tags?.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="text-[10px]">
                      {tag}
                    </Badge>
                  ))}
                  {(!document.tags || document.tags.length === 0) && (
                    <span className="text-xs text-muted-foreground">No tags</span>
                  )}
                </div>
              </div>

              {document.key_dates && document.key_dates.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <Label className="text-xs flex items-center gap-1">
                      <Calendar className="size-3" /> Key Dates
                    </Label>
                    <div className="space-y-1">
                      {document.key_dates.map((date, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">
                          {date}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Reminders */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Bell className="size-4" />
                  Reminders
                </CardTitle>
                <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-6">
                      <Plus className="size-3" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Reminder</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Title</Label>
                        <Input
                          value={newReminder.title}
                          onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                          placeholder="Reminder title..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Due Date</Label>
                        <Input
                          type="datetime-local"
                          value={newReminder.due_date}
                          onChange={(e) => setNewReminder({ ...newReminder, due_date: e.target.value })}
                        />
                      </div>
                      <Button onClick={addReminder} className="w-full">
                        Add Reminder
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {reminders.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No reminders set
                </p>
              ) : (
                <div className="space-y-2">
                  {reminders.map((reminder) => (
                    <div
                      key={reminder.id}
                      className="group flex items-start gap-2 p-2 rounded-lg hover:bg-muted/50"
                    >
                      <Checkbox
                        checked={reminder.is_completed}
                        onCheckedChange={(checked) => toggleReminder(reminder.id, checked as boolean)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs ${reminder.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                          {reminder.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(reminder.due_date), 'MMM d, h:mm a')}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-5 opacity-0 group-hover:opacity-100"
                        onClick={() => deleteReminder(reminder.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
