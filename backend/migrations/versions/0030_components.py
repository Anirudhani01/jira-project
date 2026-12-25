"""Project components: ``components`` and ``issue_components``.

A component is a per-project grouping of issues (for example "API" or "Checkout") with a name,
a description and an optional lead. It mirrors labels (migration 0008): both tables carry the
org-scoped composite keys, and the policies reuse the existing SECURITY DEFINER helpers
(``app_can_view_project``, ``app_can_manage_project``, ``app_can_write_issues``), so no new
helper functions are added.

Unlike labels, components can be edited, so ``components`` also has an UPDATE policy and a
column-level UPDATE grant limited to name, description and lead.

``lead_id`` references the org membership, like ``issues.assignee_id``; removing a member clears
them as lead in the same transaction (``remove_member_effects``).

Revision ID: 0030
Revises: 0029
Create Date: 2026-12-25
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0030"
down_revision: str | None = "0029"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

UUID = postgresql.UUID(as_uuid=True)
CITEXT = postgresql.CITEXT()
TABLES = ("components", "issue_components")


def _fk(
    name: str, cols: list[str], table: str, refcols: list[str], ondelete: str
) -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint(
        cols, [f"{table}.{c}" for c in refcols], name=name, ondelete=ondelete
    )


def _tables() -> None:
    op.create_table(
        "components",
        sa.Column("id", UUID, server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("org_id", UUID, nullable=False),
        sa.Column("project_id", UUID, nullable=False),
        sa.Column("name", CITEXT, nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("lead_id", UUID, nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "name = btrim(name) AND char_length(name) BETWEEN 1 AND 100",
            name="ck_components_name_valid",
        ),
        sa.CheckConstraint(
            "description IS NULL OR char_length(description) <= 1000",
            name="ck_components_description_valid",
        ),
        _fk(
            "fk_components_org_id_projects",
            ["org_id", "project_id"],
            "projects",
            ["org_id", "id"],
            "CASCADE",
        ),
        _fk(
            "fk_components_org_id_lead_id_org_memberships",
            ["org_id", "lead_id"],
            "org_memberships",
            ["org_id", "user_id"],
            "RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_components"),
        sa.UniqueConstraint("org_id", "id", name="uq_components_org_id_id"),
        sa.UniqueConstraint(
            "org_id", "project_id", "id", name="uq_components_org_id_project_id_id"
        ),
        sa.UniqueConstraint("project_id", "name", name="uq_components_project_id_name"),
        implicit_returning=False,
    )
    op.create_table(
        "issue_components",
        sa.Column("org_id", UUID, nullable=False),
        sa.Column("project_id", UUID, nullable=False),
        sa.Column("issue_id", UUID, nullable=False),
        sa.Column("component_id", UUID, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        _fk(
            "fk_issue_components_org_id_issues",
            ["org_id", "project_id", "issue_id"],
            "issues",
            ["org_id", "project_id", "id"],
            "CASCADE",
        ),
        _fk(
            "fk_issue_components_org_id_components",
            ["org_id", "project_id", "component_id"],
            "components",
            ["org_id", "project_id", "id"],
            "CASCADE",
        ),
        sa.PrimaryKeyConstraint("issue_id", "component_id", name="pk_issue_components"),
        implicit_returning=False,
    )
    op.create_index(
        "ix_issue_components_project_id_component_id",
        "issue_components",
        ["project_id", "component_id"],
    )


def _policies() -> None:
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
    scoped = "org_id = app_current_org() AND "
    op.execute(
        "CREATE POLICY components_select ON components FOR SELECT TO app_rw "
        f"USING ({scoped}app_can_view_project(project_id))"
    )
    op.execute(
        "CREATE POLICY components_insert ON components FOR INSERT TO app_rw WITH CHECK "
        f"({scoped}app_can_manage_project(project_id))"
    )
    op.execute(
        "CREATE POLICY components_update ON components FOR UPDATE TO app_rw "
        f"USING ({scoped}app_can_manage_project(project_id)) "
        f"WITH CHECK ({scoped}app_can_manage_project(project_id))"
    )
    op.execute(
        "CREATE POLICY components_delete ON components FOR DELETE TO app_rw "
        f"USING ({scoped}app_can_manage_project(project_id))"
    )
    # issue_components follows its issue's visibility and write rules, like issue_labels (0008).
    op.execute(
        "CREATE POLICY issue_components_select ON issue_components FOR SELECT TO app_rw "
        f"USING ({scoped}EXISTS (SELECT 1 FROM issues i WHERE i.id = issue_id))"
    )
    op.execute(
        "CREATE POLICY issue_components_insert ON issue_components FOR INSERT TO app_rw "
        f"WITH CHECK ({scoped}EXISTS (SELECT 1 FROM issues i "
        "WHERE i.id = issue_id AND app_can_write_issues(i.project_id)))"
    )
    op.execute(
        "CREATE POLICY issue_components_delete ON issue_components FOR DELETE TO app_rw "
        f"USING ({scoped}EXISTS (SELECT 1 FROM issues i "
        "WHERE i.id = issue_id AND app_can_write_issues(i.project_id)))"
    )


def _grants() -> None:
    for table in TABLES:
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC, app_rw, app_worker")
    op.execute("GRANT SELECT, INSERT, DELETE ON issue_components TO app_rw")
    op.execute("GRANT SELECT, INSERT, DELETE ON components TO app_rw")
    op.execute("GRANT UPDATE (name, description, lead_id) ON components TO app_rw")


def upgrade() -> None:
    _tables()
    _policies()
    _grants()


def downgrade() -> None:
    for table in reversed(TABLES):
        op.drop_table(table)  # policies, indexes and constraints go with the tables
