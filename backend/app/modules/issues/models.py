"""Issues, issue activity, idempotency keys (M6) and labels (M7). Mirrors migrations 0007
and 0008: every tenant foreign key is composite and includes ``org_id`` (plan R3.3 rows
9-16)."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Computed,
    DateTime,
    ForeignKeyConstraint,
    Identity,
    Index,
    Integer,
    LargeBinary,
    PrimaryKeyConstraint,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import CITEXT, JSONB, TSVECTOR, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

_NO_RETURNING = {"implicit_returning": False}
_NOT_DELETED = text("deleted_at IS NULL")


def _fk(
    name: str, cols: list[str], table: str, refcols: list[str], ondelete: str = "RESTRICT"
) -> ForeignKeyConstraint:
    return ForeignKeyConstraint(
        cols, [f"{table}.{c}" for c in refcols], name=name, ondelete=ondelete
    )


def _member_fk(table: str, column: str) -> ForeignKeyConstraint:
    return _fk(
        f"fk_{table}_org_id_{column}_org_memberships",
        ["org_id", column],
        "org_memberships",
        ["org_id", "user_id"],
    )


class Issue(Base):
    __tablename__ = "issues"
    __table_args__ = (
        CheckConstraint("seq > 0", name="seq_positive"),
        CheckConstraint(
            "summary = btrim(summary) AND char_length(summary) BETWEEN 1 AND 255",
            name="summary_valid",
        ),
        CheckConstraint(
            "description IS NULL OR char_length(description) <= 32000", name="description_length"
        ),
        CheckConstraint("parent_id <> id", name="parent_not_self"),
        CheckConstraint("version > 0", name="version_positive"),
        CheckConstraint(
            "story_points IS NULL OR story_points BETWEEN 0 AND 100", name="story_points_range"
        ),
        _fk(
            "fk_issues_org_id_versions",
            ["org_id", "project_id", "fix_version_id"],
            "versions",
            ["org_id", "project_id", "id"],
            ondelete="SET NULL (fix_version_id)",
        ),
        _fk(
            "fk_issues_org_id_sprints",
            ["org_id", "project_id", "sprint_id"],
            "sprints",
            ["org_id", "project_id", "id"],
            ondelete="SET NULL (sprint_id)",
        ),
        _fk(
            "fk_issues_org_id_projects",
            ["org_id", "project_id", "workflow_id"],
            "projects",
            ["org_id", "id", "workflow_id"],
        ),
        _fk(
            "fk_issues_org_id_workflow_statuses",
            ["org_id", "workflow_id", "status_id"],
            "workflow_statuses",
            ["org_id", "workflow_id", "id"],
        ),
        _fk("fk_issues_org_id_issue_types", ["org_id", "type_id"], "issue_types", ["org_id", "id"]),
        _fk(
            "fk_issues_org_id_priorities",
            ["org_id", "priority_id"],
            "priorities",
            ["org_id", "id"],
        ),
        _fk(
            "fk_issues_org_id_parent_issues",
            ["org_id", "project_id", "parent_id"],
            "issues",
            ["org_id", "project_id", "id"],
        ),
        _member_fk("issues", "reporter_id"),
        _member_fk("issues", "assignee_id"),
        _member_fk("issues", "tester_id"),
        UniqueConstraint("project_id", "seq"),
        UniqueConstraint("org_id", "id"),
        UniqueConstraint("org_id", "project_id", "id"),
        Index(
            "ix_issues_project_id_status_id_rank",
            "project_id",
            "status_id",
            "rank",
            "id",
            postgresql_where=_NOT_DELETED,
        ),
        Index(
            "ix_issues_project_id_sprint_id_rank",
            "project_id",
            "sprint_id",
            "rank",
            postgresql_where=_NOT_DELETED,
        ),
        Index(
            "ix_issues_org_id_assignee_id",
            "org_id",
            "assignee_id",
            postgresql_where=_NOT_DELETED,
        ),
        Index(
            "ix_issues_org_id_tester_id",
            "org_id",
            "tester_id",
            postgresql_where=_NOT_DELETED,
        ),
        Index("ix_issues_parent_id", "parent_id"),
        Index(
            "ix_issues_project_id_fix_version_id",
            "project_id",
            "fix_version_id",
            postgresql_where=_NOT_DELETED,
        ),
        Index("ix_issues_search", "search", postgresql_using="gin"),
        Index("ix_issues_project_id_updated_at", "project_id", text("updated_at DESC")),
        Index("ix_issues_org_id_updated_at", "org_id", text("updated_at DESC"), "id"),
        _NO_RETURNING,
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    workflow_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    seq: Mapped[int] = mapped_column(Integer)
    type_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    status_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    priority_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    parent_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    assignee_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    tester_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    reporter_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    sprint_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    summary: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    rank: Mapped[str] = mapped_column(Text(collation="C"))
    # Generated full-text vector (M12); never written, and not loaded with the row.
    search: Mapped[Any] = mapped_column(
        TSVECTOR,
        Computed(
            "setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'A') || "
            "setweight(to_tsvector('english'::regconfig, coalesce(description, '')), 'B')",
            persisted=True,
        ),
        deferred=True,
    )
    fix_version_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    story_points: Mapped[int | None] = mapped_column(SmallInteger)
    version: Mapped[int] = mapped_column(Integer, server_default=text("1"))
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class IssueActivity(Base):
    """Append-only for the runtime role (no UPDATE/DELETE grant)."""

    __tablename__ = "issue_activity"
    __table_args__ = (
        _fk("fk_issue_activity_org_id_issues", ["org_id", "issue_id"], "issues", ["org_id", "id"]),
        _member_fk("issue_activity", "actor_id"),
        Index("ix_issue_activity_issue_id_created_at", "issue_id", "created_at", "id"),
        _NO_RETURNING,
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    issue_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    actor_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    action: Mapped[str] = mapped_column(String(32))
    field: Mapped[str | None] = mapped_column(String(32))
    old_value: Mapped[Any] = mapped_column(JSONB, nullable=True)
    new_value: Mapped[Any] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class IdempotencyKey(Base):
    __tablename__ = "idempotency_keys"
    __table_args__ = (
        _member_fk("idempotency_keys", "user_id"),
        PrimaryKeyConstraint("org_id", "user_id", "key"),
        _NO_RETURNING,
    )

    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    key: Mapped[str] = mapped_column(String(64))
    request_hash: Mapped[bytes] = mapped_column(LargeBinary)
    response_status: Mapped[int | None] = mapped_column(SmallInteger)
    response_body: Mapped[Any] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Label(Base):
    """Per-project label definitions (M7). Mirrors migration 0008 (plan R3.3 row 16)."""

    __tablename__ = "labels"
    __table_args__ = (
        CheckConstraint(
            "name = btrim(name) AND char_length(name) BETWEEN 1 AND 50", name="name_valid"
        ),
        CheckConstraint("color ~ '^#[0-9A-Fa-f]{6}$'", name="color_valid"),
        _fk(
            "fk_labels_org_id_projects",
            ["org_id", "project_id"],
            "projects",
            ["org_id", "id"],
            ondelete="CASCADE",
        ),
        UniqueConstraint("org_id", "id"),
        UniqueConstraint("org_id", "project_id", "id"),
        UniqueConstraint("project_id", "name"),
        _NO_RETURNING,
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    name: Mapped[str] = mapped_column(CITEXT)
    color: Mapped[str] = mapped_column(String(7))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class Component(Base):
    """Per-project component definitions. Mirrors migration 0030."""

    __tablename__ = "components"
    __table_args__ = (
        CheckConstraint(
            "name = btrim(name) AND char_length(name) BETWEEN 1 AND 100", name="name_valid"
        ),
        CheckConstraint(
            "description IS NULL OR char_length(description) <= 1000", name="description_valid"
        ),
        _fk(
            "fk_components_org_id_projects",
            ["org_id", "project_id"],
            "projects",
            ["org_id", "id"],
            ondelete="CASCADE",
        ),
        _fk(
            "fk_components_org_id_lead_id_org_memberships",
            ["org_id", "lead_id"],
            "org_memberships",
            ["org_id", "user_id"],
        ),
        UniqueConstraint("org_id", "id"),
        UniqueConstraint("org_id", "project_id", "id"),
        UniqueConstraint("project_id", "name"),
        _NO_RETURNING,
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    name: Mapped[str] = mapped_column(CITEXT)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    lead_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class IssueComponent(Base):
    """An issue/component attachment. Mirrors migration 0030."""

    __tablename__ = "issue_components"
    __table_args__ = (
        _fk(
            "fk_issue_components_org_id_issues",
            ["org_id", "project_id", "issue_id"],
            "issues",
            ["org_id", "project_id", "id"],
            ondelete="CASCADE",
        ),
        _fk(
            "fk_issue_components_org_id_components",
            ["org_id", "project_id", "component_id"],
            "components",
            ["org_id", "project_id", "id"],
            ondelete="CASCADE",
        ),
        PrimaryKeyConstraint("issue_id", "component_id", name="pk_issue_components"),
        Index("ix_issue_components_project_id_component_id", "project_id", "component_id"),
        _NO_RETURNING,
    )

    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    issue_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    component_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class IssueLabel(Base):
    """An issue/label attachment (M7). Mirrors migration 0008 (plan R3.3 row 16)."""

    __tablename__ = "issue_labels"
    __table_args__ = (
        _fk(
            "fk_issue_labels_org_id_issues",
            ["org_id", "project_id", "issue_id"],
            "issues",
            ["org_id", "project_id", "id"],
            ondelete="CASCADE",
        ),
        _fk(
            "fk_issue_labels_org_id_labels",
            ["org_id", "project_id", "label_id"],
            "labels",
            ["org_id", "project_id", "id"],
            ondelete="CASCADE",
        ),
        PrimaryKeyConstraint("issue_id", "label_id", name="pk_issue_labels"),
        Index("ix_issue_labels_project_id_label_id", "project_id", "label_id"),
        _NO_RETURNING,
    )

    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    issue_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    label_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class IssueKeyAlias(Base):
    """The ``KEY-n`` an issue had before it was moved to another project. Mirrors 0025."""

    __tablename__ = "issue_key_aliases"
    __table_args__ = (
        CheckConstraint("project_key ~ '^[A-Z][A-Z0-9]{1,9}$'", name="project_key_format"),
        CheckConstraint("seq > 0", name="seq_positive"),
        _fk(
            "fk_issue_key_aliases_org_id_issues", ["org_id", "issue_id"], "issues", ["org_id", "id"]
        ),
        Index("ix_issue_key_aliases_issue_id", "issue_id"),
        _NO_RETURNING,
    )

    org_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    project_key: Mapped[str] = mapped_column(String(10), primary_key=True)
    seq: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )
