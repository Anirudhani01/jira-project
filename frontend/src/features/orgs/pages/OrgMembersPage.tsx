import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { useParams } from 'react-router';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import {
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridColumns,
  DataGridHead,
  DataGridHeadCell,
  DataGridRow,
  DataGridTable,
} from '../../../components/ui/DataGrid';
import { FormError, SubmitButton, TextField } from '../../../components/ui/Form';
import { Field } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ErrorState, LoadingState } from '../../../components/ui/States';
import { NotFoundPage } from '../../../app/pages/NotFoundPage';
import { ApiError } from '../../../lib/api/errors';
import { describeError } from '../../../lib/forms';
import { permissionDeniedInlineMessage } from '../../../lib/ux/permissionDenied';
import {
  useFocusOnSubmitAttempt,
  type FocusableFieldRef,
} from '../../../lib/ux/focusFirstInvalidControl';
import {
  useInvitations,
  useInvite,
  useMembers,
  useOrg,
  useRemoveMember,
  useRevokeInvitation,
  useUpdateMember,
} from '../api';

const ROLES = ['member', 'admin', 'owner'] as const;

/** Members and invitations. The server enforces every rule (owners-only owner changes,
 * last-owner protection); this page only reflects the caller's permissions. */
export function OrgMembersPage({
  initialSection,
}: {
  initialSection?: 'members' | 'invitations';
} = {}) {
  const { org: slug = '' } = useParams();
  const org = useOrg(slug);
  const canManage = org.data?.permissions.includes('org.members.manage') ?? false;
  const members = useMembers(slug);
  const invitations = useInvitations(slug, canManage);
  const update = useUpdateMember(slug);
  const remove = useRemoveMember(slug);
  const invite = useInvite(slug);
  const revoke = useRevokeInvitation(slug);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [inviteEmailError, setInviteEmailError] = useState<string | undefined>();
  const [focusGeneration, setFocusGeneration] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  const inviteFocusFields = useMemo((): FocusableFieldRef[] => {
    return [
      {
        hasError: Boolean(inviteEmailError),
        focus: () => {
          emailRef.current?.focus();
        },
      },
    ];
  }, [inviteEmailError]);

  useFocusOnSubmitAttempt(focusGeneration, inviteFocusFields);

  useEffect(() => {
    if (initialSection !== 'invitations' || org.isPending || members.isPending) return;
    document.getElementById('invite-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [initialSection, org.isPending, members.isPending]);

  if (org.isPending || members.isPending) return <LoadingState label="Loading members" />;
  if (org.error instanceof ApiError && org.error.status === 404) return <NotFoundPage />;
  if (org.isError) return <ErrorState error={org.error} />;
  if (members.isError) return <ErrorState error={members.error} />;

  const isOwner = org.data.role === 'owner';
  const failure =
    [update, remove, revoke].find((m) => m.error)?.error ??
    (invite.error &&
    !(
      invite.error instanceof ApiError &&
      invite.error.status === 422 &&
      invite.error.fieldErrors.length
    )
      ? invite.error
      : null);

  const inviteFormFailure =
    invite.error &&
    !(
      invite.error instanceof ApiError &&
      invite.error.status === 422 &&
      invite.error.fieldErrors.length
    )
      ? (permissionDeniedInlineMessage(invite.error, 'org-members-mutation') ??
        describeError(invite.error))
      : null;

  const failureMessage = failure
    ? (permissionDeniedInlineMessage(failure, 'org-members-mutation') ?? describeError(failure))
    : null;

  const onInvite = (event: SyntheticEvent) => {
    event.preventDefault();
    setInviteEmailError(undefined);
    invite.reset();
    invite.mutate(
      { email, role },
      {
        onSuccess: () => {
          setEmail('');
          setInviteEmailError(undefined);
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            const fieldError = error.fieldErrors.find((e) => e.field === 'body.email');
            if (fieldError) setInviteEmailError(fieldError.message);
          }
          setFocusGeneration((g) => g + 1);
        },
      },
    );
  };

  const roleOptions = ROLES.filter((r) => isOwner || r !== 'owner');
  const showMembers = initialSection !== 'invitations';
  const pending = invitations.data ?? [];

  return (
    <section aria-labelledby="members-title" className="space-y-6">
      <PageHeader
        titleId="members-title"
        title={showMembers ? `Members of ${org.data.name}` : 'Invitations'}
        description={
          showMembers
            ? 'People in this organization and what each of them can do'
            : 'Invite people and manage invitations that are still open'
        }
      />
      <FormError>{failureMessage}</FormError>

      {showMembers ? (
        <DataGrid>
          <DataGridTable aria-label="Members">
            <DataGridColumns
              template={
                canManage
                  ? 'minmax(10rem, 1fr) minmax(12rem, 1.2fr) 9rem 11rem 6rem'
                  : 'minmax(10rem, 1fr) minmax(12rem, 1.2fr) 9rem'
              }
            >
              <DataGridHead>
                <DataGridHeadCell>Name</DataGridHeadCell>
                <DataGridHeadCell>Email</DataGridHeadCell>
                <DataGridHeadCell>Role</DataGridHeadCell>
                {canManage ? <DataGridHeadCell>Can create projects</DataGridHeadCell> : null}
                {canManage ? (
                  <DataGridHeadCell>
                    <span className="sr-only">Actions</span>
                  </DataGridHeadCell>
                ) : null}
              </DataGridHead>
              <DataGridBody>
                {members.data.map((m) => {
                  const editable = canManage && (isOwner || m.role !== 'owner');
                  return (
                    <DataGridRow key={m.user_id}>
                      <DataGridCell className="font-medium text-fg">{m.display_name}</DataGridCell>
                      <DataGridCell className="text-fg-muted">{m.email}</DataGridCell>
                      <DataGridCell>
                        {editable ? (
                          <select
                            aria-label={`Role of ${m.display_name}`}
                            value={m.role}
                            onChange={(e) => {
                              update.mutate({ userId: m.user_id, role: e.target.value });
                            }}
                          >
                            {roleOptions.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge tone="neutral">{m.role}</Badge>
                        )}
                      </DataGridCell>
                      {canManage ? (
                        <DataGridCell>
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--accent)]"
                            aria-label={`${m.display_name} can create projects`}
                            checked={m.can_create_projects}
                            disabled={!editable}
                            onChange={(e) => {
                              update.mutate({
                                userId: m.user_id,
                                can_create_projects: e.target.checked,
                              });
                            }}
                          />
                        </DataGridCell>
                      ) : null}
                      {canManage ? (
                        <DataGridCell className="justify-end">
                          {editable ? (
                            <Button
                              type="button"
                              variant="ghost"
                              className="text-danger hover:text-danger"
                              aria-label={`Remove ${m.display_name}`}
                              onClick={() => {
                                remove.mutate(m.user_id);
                              }}
                            >
                              Remove
                            </Button>
                          ) : null}
                        </DataGridCell>
                      ) : null}
                    </DataGridRow>
                  );
                })}
              </DataGridBody>
            </DataGridColumns>
          </DataGridTable>
        </DataGrid>
      ) : null}

      {canManage ? (
        <>
          <section aria-labelledby="invite-title" className="space-y-3">
            <h2 id="invite-title" className="text-base font-semibold">
              Invite someone
            </h2>
            <Card className="space-y-3 p-4">
              <FormError>{inviteFormFailure}</FormError>
              <form onSubmit={onInvite} noValidate className="flex flex-wrap items-end gap-3">
                <div className="min-w-[16rem] max-w-md flex-1">
                  <TextField
                    ref={emailRef}
                    label="Email to invite"
                    type="email"
                    value={email}
                    error={inviteEmailError}
                    onChange={(e) => {
                      setEmail(e.target.value);
                    }}
                  />
                </div>
                <Field label="Role">
                  {(field) => (
                    <select
                      id={field.id}
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value);
                      }}
                    >
                      {roleOptions.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <SubmitButton pending={invite.isPending}>Send invitation</SubmitButton>
              </form>
              {invite.isSuccess ? (
                <p role="status" className="text-sm text-fg-muted">
                  Invitation sent.
                </p>
              ) : null}
            </Card>
          </section>

          <section aria-labelledby="pending-title" className="space-y-3">
            <h2 id="pending-title" className="text-base font-semibold">
              Pending invitations
            </h2>
            {pending.length === 0 ? (
              <p className="text-sm text-fg-muted">No invitations are waiting for a reply.</p>
            ) : (
              <Card>
                <ul className="divide-y divide-line">
                  {pending.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-4 py-2">
                      <span className="min-w-0 flex-1 truncate text-sm text-fg">{i.email}</span>
                      <Badge tone="neutral">{i.role}</Badge>
                      {i.expired ? <Badge tone="warning">Expired</Badge> : null}
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-danger hover:text-danger"
                        aria-label={`Revoke invitation for ${i.email}`}
                        onClick={() => {
                          revoke.mutate(i.id);
                        }}
                      >
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
