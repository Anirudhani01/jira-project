"""The JQL-style query language: lexing, parsing, limits and compilation (no database)."""

from datetime import UTC, datetime

import pytest
from sqlalchemy.dialects import postgresql

from app.modules.issues.jql import JqlError, compile_query, parse
from app.modules.issues.jql.parser import Clause, Group, Not
from tests.unit.jql_support import params_of, sql_of

NOW = datetime(2026, 12, 25, 12, 0, tzinfo=UTC)


def error_for(text: str) -> JqlError:
    with pytest.raises(JqlError) as caught:
        compile_query(parse(text), now=NOW)
    return caught.value


# ------------------------------------------------------------------------------ parsing
def test_empty_query_has_no_condition_and_no_sort() -> None:
    compiled = compile_query(parse("   "))
    assert compiled.condition is None
    assert compiled.sort is None


def test_and_binds_tighter_than_or() -> None:
    root = parse("a = 1 OR b = 2 AND c = 3").root
    assert isinstance(root, Group)
    assert root.op == "OR"
    assert isinstance(root.children[0], Clause)
    assert isinstance(root.children[1], Group)
    assert root.children[1].op == "AND"


def test_parentheses_and_not() -> None:
    root = parse("NOT (a = 1 OR b = 2)").root
    assert isinstance(root, Not)
    assert isinstance(root.child, Group)


def test_keywords_and_fields_ignore_case() -> None:
    compile_query(parse("STATUS = Done and Assignee is not empty order by UPDATED desc"))


def test_quoted_values_keep_spaces_and_escapes() -> None:
    root = parse(r'summary ~ "say \"hi\" \\ there"').root
    assert isinstance(root, Clause)
    assert root.values[0].text == 'say "hi" \\ there'  # type: ignore[union-attr]


@pytest.mark.parametrize(
    ("text", "position"),
    [
        ("status =", 8),
        ("status", 6),
        ("= Done", 0),
        ("(status = Done", 0),
        ('status = "open', 9),
        ("status = Done extra", 14),
        ("status IN Done", 10),
        ("status IN (Done", 15),
        ("status NOT Done", 11),
        ("assignee IS Done", 12),
        ("status = Done ORDER updated", 20),
        ("status = Done ORDER BY updated, key", 30),
        ("status = $x", 9),
    ],
)
def test_syntax_errors_point_at_the_problem(text: str, position: int) -> None:
    with pytest.raises(JqlError) as caught:
        parse(text)
    assert caught.value.position == position


# ------------------------------------------------------------------------------- limits
def test_query_length_limit() -> None:
    assert error_for("status = " + "a" * 2000).message.startswith("The query is longer")


def test_nesting_limit() -> None:
    deep = "(" * 12 + "status = Done" + ")" * 12
    assert "nested" in error_for(deep).message
    compile_query(parse("(" * 10 + "status = Done" + ")" * 10))


def test_clause_limit() -> None:
    assert "more than 30" in error_for(" AND ".join(["status = Done"] * 31)).message
    compile_query(parse(" AND ".join(["status = Done"] * 30)))


def test_list_limit() -> None:
    values = ", ".join(f"v{n}" for n in range(51))
    assert "at most 50" in error_for(f"labels IN ({values})").message


# --------------------------------------------------------------------------- validation
def test_unknown_field() -> None:
    error = error_for("colour = red")
    assert error.message == "Unknown field 'colour'."
    assert error.position == 0


@pytest.mark.parametrize(
    "text",
    [
        "status ~ Done",
        "text = login",
        "project > WEB",
        "assignee > Max",
        "created IS EMPTY",
        "key ~ WEB",
    ],
)
def test_operator_not_supported_for_field(text: str) -> None:
    assert "does not support" in error_for(text).message


@pytest.mark.parametrize(
    ("text", "fragment"),
    [
        ("statusCategory = Finished", "To Do, In Progress or Done"),
        ("key = nonsense", "issue key"),
        ("storyPoints > many", "whole number"),
        ("created > yesterday", "relative one such as -7d"),
        ("assignee = nobody()", "currentUser()"),
        ("sprint = nobody()", "openSprints()"),
        ("status = currentUser()", "cannot be used"),
        ("ORDER BY colour", "Order by one of"),
    ],
)
def test_bad_values(text: str, fragment: str) -> None:
    assert fragment in error_for(text).message


# ------------------------------------------------------------------------------ ordering
@pytest.mark.parametrize(
    ("text", "sort"),
    [
        ("ORDER BY updated", "updated_at"),
        ("status = Done ORDER BY updated DESC", "-updated_at"),
        ("ORDER BY created ASC", "created_at"),
        ("ORDER BY key DESC", "-key"),
        ("ORDER BY priority", "priority"),
        ("ORDER BY status DESC", "-status"),
    ],
)
def test_order_by_maps_to_the_list_sorts(text: str, sort: str) -> None:
    assert compile_query(parse(text)).sort == sort


# ---------------------------------------------------------------------------- compilation
def test_values_are_bound_parameters_never_sql() -> None:
    hostile = "x'; DROP TABLE issues;--"
    compiled = compile_query(parse(f'status = "{hostile}" AND assignee != "Max"'))
    assert compiled.condition is not None
    assert "DROP" not in sql_of(compiled.condition)
    assert hostile.lower() in params_of(compiled.condition)["lower_1"]


def test_name_matching_is_case_insensitive() -> None:
    compiled = compile_query(parse("priority = HIGH"))
    assert compiled.condition is not None
    assert "lower(priorities.name)" in sql_of(compiled.condition)
    assert params_of(compiled.condition)["lower_1"] == ["high"]


def test_negation_keeps_rows_with_no_value() -> None:
    compiled = compile_query(parse("assignee != Max"))
    assert compiled.condition is not None
    assert "coalesce" in sql_of(compiled.condition)


def test_relative_and_absolute_dates() -> None:
    last_week = compile_query(parse("created >= -7d"), now=NOW).condition
    assert last_week is not None
    assert params_of(last_week)["created_at_1"] == datetime(2026, 12, 18, 12, 0, tzinfo=UTC)
    day = compile_query(parse("updated = 2026-12-01"), now=NOW).condition
    assert day is not None
    assert sql_of(day).count("issues.updated_at") == 2  # a half-open day range


def test_current_user_and_open_sprints() -> None:
    mine = compile_query(parse("assignee = currentUser()")).condition
    assert mine is not None
    assert "app_current_user()" in sql_of(mine)
    sprints = compile_query(
        parse("sprint IN openSprints()".replace("IN openSprints()", "= openSprints()"))
    ).condition
    assert sprints is not None
    assert params_of(sprints)["state_1"] == ["future", "active"]


def test_free_text_uses_full_text_search_and_summary_uses_like() -> None:
    text = compile_query(parse('text ~ "login bug"')).condition
    summary = compile_query(parse('summary ~ "100%_done"')).condition
    assert text is not None
    assert summary is not None
    assert "websearch_to_tsquery" in sql_of(text)
    assert params_of(summary)["summary_1"] == "%100\\%\\_done%"


def test_every_documented_field_compiles() -> None:
    queries = [
        "project IN (WEB, OPS)",
        "key IN (WEB-1, WEB-2)",
        "type = Bug AND priority IN (High, Highest) AND status NOT IN (Done)",
        'statusCategory = "In Progress"',
        "assignee IS EMPTY OR tester IS NOT EMPTY OR reporter = currentUser()",
        "labels IN (bug) AND label != ui AND labels IS EMPTY",
        "component = API OR components IS NOT EMPTY",
        'sprint = "Sprint 1" OR fixVersion = 1.0 OR fixVersion IS EMPTY',
        "parent = WEB-3 OR parent IS EMPTY",
        "storyPoints >= 3 AND storyPoints IN (1, 2) AND storyPoints IS EMPTY",
        'created > -2w AND updated <= "2026-12-01T10:30:00" AND resolved IS NOT EMPTY',
        "text ~ crash AND summary !~ typo",
    ]
    for text in queries:
        compiled = compile_query(parse(text), now=NOW)
        assert compiled.condition is not None
        assert sql_of(compiled.condition)


def test_compiled_sql_targets_postgres() -> None:
    compiled = compile_query(parse("labels = bug"))
    assert compiled.condition is not None
    assert "issue_labels" in str(compiled.condition.compile(dialect=postgresql.dialect()))
