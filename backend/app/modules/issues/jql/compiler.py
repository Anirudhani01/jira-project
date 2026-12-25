"""Compile a parsed query into one SQLAlchemy condition (and an optional sort).

Names (types, people, labels ...) are matched with sub-selects, so no lookups are needed first and
nothing outside the caller's organization can match. ``NOT``-style operators treat a missing value
as "does not match", so ``assignee != "Max"`` also returns unassigned issues.
"""

import re
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, Final, cast

from sqlalchemy import ColumnElement, and_, false, func, not_, or_, select
from sqlalchemy.orm import aliased

from app.modules.identity.directory import user_ids_named
from app.modules.issues.jql.errors import JqlError
from app.modules.issues.jql.parser import (
    Clause,
    Function,
    Node,
    Not,
    Operator,
    Query,
    Value,
)
from app.modules.issues.models import (
    Component,
    Issue,
    IssueComponent,
    IssueKeyAlias,
    IssueLabel,
    Label,
)
from app.modules.orgs.models import IssueType, Priority
from app.modules.projects.models import Project, ProjectKeyAlias, WorkflowStatus
from app.modules.sprints.models import Sprint
from app.modules.versions.models import Version

Condition = ColumnElement[bool]

_KEY: Final = re.compile(r"([A-Za-z][A-Za-z0-9]{1,9})-([1-9][0-9]{0,8})")
_RELATIVE: Final = re.compile(r"([+-]?)(\d{1,5})([hdw])")
_UNITS: Final = {"h": "hours", "d": "days", "w": "weeks"}
_CATEGORIES: Final = {
    "todo": "todo",
    "to do": "todo",
    "in_progress": "in_progress",
    "in progress": "in_progress",
    "done": "done",
}

_EQUALITY: Final[frozenset[Operator]] = frozenset({"=", "!=", "IN", "NOT IN"})
_EMPTINESS: Final[frozenset[Operator]] = frozenset({"IS EMPTY", "IS NOT EMPTY"})
_COMPARE: Final[frozenset[Operator]] = frozenset({">", ">=", "<", "<="})
_TEXT: Final[frozenset[Operator]] = frozenset({"~", "!~"})

# Canonical field name -> (operators it supports, the sort it can be ordered by, if any).
_FIELDS: Final[dict[str, frozenset[Operator]]] = {
    "project": _EQUALITY,
    "key": _EQUALITY,
    "type": _EQUALITY,
    "priority": _EQUALITY,
    "status": _EQUALITY,
    "statuscategory": _EQUALITY,
    "assignee": _EQUALITY | _EMPTINESS,
    "tester": _EQUALITY | _EMPTINESS,
    "reporter": _EQUALITY,
    "labels": _EQUALITY | _EMPTINESS,
    "component": _EQUALITY | _EMPTINESS,
    "sprint": _EQUALITY | _EMPTINESS,
    "fixversion": _EQUALITY | _EMPTINESS,
    "parent": _EQUALITY | _EMPTINESS,
    "storypoints": _EQUALITY | _COMPARE | _EMPTINESS,
    "created": _EQUALITY | _COMPARE,
    "updated": _EQUALITY | _COMPARE,
    "resolved": _EQUALITY | _COMPARE | _EMPTINESS,
    "text": _TEXT,
    "summary": _TEXT,
}
_ALIASES: Final = {"label": "labels", "components": "component", "fixversions": "fixversion"}
_SORTS: Final = {
    "updated": "updated_at",
    "created": "created_at",
    "key": "key",
    "priority": "priority",
    "status": "status",
}
_NEGATED: Final[dict[Operator, Operator]] = {
    "!=": "=",
    "NOT IN": "IN",
    "!~": "~",
    "IS NOT EMPTY": "IS EMPTY",
}


@dataclass(frozen=True, slots=True)
class CompiledQuery:
    condition: Condition | None
    sort: str | None


def _field(clause: Clause) -> str:
    name = clause.field.lower()
    name = _ALIASES.get(name, name)
    if name not in _FIELDS:
        raise JqlError(f"Unknown field {clause.field!r}.", clause.position)
    return name


def _text(value: Value, expected: str) -> str:
    if isinstance(value, Function):
        raise JqlError(f"{value.name}() cannot be used with {expected}.", value.position)
    return value.text


def _lower_names(clause: Clause) -> list[str]:
    return [_text(v, clause.field).lower() for v in clause.values]


def _not(condition: Condition) -> Condition:
    # NULL means "no match", so the negation of a NULL comparison is a match.
    return not_(func.coalesce(condition, false()))


# ---------------------------------------------------------------------------- field builders
def _by_name(column: Any, clause: Clause) -> Condition:
    return cast(Condition, func.lower(column).in_(_lower_names(clause)))


def _status_category(clause: Clause) -> Condition:
    categories: list[str] = []
    for value in clause.values:
        word = _text(value, clause.field).lower().replace("-", "_")
        if word not in _CATEGORIES:
            raise JqlError("Use To Do, In Progress or Done.", value.position)
        categories.append(_CATEGORIES[word])
    return cast(Condition, WorkflowStatus.category.in_(categories))


def _project(clause: Clause) -> Condition:
    keys = [_text(v, "project").upper() for v in clause.values]
    return or_(
        Project.key.in_(keys),
        Issue.project_id.in_(
            select(ProjectKeyAlias.project_id).where(ProjectKeyAlias.key.in_(keys))
        ),
    )


def _split_key(value: Value) -> tuple[str, int]:
    match = _KEY.fullmatch(_text(value, "an issue key"))
    if match is None:
        raise JqlError("Use an issue key such as WEB-12.", value.position)
    return match.group(1).upper(), int(match.group(2))


def _key(clause: Clause) -> Condition:
    parts: list[Condition] = []
    for value in clause.values:
        project_key, seq = _split_key(value)
        parts.append(and_(Project.key == project_key, Issue.seq == seq))
        # A renamed project keeps answering to its old key.
        parts.append(
            and_(
                Issue.project_id.in_(
                    select(ProjectKeyAlias.project_id).where(ProjectKeyAlias.key == project_key)
                ),
                Issue.seq == seq,
            )
        )
        parts.append(
            Issue.id.in_(
                select(IssueKeyAlias.issue_id).where(
                    IssueKeyAlias.project_key == project_key, IssueKeyAlias.seq == seq
                )
            )
        )
    return or_(*parts)


def _person(column: Any, clause: Clause) -> Condition:
    parts: list[Condition] = []
    names: list[str] = []
    for value in clause.values:
        if isinstance(value, Function):
            if value.name.lower() != "currentuser":
                raise JqlError(
                    f"Unknown function {value.name}(); use currentUser().", value.position
                )
            parts.append(column == func.app_current_user())
        else:
            names.append(value.text.lower())
    if names:
        parts.append(column.in_(user_ids_named(names)))
    return or_(*parts)


def _sprint(clause: Clause) -> Condition:
    parts: list[Condition] = []
    names: list[str] = []
    for value in clause.values:
        if isinstance(value, Function):
            if value.name.lower() != "opensprints":
                raise JqlError(
                    f"Unknown function {value.name}(); use openSprints().", value.position
                )
            parts.append(cast(Condition, Sprint.state.in_(("future", "active"))))
        else:
            names.append(value.text.lower())
    if names:
        parts.append(cast(Condition, func.lower(Sprint.name).in_(names)))
    return or_(*parts)


def _labels(clause: Clause) -> Condition:
    return cast(
        Condition,
        Issue.id.in_(
            select(IssueLabel.issue_id)
            .join(Label, Label.id == IssueLabel.label_id)
            .where(func.lower(Label.name).in_(_lower_names(clause)))
        ),
    )


def _components(clause: Clause) -> Condition:
    return cast(
        Condition,
        Issue.id.in_(
            select(IssueComponent.issue_id)
            .join(Component, Component.id == IssueComponent.component_id)
            .where(func.lower(Component.name).in_(_lower_names(clause)))
        ),
    )


def _parent(clause: Clause) -> Condition:
    parent, parent_project = aliased(Issue), aliased(Project)
    parts = []
    for value in clause.values:
        project_key, seq = _split_key(value)
        parts.append(and_(parent_project.key == project_key, parent.seq == seq))
    return cast(
        Condition,
        Issue.parent_id.in_(
            select(parent.id)
            .join(parent_project, parent_project.id == parent.project_id)
            .where(or_(*parts))
        ),
    )


def _number(value: Value) -> int:
    try:
        return int(_text(value, "a number"))
    except ValueError:
        raise JqlError("Use a whole number.", value.position) from None


def _moment(value: Value, now: datetime) -> tuple[datetime, bool]:
    """A point in time and whether it was a whole day: ``-7d``, ``2026-12-01`` or a timestamp."""
    text = _text(value, "a date")
    relative = _RELATIVE.fullmatch(text)
    if relative:
        sign = -1 if relative.group(1) == "-" else 1
        delta = timedelta(**{_UNITS[relative.group(3)]: sign * int(relative.group(2))})
        return now + delta, False
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        raise JqlError(
            "Use a date such as 2026-12-01, or a relative one such as -7d.", value.position
        ) from None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC), len(text) <= 10


def _compare(column: Any, operator: Operator, value: Any) -> Condition:
    return cast(
        Condition,
        {
            "=": column == value,
            ">": column > value,
            ">=": column >= value,
            "<": column < value,
            "<=": column <= value,
        }[operator],
    )


def _dated(column: Any, clause: Clause, now: datetime) -> Condition:
    parts: list[Condition] = []
    for value in clause.values:
        moment, whole_day = _moment(value, now)
        if clause.operator in ("=", "IN") and whole_day:
            parts.append(and_(column >= moment, column < moment + timedelta(days=1)))
        else:
            parts.append(
                _compare(column, "=" if clause.operator in ("=", "IN") else clause.operator, moment)
            )
    return or_(*parts)


def _points(clause: Clause) -> Condition:
    if clause.operator in ("=", "IN"):
        return cast(Condition, Issue.story_points.in_([_number(v) for v in clause.values]))
    return _compare(Issue.story_points, clause.operator, _number(clause.values[0]))


def _free_text(clause: Clause) -> Condition:
    value = _text(clause.values[0], clause.field)
    if _field(clause) == "summary":
        escaped = value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        return cast(Condition, Issue.summary.ilike(f"%{escaped}%", escape="\\"))
    return cast(Condition, Issue.search.op("@@")(func.websearch_to_tsquery("english", value)))


_EMPTY_COLUMNS: Final[dict[str, Any]] = {
    "assignee": Issue.assignee_id,
    "tester": Issue.tester_id,
    "sprint": Issue.sprint_id,
    "fixversion": Issue.fix_version_id,
    "parent": Issue.parent_id,
    "storypoints": Issue.story_points,
    "resolved": Issue.done_at,
}


def _is_empty(field: str) -> Condition:
    if field == "labels":
        return cast(Condition, not_(Issue.id.in_(select(IssueLabel.issue_id))))
    if field == "component":
        return cast(Condition, not_(Issue.id.in_(select(IssueComponent.issue_id))))
    return cast(Condition, _EMPTY_COLUMNS[field].is_(None))


def _positive(field: str, clause: Clause, now: datetime) -> Condition:
    if clause.operator == "IS EMPTY":
        return _is_empty(field)
    builders: dict[str, Callable[[Clause], Condition]] = {
        "project": _project,
        "key": _key,
        "type": lambda c: _by_name(IssueType.name, c),
        "priority": lambda c: _by_name(Priority.name, c),
        "status": lambda c: _by_name(WorkflowStatus.name, c),
        "statuscategory": _status_category,
        "assignee": lambda c: _person(Issue.assignee_id, c),
        "tester": lambda c: _person(Issue.tester_id, c),
        "reporter": lambda c: _person(Issue.reporter_id, c),
        "labels": _labels,
        "component": _components,
        "sprint": _sprint,
        "fixversion": lambda c: _by_name(Version.name, c),
        "parent": _parent,
        "storypoints": _points,
        "text": _free_text,
        "summary": _free_text,
    }
    if field in builders:
        return builders[field](clause)
    columns = {"created": Issue.created_at, "updated": Issue.updated_at, "resolved": Issue.done_at}
    return _dated(columns[field], clause, now)


def _clause(clause: Clause, now: datetime) -> Condition:
    field = _field(clause)
    if clause.operator not in _FIELDS[field]:
        raise JqlError(f"{clause.field} does not support {clause.operator}.", clause.position)
    base = _NEGATED.get(clause.operator)
    if base is None:
        return _positive(field, clause, now)
    positive = Clause(clause.field, base, clause.values, clause.position)
    return _not(_positive(field, positive, now))


def _node(node: Node, now: datetime) -> Condition:
    if isinstance(node, Clause):
        return _clause(node, now)
    if isinstance(node, Not):
        return _not(_node(node.child, now))
    parts = [_node(child, now) for child in node.children]
    return and_(*parts) if node.op == "AND" else or_(*parts)


def compile_query(query: Query, *, now: datetime | None = None) -> CompiledQuery:
    moment = now or datetime.now(UTC)
    condition = _node(query.root, moment) if query.root is not None else None
    sort = None
    if query.order is not None:
        base = _SORTS.get(query.order.field.lower())
        if base is None:
            raise JqlError(f"Order by one of: {', '.join(_SORTS)}.", query.order.position)
        sort = f"-{base}" if query.order.descending else base
    return CompiledQuery(condition, sort)
