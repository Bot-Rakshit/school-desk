'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, Bell, GraduationCap, Menu,
  Plus, ScrollText, MessageSquare, Send, Moon, Sun, LogOut, User as UserIcon,
  ChevronRight, Sparkles, CalendarDays
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useTheme } from 'next-themes';

interface AuthUser {
  id: string;
  username: string;
  name: string;
}

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/chat', icon: MessageSquare, label: 'AI Assistant' },
  { href: '/sent', icon: Send, label: 'Sent Items' },
  { href: '/cbse', icon: ScrollText, label: 'CBSE Circulars' },
  { href: '/reminders', icon: Bell, label: 'Reminders' },
  { href: '/calendar', icon: CalendarDays, label: 'Calendar' },
];

interface TokenData {
  tokensUsed: number;
  limit: number;
  remaining: number;
  percentage: number;
}

function TokenUsage() {
  const [data, setData] = useState<TokenData | null>(null);

  useEffect(() => {
    const fetchTokens = async () => {
      try {
        const res = await fetch('/api/tokens');
        const json = await res.json();
        setData(json);
      } catch (e) {
        console.error('Failed to fetch tokens:', e);
      }
    };
    fetchTokens();
    const interval = setInterval(fetchTokens, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!data) return null;

  return (
    <div className="px-4 py-3 bg-muted/30 rounded-lg mx-3 mb-2 border">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Sparkles className="size-3" />
          <span>AI Usage</span>
        </div>
        <span className="text-[10px] font-medium text-muted-foreground">{data.percentage}%</span>
      </div>
      <Progress value={data.percentage} className="h-1.5 bg-primary/10" />
      <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5 font-mono">
        <span>{(data.tokensUsed / 1000).toFixed(1)}k</span>
        <span>{(data.limit / 1000000).toFixed(1)}M limit</span>
      </div>
    </div>
  );
}

function UserSection() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const router = useRouter();
  const { theme, setTheme, systemTheme } = useTheme();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (e) {
        console.error('Failed to fetch user:', e);
      }
    };
    fetchUser();
  }, []);

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const toggleTheme = () => {
    const resolved = theme === 'system' ? systemTheme : theme;
    setTheme(resolved === 'dark' ? 'light' : 'dark');
  };

  if (!user) return null;

  return (
    <div className="p-3 mt-auto">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="w-full h-auto p-2 justify-start hover:bg-muted/50 rounded-xl group transition-all">
             <div className="flex items-center gap-3 w-full">
                <Avatar className="size-8 border bg-background">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {user.name[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <span className="text-sm font-medium truncate w-full text-left">{user.name}</span>
                  <span className="text-[10px] text-muted-foreground truncate w-full text-left">Principal</span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground opacity-50 group-hover:opacity-100 transition-opacity" />
             </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 mb-2" side="right">
          <DropdownMenuItem onClick={toggleTheme}>
            {(theme === 'dark' || (theme === 'system' && systemTheme === 'dark')) ? (
              <Sun className="size-4 mr-2" />
            ) : (
              <Moon className="size-4 mr-2" />
            )}
            {(theme === 'dark' || (theme === 'system' && systemTheme === 'dark')) ? 'Light Mode' : 'Dark Mode'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
            <LogOut className="size-4 mr-2" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="p-6 pb-2">
        <Link href="/" className="flex items-center gap-2.5 group" onClick={onNavigate}>
          <div className="size-9 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
            <GraduationCap className="size-5 text-primary group-hover:text-current transition-colors" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight block text-foreground">School Desk</span>
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider block">Workspace</span>
          </div>
        </Link>
      </div>

      <div className="px-4 py-4">
        <Link href="/dashboard?new=true" onClick={onNavigate}>
          <Button className="w-full justify-start gap-2 shadow-sm hover:shadow-md transition-all">
            <Plus className="size-4" />
            <span className="font-medium">New Document</span>
          </Button>
        </Link>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        <p className="px-3 text-xs font-semibold text-muted-foreground mb-2 mt-2 uppercase tracking-wider">Menu</p>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} onClick={onNavigate}>
              <div className={cn(
                "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
                isActive 
                  ? "bg-primary/5 text-primary" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}>
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary" />
                )}
                <item.icon className={cn(
                  "size-4 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <TokenUsage />
        <UserSection />
      </div>
    </div>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="fixed top-3 left-3 z-50 lg:hidden h-10 w-10 bg-background/80 backdrop-blur border shadow-sm">
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0 border-r-0">
          <NavContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop */}
      <aside className="hidden lg:flex w-64 border-r bg-card flex-col sticky top-0 h-screen overflow-y-auto no-scrollbar">
        <NavContent />
      </aside>
    </>
  );
}
