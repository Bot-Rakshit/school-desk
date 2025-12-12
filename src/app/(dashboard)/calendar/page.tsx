'use client';

import { useEffect, useMemo, useState } from 'react';
import { startOfMonth, endOfMonth, endOfDay, format, isSameDay } from 'date-fns';
import Link from 'next/link';
import { Calendar as CalendarIcon, Clock, ExternalLink } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface ReminderWithDoc {
  id: string;
  document_id: string | null;
  title: string;
  due_date: string;
  is_completed: boolean;
  documents: { title: string } | null;
}

export default function CalendarPage() {
  const [selected, setSelected] = useState<Date>(new Date());
  const [month, setMonth] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState<ReminderWithDoc[]>([]);

  const range = useMemo(() => {
    const start = startOfMonth(month);
    const end = endOfDay(endOfMonth(month));
    return { start, end };
  }, [month]);

  useEffect(() => {
    const fetchRange = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          start: range.start.toISOString(),
          end: range.end.toISOString(),
        });
        const res = await fetch(`/api/reminders?${params}`);
        const data = await res.json();
        if (!res.ok) {
          toast.error(data?.error || 'Failed to load reminders');
          setReminders([]);
          return;
        }
        setReminders(Array.isArray(data) ? data : []);
      } catch {
        toast.error('Failed to load reminders');
        setReminders([]);
      } finally {
        setLoading(false);
      }
    };
    fetchRange();
  }, [range.start, range.end]);

  const dayReminders = useMemo(() => {
    return reminders
      .filter(r => isSameDay(new Date(r.due_date), selected))
      .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
  }, [reminders, selected]);

  return (
    <div className="p-4 lg:p-8 max-w-[1200px] mx-auto space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground mt-1">Deadlines, follow-ups, and reminders.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarIcon className="size-4" />
          {format(selected, 'EEEE, MMM d')}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <CardContent className="p-2">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={(d) => d && setSelected(d)}
              month={month}
              onMonthChange={setMonth}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold">
                {format(selected, 'MMMM d')}
              </div>
              <Badge variant="secondary" className="text-[10px] h-5">
                {dayReminders.length} item{dayReminders.length === 1 ? '' : 's'}
              </Badge>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : dayReminders.length === 0 ? (
              <div className="text-sm text-muted-foreground py-10 text-center">
                No reminders for this day.
              </div>
            ) : (
              <div className="space-y-2">
                {dayReminders.map((r) => (
                  <div key={r.id} className="border rounded-lg p-3 hover:bg-muted/30 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-medium ${r.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                            {r.title}
                          </p>
                          {r.is_completed && (
                            <Badge variant="outline" className="text-[10px] h-5">Done</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {format(new Date(r.due_date), 'h:mm a')}
                          </span>
                          {r.document_id && r.documents?.title && (
                            <Link
                              href={`/document/${r.document_id}`}
                              className="flex items-center gap-1 hover:text-foreground"
                            >
                              <ExternalLink className="size-3" />
                              {r.documents.title}
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


