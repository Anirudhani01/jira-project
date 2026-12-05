"""Evaluate project visibility once per query instead of once per row.

The SELECT policies of issues, labels, sprints, versions and project_settings called
``app_can_view_project(project_id)`` for every row a query touched (a SECURITY DEFINER function
the planner cannot inline, about 30 microseconds a row: 320 ms for a 10,000-issue project).
``app_visible_project_ids()`` returns the projects of the bound org that the caller may view,
by the same rule as ``app_can_view_project``; the policies test ``project_id IN (SELECT ...)``,
which Postgres runs once per statement as a hashed subplan. Who can see what does not change.
``app_can_view_project`` stays (the equivalence test uses it as the reference).

Revision ID: 0028
Revises: 0027
Create Date: 2026-11-25
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0028"
down_revision: str | None = "0027"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (table, policy name): every SELECT policy that used app_can_view_project.
POLICIES = (
    ("issues", "issues_select"),
    ("labels", "labels_select"),
    ("sprints", "sprints_select"),
    ("versions", "versions_select"),
    ("project_settings", "project_settings_select"),
)
SCOPED = "org_id = app_current_org() AND "


def _recreate(predicate: str) -> None:
    for table, policy in POLICIES:
        op.execute(f"DROP POLICY {policy} ON {table}")
        op.execute(
            f"CREATE POLICY {policy} ON {table} FOR SELECT TO app_rw USING ({SCOPED}{predicate})"
        )


def upgrade() -> None:
    op.execute(
        """
        CREATE FUNCTION app_visible_project_ids() RETURNS SETOF uuid
          LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
          SELECT p.id FROM projects p
           WHERE p.org_id = app_current_org()
             AND (app_has_org_role(p.org_id, ARRAY['owner', 'admin'])
                  OR (app_is_org_member(p.org_id) AND EXISTS (
                        SELECT 1 FROM project_memberships pm
                         WHERE pm.project_id = p.id AND pm.user_id = app_current_user())))
        $$
        """
    )
    op.execute("REVOKE ALL ON FUNCTION app_visible_project_ids() FROM PUBLIC")
    op.execute("GRANT EXECUTE ON FUNCTION app_visible_project_ids() TO app_rw")
    _recreate("project_id IN (SELECT app_visible_project_ids())")


def downgrade() -> None:
    _recreate("app_can_view_project(project_id)")
    op.execute("DROP FUNCTION app_visible_project_ids()")
