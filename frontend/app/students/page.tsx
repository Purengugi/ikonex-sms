import { Suspense } from 'react';
import StudentsClient from './StudentsClient';
import { PageLoader } from '@/components/States';
import AuthGuard from '@/components/AuthGuard';

export default function StudentsPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<PageLoader />}>
        <StudentsClient />
      </Suspense>
    </AuthGuard>
  );
}
