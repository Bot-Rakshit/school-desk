'use client';

import { useEffect, useState } from 'react';
import { format, isPast, isToday, isTomorrow } from 'date-fns';
import { Bell, Calendar, CheckCircle2, Clock, ExternalLink, MoreHorizontal, Pencil, Trash2, Plus } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ReminderWithDoc {
  id: string;
  document_id: string;
  title: string;
  due_date: string;
  is_completed: boolean;
  created_at: string;
  documents: { title: string } | null;
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<ReminderWithDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [editDialog, setEditDialog] = useState<{ open: boolean; reminder: ReminderWithDoc | null }>({ open: false, reminder: null });
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [addDialog, setAddDialog] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      const res = await fetch('/api/reminders');
      const data = await res.json();
      setReminders(data);
    } catch {
      toast.error('Failed to load reminders');
    } finally {
      setLoading(false);
    }
  };

  const toggleReminder = async (id: string, isCompleted: boolean) => {
    try {
      await fetch('/api/reminders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, is_completed: isCompleted })
      });
      setReminders(reminders.map(r => 
        r.id === id ? { ...r, is_completed: isCompleted } : r
      ));
      toast.success(isCompleted ? 'Marked complete' : 'Marked incomplete');
    } catch {
      toast.error('Failed to update');
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await fetch(`/api/reminders?id=${id}`, { method: 'DELETE' });
      setReminders(reminders.filter(r => r.id !== id));
      toast.success('Reminder deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const openEditDialog = (reminder: ReminderWithDoc) => {
    setEditTitle(reminder.title);
    setEditDate(format(new Date(reminder.due_date), "yyyy-MM-dd'T'HH:mm"));
    setEditDialog({ open: true, reminder });
  };

  const saveEdit = async () => {
    if (!editDialog.reminder) return;
    setSaving(true);
    try {
      await fetch('/api/reminders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: editDialog.reminder.id, 
          title: editTitle,
          due_date: new Date(editDate).toISOString()
        })
      });
      setReminders(reminders.map(r => 
        r.id === editDialog.reminder!.id 
          ? { ...r, title: editTitle, due_date: new Date(editDate).toISOString() } 
          : r
      ));
      setEditDialog({ open: false, reminder: null });
      toast.success('Reminder updated');
    } catch {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const addReminder = async () => {
    if (!newTitle || !newDate) return;
    setSaving(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: newTitle,
          due_date: new Date(newDate).toISOString()
        })
      });
      const data = await res.json();
      setReminders([data, ...reminders]);
      setAddDialog(false);
      setNewTitle('');
      setNewDate('');
      toast.success('Reminder added');
    } catch {
      toast.error('Failed to add reminder');
    } finally {
      setSaving(false);
    }
  };

  const getDueLabel = (date: string) => {
    const d = new Date(date);
    if (isPast(d) && !isToday(d)) return { label: 'Overdue', variant: 'destructive' as const };
    if (isToday(d)) return { label: 'Today', variant: 'default' as const };
    if (isTomorrow(d)) return { label: 'Tomorrow', variant: 'secondary' as const };
    return { label: format(d, 'MMM d'), variant: 'outline' as const };
  };

  const upcomingReminders = reminders.filter(r => !r.is_completed);
  const completedReminders = reminders.filter(r => r.is_completed);

  const ReminderList = ({ items }: { items: ReminderWithDoc[] }) => (
    <div className="space-y-2">
      {items.length === 0 ? (
        <div className="text-center py-12">
          <Bell className="size-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No reminders</p>
        </div>
      ) : (
        items.map((reminder) => {
          const due = getDueLabel(reminder.due_date);
          return (
            <Card key={reminder.id} className="group">
              <CardContent className="p-3">
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={reminder.is_completed}
                    onCheckedChange={(checked) => toggleReminder(reminder.id, checked as boolean)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className={`text-sm font-medium ${reminder.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                        {reminder.title}
                      </p>
                      {!reminder.is_completed && (
                        <Badge variant={due.variant} className="text-[10px] h-5">
                          {due.label}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" />
                        {format(new Date(reminder.due_date), 'MMM d, h:mm a')}
                      </span>
                      {reminder.documents && (
                        <Link 
                          href={`/document/${reminder.document_id}`}
                          className="flex items-center gap-1 hover:text-foreground"
                        >
                          <ExternalLink className="size-3" />
                          {reminder.documents.title}
                        </Link>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-7 opacity-0 group-hover:opacity-100">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(reminder)}>
                        <Pencil className="size-3.5 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => deleteReminder(reminder.id)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="size-3.5 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold mb-1">Reminders</h1>
          <p className="text-sm text-muted-foreground">
            Keep track of important dates and deadlines
          </p>
        </div>
        <Button onClick={() => setAddDialog(true)} size="sm">
          <Plus className="size-4 mr-1" />
          Add
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="upcoming" className="gap-2">
              <Calendar className="size-3.5" />
              Upcoming
              {upcomingReminders.length > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1.5">
                  {upcomingReminders.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="completed" className="gap-2">
              <CheckCircle2 className="size-3.5" />
              Completed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            <ReminderList items={upcomingReminders} />
          </TabsContent>

          <TabsContent value="completed">
            <ReminderList items={completedReminders} />
          </TabsContent>
        </Tabs>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ open, reminder: open ? editDialog.reminder : null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Reminder</DialogTitle>
            <DialogDescription>Update the reminder details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input 
                id="edit-title" 
                value={editTitle} 
                onChange={(e) => setEditTitle(e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-date">Due Date</Label>
              <Input 
                id="edit-date" 
                type="datetime-local" 
                value={editDate} 
                onChange={(e) => setEditDate(e.target.value)} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog({ open: false, reminder: null })}>
              Cancel
            </Button>
            <Button onClick={saveEdit} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={addDialog} onOpenChange={setAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Reminder</DialogTitle>
            <DialogDescription>Create a new reminder</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-title">Title</Label>
              <Input 
                id="new-title" 
                placeholder="e.g., Submit report"
                value={newTitle} 
                onChange={(e) => setNewTitle(e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-date">Due Date</Label>
              <Input 
                id="new-date" 
                type="datetime-local" 
                value={newDate} 
                onChange={(e) => setNewDate(e.target.value)} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addReminder} disabled={saving || !newTitle || !newDate}>
              {saving ? 'Adding...' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
