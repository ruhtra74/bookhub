import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getAdminSession, isAdminSessionCurrent } from '@/lib/adminAuth';
import { grantStatus, listGrants } from '@/lib/accessSheet';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { AdminDashboard, type GrantView } from '@/components/admin/AdminDashboard';

export const metadata: Metadata = {
  title: 'Administration',
  robots: { index: false, follow: false },
};

function AdminShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <div
        className={`mx-auto px-6 py-12 md:px-8 md:py-16 ${
          wide ? 'max-w-5xl' : 'max-w-3xl'
        }`}
      >
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-5">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label font-semibold uppercase text-vermilion-deep">
              Espace auteur
            </span>
            <h1 className="font-display text-title-xl font-semibold text-ink">Administration</h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-b border-ink pb-1 font-label text-label font-semibold uppercase text-ink no-underline transition-colors duration-150 hover:border-vermilion-deep hover:text-vermilion-deep"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Retour au site
          </Link>
        </header>
        {children}
      </div>
    </main>
  );
}

export default async function AdminPage() {
  let authenticated = false;

  try {
    const session = await getAdminSession();
    if (session) authenticated = await isAdminSessionCurrent(session);
  } catch {
    authenticated = false;
  }

  if (!authenticated) {
    return (
      <AdminShell>
        <AdminLogin />
      </AdminShell>
    );
  }

  let grants: GrantView[] = [];
  let loadError = false;

  try {
    grants = (await listGrants()).map(grant => ({
      ...grant,
      status: grantStatus(grant),
    }));
  } catch (error) {
    console.error('Chargement des autorisations impossible :', error);
    loadError = true;
  }

  return (
    <AdminShell wide>
      <AdminDashboard grants={grants} loadError={loadError} />
    </AdminShell>
  );
}
