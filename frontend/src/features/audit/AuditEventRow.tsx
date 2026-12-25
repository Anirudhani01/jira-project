import { ChevronDown, ChevronRight } from '../../components/icons';
import { useState } from 'react';

import { Badge } from '../../components/ui/Badge';
import type { AuditEvent, Member } from '../../lib/api/types';

import { auditTargetDetail } from '../orgs/dashboard/formatAuditActivity';
import { useOrgFormatters } from '../orgs/useOrgFormatters';

import { formatAuditActor } from './auditActorLabel';

export function AuditEventRow({
  event,
  memberById,
  membersLoaded,
}: {
  event: AuditEvent;
  memberById: Map<string, Member>;
  membersLoaded: boolean;
}) {
  const orgFormat = useOrgFormatters();
  const [open, setOpen] = useState(false);
  const entries = Object.entries(event.metadata);
  // A name a person would recognise (key, name, slug); a raw UUID is never shown.
  const targetText = event.target_type
    ? `${event.target_type} ${auditTargetDetail(event) ?? ''}`.trim()
    : null;

  return (
    <>
      <tr className="border-b border-line align-middle">
        <td className="py-3 pr-3 whitespace-nowrap text-fg-subtle">
          <time dateTime={event.created_at}>{orgFormat.formatDateTime(event.created_at)}</time>
        </td>
        <td className="py-3 pr-3 whitespace-nowrap text-fg">
          {formatAuditActor(event.actor_user_id, memberById, membersLoaded)}
        </td>
        <td className="py-3 pr-3 font-mono text-fg">{event.action}</td>
        <td className="py-3 pr-3">
          <Badge tone={event.outcome === 'success' ? 'success' : 'danger'}>{event.outcome}</Badge>
        </td>
        <td className="hidden max-w-[10rem] py-3 pr-3 break-words text-fg sm:table-cell sm:max-w-none">
          {targetText ?? '—'}
        </td>
        <td className="max-w-[14rem] py-3 font-mono text-xs break-words text-fg-subtle sm:max-w-md">
          {entries.length === 0 ? (
            '—'
          ) : (
            <>
              <button
                type="button"
                aria-expanded={open}
                aria-label={`${open ? 'Hide' : 'Show'} details for ${event.action}`}
                onClick={() => {
                  setOpen((value) => !value);
                }}
                className="mr-1 inline-flex align-middle text-fg-subtle hover:text-fg"
              >
                {open ? (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                )}
              </button>
              {entries.map(([key, value]) => `${key}=${String(value)}`).join(' ')}
            </>
          )}
        </td>
      </tr>
      {open ? (
        <tr className="border-b border-line bg-surface">
          <td colSpan={6} className="px-3 py-2">
            {targetText ? (
              <p className="mb-2 text-sm text-fg-subtle sm:hidden">Target: {targetText}</p>
            ) : null}
            <pre className="overflow-x-auto font-mono text-xs text-fg">
              {JSON.stringify(event.metadata, null, 2)}
            </pre>
            {event.request_id ? (
              <p className="mt-1 text-xs text-fg-subtle">Request {event.request_id}</p>
            ) : null}
          </td>
        </tr>
      ) : null}
    </>
  );
}
