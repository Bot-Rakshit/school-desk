import Link from 'next/link';
import { 
  GraduationCap, FileText, Bell, MessageSquare, 
  Sparkles, Shield, Clock, ArrowRight, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

// Mock data for dynamic elements
const recentUpdates = [
  { id: 1, text: "New CBSE Circular: Exam Schedule 2025", time: "2m ago" },
  { id: 2, text: "Staff Meeting Minutes processed", time: "1h ago" },
  { id: 3, text: "Sports Day planning document analyzed", time: "3h ago" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-primary/20">
      
      {/* Navbar */}
      <header className="fixed top-0 w-full z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 bg-gradient-to-tr from-primary to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
              <GraduationCap className="size-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">School Desk</span>
          </div>
          
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <Link href="#features" className="hover:text-primary transition-colors">Features</Link>
            <Link href="#how-it-works" className="hover:text-primary transition-colors">How it Works</Link>
            <Link href="#testimonials" className="hover:text-primary transition-colors">Testimonials</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:block">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/login">
              <Button size="sm" className="shadow-lg shadow-primary/25">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]"></div>
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]"></div>
        <div className="absolute right-0 bottom-0 -z-10 h-[310px] w-[310px] rounded-full bg-purple-500/20 opacity-20 blur-[100px]"></div>

        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background/50 backdrop-blur-sm px-3 py-1 text-sm text-muted-foreground mb-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Now with AI-powered Circular Analysis
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-100">
            Manage Your School <br/>
            <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">on Autopilot</span>
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200">
            The intelligent operating system for modern principals. Automate circulars, streamline document tracking, and get instant answers with AI.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-300">
            <Link href="/login">
              <Button size="lg" className="h-12 px-8 text-base shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5">
                Start for Free <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
          </div>

          {/* Hero Visual/Mockup */}
          <div className="relative mx-auto max-w-5xl rounded-xl border bg-background/50 backdrop-blur-sm shadow-2xl animate-in fade-in zoom-in duration-1000 delay-500">
            <div className="absolute -top-px left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>
            <div className="p-2 md:p-4">
              <div className="rounded-lg border bg-card/50 overflow-hidden relative aspect-[16/9] md:aspect-[2/1] flex flex-col">
                {/* Mock UI Header */}
                <div className="h-12 border-b flex items-center px-4 gap-4 bg-muted/30">
                  <div className="flex gap-1.5">
                    <div className="size-3 rounded-full bg-red-500/20 border border-red-500/50"></div>
                    <div className="size-3 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                    <div className="size-3 rounded-full bg-green-500/20 border border-green-500/50"></div>
                  </div>
                  <div className="h-6 w-64 bg-muted rounded-full ml-4 opacity-50"></div>
                  <div className="ml-auto flex gap-2">
                     <div className="size-6 bg-muted rounded-full opacity-50"></div>
                     <div className="size-6 bg-muted rounded-full opacity-50"></div>
                  </div>
                </div>
                
                {/* Mock UI Body */}
                <div className="flex-1 p-6 flex gap-6">
                  {/* Sidebar */}
                  <div className="w-48 hidden md:flex flex-col gap-3">
                    <div className="h-8 w-full bg-primary/10 rounded-md"></div>
                    <div className="h-8 w-3/4 bg-muted rounded-md"></div>
                    <div className="h-8 w-5/6 bg-muted rounded-md"></div>
                    <div className="h-8 w-4/5 bg-muted rounded-md"></div>
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-8 w-1/3 bg-muted rounded-md"></div>
                      <div className="h-8 w-24 bg-primary rounded-md"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Card 1 */}
                      <div className="p-4 rounded-lg border bg-background shadow-sm space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-blue-500/10 rounded-md text-blue-500">
                            <FileText className="size-4" />
                          </div>
                          <div className="h-4 w-20 bg-muted rounded"></div>
                        </div>
                        <div className="h-2 w-full bg-muted rounded"></div>
                        <div className="h-2 w-2/3 bg-muted rounded"></div>
                      </div>
                      
                      {/* Card 2 - Active */}
                      <div className="p-4 rounded-lg border border-primary/20 bg-primary/5 shadow-sm space-y-3 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-1">
                           <div className="animate-pulse size-2 bg-green-500 rounded-full"></div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-primary/10 rounded-md text-primary">
                            <Sparkles className="size-4" />
                          </div>
                          <div className="h-4 w-24 bg-muted rounded"></div>
                        </div>
                        <div className="space-y-1.5">
                           <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-primary">Analyzing...</span>
                           </div>
                           <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full">
                              <div className="h-full bg-primary w-[70%] animate-[width_2s_ease-in-out_infinite]"></div>
                           </div>
                        </div>
                      </div>
                      
                      {/* Card 3 */}
                      <div className="p-4 rounded-lg border bg-background shadow-sm space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="p-2 bg-orange-500/10 rounded-md text-orange-500">
                            <Bell className="size-4" />
                          </div>
                          <div className="h-4 w-16 bg-muted rounded"></div>
                        </div>
                        <div className="h-2 w-full bg-muted rounded"></div>
                        <div className="h-2 w-1/2 bg-muted rounded"></div>
                      </div>
                    </div>
                    
                    <div className="mt-6 p-4 rounded-lg border bg-muted/20">
                      <div className="flex items-start gap-3">
                         <div className="mt-1">
                           <div className="size-8 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs font-bold">AI</div>
                         </div>
                         <div className="space-y-2">
                            <div className="h-4 w-32 bg-muted rounded"></div>
                            <div className="h-16 w-full bg-muted/50 rounded p-3 text-xs text-muted-foreground font-mono">
                               Summary: The latest circular mandates a revised schedule for the upcoming practical examinations starting from...
                            </div>
                         </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-10 border-y bg-muted/30">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-6">Trusted by Forward-Thinking Educators</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
             {/* Placeholders for logos */}
             <div className="text-xl font-bold font-serif flex items-center gap-2"><GraduationCap className="size-6"/> St. Mary's High</div>
             <div className="text-xl font-bold font-sans flex items-center gap-2"><Shield className="size-6"/> Delhi Public School</div>
             <div className="text-xl font-bold font-mono flex items-center gap-2"><GlobeIcon className="size-6"/> Global Academy</div>
             <div className="text-xl font-bold font-serif italic flex items-center gap-2"><BookOpenIcon className="size-6"/> The Heritage School</div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-background relative">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl md:text-5xl font-bold mb-6">Intelligence Baked Into Every Pixel</h2>
            <p className="text-xl text-muted-foreground">
              We've reimagined how schools handle administration. From auto-syncing circulars to AI that understands your documents.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 - Large */}
            <Card className="md:col-span-2 p-8 bg-gradient-to-br from-card to-muted/20 border-primary/10 overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                  <FileText className="size-64 -rotate-12 translate-x-12 -translate-y-12" />
               </div>
               <div className="relative z-10">
                 <div className="size-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-6">
                    <FileText className="size-6" />
                 </div>
                 <h3 className="text-2xl font-bold mb-4">CBSE Circular Auto-Sync</h3>
                 <p className="text-muted-foreground mb-8 max-w-lg">
                    Never manually check the CBSE website again. Our system polls for new circulars every hour, downloads them, reads the content, and alerts you if it's relevant to your school.
                 </p>
                 <ul className="space-y-3">
                    {['Automatic PDF parsing', 'Relevance highlighting', 'Instant notifications'].map((item) => (
                      <li key={item} className="flex items-center gap-2 text-sm font-medium">
                        <CheckCircle2 className="size-4 text-green-500" /> {item}
                      </li>
                    ))}
                 </ul>
               </div>
            </Card>

            {/* Feature 2 */}
            <Card className="p-8 border-primary/10 hover:shadow-xl transition-all duration-300 group">
               <div className="size-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="size-6" />
               </div>
               <h3 className="text-xl font-bold mb-3">AI Document Analysis</h3>
               <p className="text-muted-foreground text-sm">
                  Upload any document. Our AI reads it, summarizes it, and extracts key dates and action items automatically.
               </p>
            </Card>

            {/* Feature 3 */}
            <Card className="p-8 border-primary/10 hover:shadow-xl transition-all duration-300 group">
               <div className="size-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Bell className="size-6" />
               </div>
               <h3 className="text-xl font-bold mb-3">Smart Reminders</h3>
               <p className="text-muted-foreground text-sm">
                  Deadlines are automatically detected from circulars and added to your calendar. You'll never miss a submission date.
               </p>
            </Card>

            {/* Feature 4 - Large */}
            <Card className="md:col-span-2 p-8 bg-gradient-to-bl from-card to-muted/20 border-primary/10 overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                  <MessageSquare className="size-64 rotate-12 translate-x-12 -translate-y-12" />
               </div>
               <div className="relative z-10">
                 <div className="size-12 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center mb-6">
                    <MessageSquare className="size-6" />
                 </div>
                 <h3 className="text-2xl font-bold mb-4">Chat with Your Documents</h3>
                 <p className="text-muted-foreground mb-8 max-w-lg">
                    Have a question about a circular from 3 months ago? Just ask. "What was the guideline for Science exhibition?" and get an instant answer with citations.
                 </p>
                 <div className="bg-background/80 backdrop-blur rounded-lg p-4 border max-w-md shadow-sm">
                    <div className="flex gap-3">
                       <div className="size-8 rounded-full bg-primary flex-shrink-0 flex items-center justify-center text-primary-foreground text-xs">AI</div>
                       <div className="text-sm">
                          <p className="font-medium mb-1">Answer:</p>
                          <p className="text-muted-foreground">According to Circular 24/2024, the Science Exhibition is scheduled for...</p>
                       </div>
                    </div>
                 </div>
               </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Live Updates Ticker */}
      <section className="py-12 bg-muted/50 border-y overflow-hidden">
        <div className="container mx-auto px-4 mb-8 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              Live Activity
            </h3>
        </div>
        <div className="flex gap-6 overflow-hidden relative">
          <div className="flex gap-6 animate-marquee whitespace-nowrap">
            {[...recentUpdates, ...recentUpdates, ...recentUpdates].map((update, i) => (
              <div key={i} className="inline-flex items-center gap-3 bg-background border px-4 py-2 rounded-full shadow-sm min-w-[300px]">
                <Clock className="size-4 text-muted-foreground" />
                <span className="font-medium text-sm">{update.text}</span>
                <span className="text-xs text-muted-foreground ml-auto border-l pl-3">{update.time}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative overflow-hidden">
         <div className="absolute inset-0 -z-10 bg-primary/5"></div>
         <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-full bg-primary/5 blur-3xl rounded-full"></div>
         
         <div className="container mx-auto px-4 text-center relative z-10">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to modernize your school?</h2>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Join hundreds of principals who are saving 10+ hours every week with School Desk.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
               <Link href="/login">
                  <Button size="lg" className="h-14 px-8 text-lg shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/40">
                     Get Started Now
                  </Button>
               </Link>
               <Link href="mailto:contact@schooldesk.com">
                  <Button size="lg" variant="outline" className="h-14 px-8 text-lg bg-background">
                     Contact Sales
                  </Button>
               </Link>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
               No credit card required for 14-day trial • Cancel anytime
            </p>
         </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="size-8 bg-primary rounded-lg flex items-center justify-center">
                  <GraduationCap className="size-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-lg">School Desk</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Making school administration intelligent, automated, and stress-free.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="#" className="hover:text-primary">Features</Link></li>
                <li><Link href="#" className="hover:text-primary">Pricing</Link></li>
                <li><Link href="#" className="hover:text-primary">Security</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="#" className="hover:text-primary">About</Link></li>
                <li><Link href="#" className="hover:text-primary">Blog</Link></li>
                <li><Link href="#" className="hover:text-primary">Careers</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="#" className="hover:text-primary">Privacy</Link></li>
                <li><Link href="#" className="hover:text-primary">Terms</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
             <p className="text-sm text-muted-foreground">© 2025 School Desk Inc. All rights reserved.</p>
             <div className="flex gap-4">
                {/* Social icons would go here */}
             </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Icons needed for the mock part that weren't imported initially
function GlobeIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="2" x2="22" y1="12" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  )
}

function BookOpenIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}