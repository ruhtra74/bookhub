import { AdminDashboard, type GrantView } from '@/components/admin/AdminDashboard';

const now = Date.now();
const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

const grants: GrantView[] = [
  {
    id: 'active',
    pseudo: 'amina',
    email: 'amina@example.com',
    createdAt: iso(-60_000),
    firstDownloadAt: null,
    expiresAt: null,
    revoked: false,
    status: 'active',
  },
  {
    id: 'progress',
    pseudo: 'boris',
    email: '',
    createdAt: iso(-120_000),
    firstDownloadAt: iso(-60_000),
    expiresAt: iso(4 * 60_000),
    revoked: false,
    status: 'in-progress',
  },
  {
    id: 'expired',
    pseudo: 'chloe',
    email: 'chloe@example.com',
    createdAt: iso(-3_600_000),
    firstDownloadAt: iso(-3_000_000),
    expiresAt: iso(-2_700_000),
    revoked: false,
    status: 'expired',
  },
  {
    id: 'revoked',
    pseudo: 'david',
    email: '',
    createdAt: iso(-7_200_000),
    firstDownloadAt: null,
    expiresAt: null,
    revoked: true,
    status: 'revoked',
  },
];

export default function PreviewPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <div className="mx-auto max-w-3xl px-6 py-12 md:px-8 md:py-16">
        <AdminDashboard grants={grants} loadError={false} />
      </div>
    </main>
  );
}
