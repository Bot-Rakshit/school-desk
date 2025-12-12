'use client';

import { useEffect, useState } from 'react';
import { 
  FileText, Clock, CheckCircle2, AlertTriangle, 
  Send, Bell, TrendingUp, Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface Stats {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
  urgent: number;
  overdue_reminders: number;
  sent_documents: number;
  due_this_week: number;
}

export default function DashboardStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total', value: stats?.total || 0, icon: FileText, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50' },
    { label: 'Pending', value: stats?.pending || 0, icon: Clock, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50' },
    { label: 'In Progress', value: stats?.in_progress || 0, icon: TrendingUp, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50' },
    { label: 'Completed', value: stats?.completed || 0, icon: CheckCircle2, color: 'text-green-600 bg-green-50 dark:bg-green-950/50' },
    { label: 'Urgent', value: stats?.urgent || 0, icon: AlertTriangle, color: 'text-red-600 bg-red-50 dark:bg-red-950/50', highlight: (stats?.urgent || 0) > 0 },
    { label: 'Sent', value: stats?.sent_documents || 0, icon: Send, color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50' },
    { label: 'Due Soon', value: stats?.due_this_week || 0, icon: Calendar, color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/50' },
    { label: 'Overdue', value: stats?.overdue_reminders || 0, icon: Bell, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50', highlight: (stats?.overdue_reminders || 0) > 0 },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
      {statCards.map((stat) => (
        <div 
          key={stat.label} 
          className={cn(
            "flex flex-col items-center justify-center p-3 rounded-lg border bg-card transition-colors hover:bg-muted/50",
            stat.highlight && "border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20"
          )}
        >
          <div className={cn("p-1.5 rounded-md mb-1", stat.color.split(' ').slice(1).join(' '))}>
            <stat.icon className={cn("size-3.5", stat.color.split(' ')[0])} />
          </div>
          <span className="text-lg font-semibold">{stat.value}</span>
          <span className="text-[10px] text-muted-foreground font-medium">{stat.label}</span>
        </div>
      ))}
    </div>
  );
}
