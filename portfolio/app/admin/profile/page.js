import AdminShell from '../components/AdminShell';
import AdminProfileManager from '../components/AdminProfileManager';

export const metadata = {
  title: 'Profile admin / oaziz.cc',
};

export default function AdminProfilePage() {
  return (
    <AdminShell title="Profile & Links">
      <AdminProfileManager />
    </AdminShell>
  );
}
