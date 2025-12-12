'use client';

import { Document } from '@/lib/types';
import { format } from 'date-fns';
import { 
  FileText, Mail, Bell, Calendar, 
  CheckCircle2, Clock, Archive, MoreHorizontal,
  Trash2, Circle, Shield, AlertTriangle, ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface DocumentCardProps {
  document: Document;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
}

const categoryIcons: Record<string, React.ReactNode> = {
  circular: <FileText className="size-4" />,
  letter: <Mail className="size-4" />,
  email: <Mail className="size-4" />,
  notice: <Bell className="size-4" />,
  meeting: <Calendar className="size-4" />,
  report: <FileText className="size-4" />,
  schedule: <Calendar className="size-4" />,
  form: <FileText className="size-4" />,
  other: <FileText className="size-4" />
};

const statusConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  pending: { icon: <Circle className="size-3" />, label: 'Pending', color: 'text-amber-600 bg-amber-50 border-amber-200' },
  in_progress: { icon: <Clock className="size-3" />, label: 'In Progress', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  completed: { icon: <CheckCircle2 className="size-3" />, label: 'Done', color: 'text-green-600 bg-green-50 border-green-200' },
  archived: { icon: <Archive className="size-3" />, label: 'Archived', color: 'text-muted-foreground bg-muted border-transparent' }
};

export default function DocumentCard({ document, onDelete, onStatusChange }: DocumentCardProps) {
  const status = statusConfig[document.status];

  return (
    <div className="group relative bg-card hover:bg-muted/30 border border-transparent hover:border-border rounded-xl transition-all duration-200 mb-2 shadow-sm hover:shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4">
        
        {/* Icon / Date Mobile */}
        <div className="flex items-center justify-between sm:hidden">
           <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                {categoryIcons[document.category]}
              </div>
              <span className="text-xs font-medium capitalize text-muted-foreground">{document.category}</span>
           </div>
           <span className="text-xs text-muted-foreground">{format(new Date(document.created_at), 'MMM d')}</span>
        </div>

        {/* Desktop Icon */}
        <div className="hidden sm:flex p-3 bg-primary/10 rounded-xl text-primary flex-shrink-0">
           {categoryIcons[document.category]}
        </div>

        {/* Content */}
        <Link href={`/document/${document.id}`} className="flex-1 min-w-0 group-hover:cursor-pointer">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-sm sm:text-base truncate pr-8 text-foreground group-hover:text-primary transition-colors">
              {document.title}
            </h3>
            {document.priority === 'urgent' && (
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            )}
          </div>
          
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-1 mb-2 sm:mb-0">
            {document.summary || "No summary available for this document."}
          </p>

          <div className="flex items-center gap-2 mt-2 sm:hidden">
             <Badge variant="outline" className={cn("text-[10px] h-5 font-normal", status.color)}>
                {status.icon} <span className="ml-1">{status.label}</span>
             </Badge>
          </div>
        </Link>

        {/* Metadata & Actions (Desktop) */}
        <div className="hidden sm:flex items-center gap-4 flex-shrink-0">
           {/* Tags */}
           <div className="flex items-center gap-1.5">
             {document.is_official === false && (
                <div className="p-1.5 rounded-md bg-amber-50 text-amber-600 border border-amber-200" title="Unofficial">
                   <AlertTriangle className="size-3.5" />
                </div>
             )}
             {document.source_org && document.source_org !== 'Unknown' && (
                <div className="p-1.5 rounded-md bg-blue-50 text-blue-600 border border-blue-200" title={document.source_org}>
                   <Shield className="size-3.5" />
                </div>
             )}
           </div>

           <div className="h-8 w-px bg-border/50 mx-1"></div>

           <Badge variant="outline" className={cn("text-xs font-medium py-1 px-2.5", status.color)}>
              {status.label}
           </Badge>

           <div className="text-right min-w-[3rem]">
              <span className="text-xs font-medium text-muted-foreground">
                {format(new Date(document.created_at), 'MMM d')}
              </span>
           </div>

           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onStatusChange(document.id, 'pending')}>Mark Pending</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onStatusChange(document.id, 'in_progress')}>Mark In Progress</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onStatusChange(document.id, 'completed')}>Mark Done</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onDelete(document.id)} className="text-destructive">
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
