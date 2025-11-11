
'use client';

import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import PerformanceDashboard from '@/components/reports/performance-dashboard';

export default function ReportsPage() {
  const { data: session, status } = useSession() || {};

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) {
    redirect('/auth/login');
  }

  return (
    <div className="container mx-auto p-6">
      <PerformanceDashboard />
    </div>
  );
}
