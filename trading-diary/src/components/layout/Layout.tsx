import { Navbar } from './Navbar';
import { Toaster } from '@/components/ui/sonner';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-4 sm:py-6">
        {children}
      </main>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
