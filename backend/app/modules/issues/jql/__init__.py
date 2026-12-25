"""A small JQL-style query language for the issue list.

``lexer`` -> ``parser`` (a syntax tree) -> ``compiler`` (SQLAlchemy conditions). Values only ever
reach the database as bound parameters, and names are matched with sub-selects inside the
caller's own organization, so a query cannot read anything the plain list could not.
"""

from app.modules.issues.jql.compiler import CompiledQuery, compile_query
from app.modules.issues.jql.errors import JqlError
from app.modules.issues.jql.parser import parse

__all__ = ["CompiledQuery", "JqlError", "compile_query", "parse"]
