"""Evaluate org membership once per query in the lookup-table SELECT policies.

The SELECT policies of ``priorities``, ``issue_types``, ``workflow_statuses`` and ``projects``
(migration 0006) tested ``app_is_org_member(org_id)``: a SECURITY DEFINER function Postgres
cannot inline, so it ran for every row these tables contributed to a join. The issue list and
board join ``priorities`` once per issue, so a 10,000-issue page paid about 10,000 membership
checks (about 22 of its 35 ms).

Because each policy already requires ``org_id = app_current_org()``, ``app_is_org_member(org_id)``
asks the same question for every visible row as ``app_is_org_member(app_current_org())``. Written
as a scalar subquery, Postgres runs it once per statement (an InitPlan). Who can see what does
not change; policy names, commands and roles stay the same.

Revision ID: 0029
Revises: 0028
Create Date: 2026-12-05
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0029"
down_revision: str | None = "0028"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("priorities", "issue_types", "workflow_statuses", "projects")
PER_ROW = "org_id = app_current_org() AND app_is_org_member(org_id)"  # as created in 0006
ONCE = "org_id = app_current_org() AND (SELECT app_is_org_member(app_current_org()))"


def _recreate(predicate: str) -> None:
    for table in TABLES:
        op.execute(f"DROP POLICY {table}_select ON {table}")
        op.execute(
            f"CREATE POLICY {table}_select ON {table} FOR SELECT TO app_rw USING ({predicate})"
        )


def upgrade() -> None:
    _recreate(ONCE)


def downgrade() -> None:
    _recreate(PER_ROW)
