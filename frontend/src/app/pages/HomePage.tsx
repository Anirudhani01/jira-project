import { Navigate } from 'react-router';

import { useSession } from '../../features/auth/api';
import { lastOrg } from '../../features/orgs/api';

/** `/` has no page of its own: signed-in users go to their organization (or create one),
 * everyone else to sign-in, whose layout describes the product. Nothing renders while the
 * session is still loading, so neither destination flashes. */
export function HomePage() {
  const session = useSession();
  if (session.isPending) return null;
  if (session.data) {
    const orgs = session.data.orgs;
    const remembered = orgs.find((org) => org.slug === lastOrg());
    const target = remembered ?? orgs[0];
    return <Navigate to={target ? `/o/${target.slug}` : '/orgs/new'} replace />;
  }
  return <Navigate to="/login" replace />;
}
