"""Helpers to inspect compiled conditions without a database."""

from typing import Any

from sqlalchemy import ColumnElement
from sqlalchemy.dialects import postgresql

POSTGRES = postgresql.dialect()  # type: ignore[no-untyped-call]


def sql_of(condition: ColumnElement[bool]) -> str:
    return str(condition.compile(dialect=POSTGRES))


def params_of(condition: ColumnElement[bool]) -> dict[str, Any]:
    return dict(condition.compile(dialect=POSTGRES).params)
