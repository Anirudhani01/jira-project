import type { AuditEvent, Member } from '../../../lib/api/types';

export function memberDisplayNameByUserId(members: Member[]): Map<string, string> {
  return new Map(members.map((m) => [m.user_id, m.display_name]));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A name a person would recognise: a key, name or slug from the event, else a non-UUID id. */
export function auditTargetDetail(event: AuditEvent): string | null {
  for (const field of ['key', 'name', 'slug']) {
    const value = event.metadata[field];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  if (event.target_id && !UUID.test(event.target_id)) return event.target_id;
  return null;
}

export function describeAuditEvent(event: AuditEvent, membersById: Map<string, string>): string {
  const actor = event.actor_user_id
    ? (membersById.get(event.actor_user_id) ?? 'A team member')
    : 'System';
  const detail = auditTargetDetail(event);
  // "project.archived" reads as "archived project LOAD" when the verb is one past-tense word;
  // anything else keeps the literal event name, so no event is ever mislabelled.
  const [subject, verb, ...rest] = event.action.split('.');
  if (subject && verb && rest.length === 0 && /^[a-z]+ed$/.test(verb)) {
    const object = subject.replaceAll('_', ' ');
    return `${actor} ${verb} ${object}${detail ? ` ${detail}` : ''}`;
  }
  const action = event.action.replaceAll('.', ' ').replaceAll('_', ' ');
  return `${actor} ${action}${detail ? ` (${detail})` : ''}`;
}
