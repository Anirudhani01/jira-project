"""Migration 0029 rewrote the SELECT policies of priorities, issue_types, workflow_statuses and
projects from ``app_is_org_member(org_id)`` (per row) to
``(SELECT app_is_org_member(app_current_org()))`` (once per query). These tests prove the two
expressions select exactly the same rows for every kind of caller and tenant context, that
``app_rw`` sees exactly the expected rows through the live policies (including across tenants),
and that the policies and grants are wired as intended."""

import uuid
from collections.abc import Iterable

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from tests.integration.auth_support import superuser_sql
from tests.integration.tenancy_support import Tenant, add_member, bound
from tests.integration.test_projects import create_project

TABLES = ("priorities", "issue_types", "workflow_statuses", "projects")
OLD = "org_id = app_current_org() AND app_is_org_member(org_id)"
NEW = "org_id = app_current_org() AND (SELECT app_is_org_member(app_current_org()))"


async def _user(label: str) -> uuid.UUID:
    user_id = uuid.uuid4()
    await superuser_sql(
        "INSERT INTO users (id, email, display_name, password_hash) VALUES (:u, :e, :n, 'x')",
        u=user_id,
        e=f"{label}-{user_id.hex[:10]}@example.com",
        n=label,
    )
    return user_id


async def _ids(sql: str, **params: object) -> set[uuid.UUID]:
    return {uuid.UUID(str(r[0])) for r in await superuser_sql(sql, **params)}


async def _scenario(
    a: Tenant, b: Tenant
) -> tuple[
    list[tuple[str, uuid.UUID | None, uuid.UUID | None, str]], dict[str, dict[str, set[uuid.UUID]]]
]:
    """Callers in tenant A (every role), plus outsiders, and the rows each table holds per org.

    Returns (cases, rows): each case is (name, bound org, bound user, whose rows it should see:
    "a", "b" or "none"); rows[table]["a" | "b"] are that org's row ids.
    """
    assert (await create_project(a.http, a.slug, key="ALPHA")).status_code == 201
    assert (await create_project(b.http, b.slug, key="BRAVO")).status_code == 201
    project_a = next(iter(await _ids("SELECT id FROM projects WHERE org_id = :o", o=a.org_id)))

    users: dict[str, uuid.UUID] = {}
    for role in ("admin", "member"):
        users[f"org_{role}"] = await _user(f"org-{role}")
        await add_member(a.org_id, users[f"org_{role}"], role)
    for role in ("admin", "member", "viewer"):
        users[f"project_{role}"] = await _user(f"project-{role}")
        await add_member(a.org_id, users[f"project_{role}"], "member")
        await superuser_sql(
            "INSERT INTO project_memberships (org_id, project_id, user_id, role) "
            "VALUES (:o, :p, :u, :r)",
            o=a.org_id,
            p=project_a,
            u=users[f"project_{role}"],
            r=role,
        )
    users["removed_member"] = await _user("removed")
    await add_member(a.org_id, users["removed_member"], "member")
    await superuser_sql(
        "UPDATE org_memberships SET removed_at = now() WHERE org_id = :o AND user_id = :u",
        o=a.org_id,
        u=users["removed_member"],
    )
    users["outsider"] = await _user("outsider")

    members_of_a = ["org_admin", "org_member", "project_admin", "project_member", "project_viewer"]
    cases: list[tuple[str, uuid.UUID | None, uuid.UUID | None, str]] = [
        ("owner", a.org_id, a.user_id, "a"),
        *((name, a.org_id, users[name], "a") for name in members_of_a),
        ("removed_member", a.org_id, users["removed_member"], "none"),
        ("outsider", a.org_id, users["outsider"], "none"),
        ("unknown_user", a.org_id, uuid.uuid4(), "none"),
        ("other_org_owner_bound_to_a", a.org_id, b.user_id, "none"),
        ("other_org_owner_bound_to_own_org", b.org_id, b.user_id, "b"),
        ("owner_with_missing_org_context", None, a.user_id, "none"),
        ("owner_with_missing_user_context", a.org_id, None, "none"),
        ("owner_bound_to_other_org", b.org_id, a.user_id, "none"),
        ("member_bound_to_other_org", b.org_id, users["org_member"], "none"),
    ]
    rows = {
        table: {
            "a": await _ids(f"SELECT id FROM {table} WHERE org_id = :o", o=a.org_id),  # noqa: S608
            "b": await _ids(f"SELECT id FROM {table} WHERE org_id = :o", o=b.org_id),  # noqa: S608
        }
        for table in TABLES
    }
    for table in TABLES:  # every table has rows in both orgs, so the checks are not vacuous
        assert rows[table]["a"], table
        assert rows[table]["b"], table
    return cases, rows


def _expected(rows: dict[str, set[uuid.UUID]], sees: str) -> set[uuid.UUID]:
    return set() if sees == "none" else rows[sees]


async def _evaluate(
    engine: AsyncEngine, sql: str, org: uuid.UUID | None, user: uuid.UUID | None
) -> set[uuid.UUID]:
    async with bound(engine, org_id=org, user_id=user) as session:
        result: Iterable[tuple[object, ...]] = await session.execute(text(sql))
        return {uuid.UUID(str(r[0])) for r in result}


async def test_old_and_new_expressions_select_the_same_rows_for_every_caller(
    two_tenants: tuple[Tenant, Tenant], superuser_engine: AsyncEngine
) -> None:
    """Both predicates evaluated side by side, as the superuser (no RLS), over both orgs' rows."""
    a, b = two_tenants
    cases, rows = await _scenario(a, b)
    for table in TABLES:
        old_sql = f"SELECT id FROM {table} WHERE {OLD}"  # noqa: S608 (constants only)
        new_sql = f"SELECT id FROM {table} WHERE {NEW}"  # noqa: S608 (constants only)
        for name, org, user, sees in cases:
            old = await _evaluate(superuser_engine, old_sql, org, user)
            new = await _evaluate(superuser_engine, new_sql, org, user)
            expected = _expected(rows[table], sees)
            assert old == expected, f"old expression, {table}, {name}"
            assert new == expected, f"new expression, {table}, {name}"


async def test_app_rw_sees_exactly_the_expected_rows_through_the_policies(
    two_tenants: tuple[Tenant, Tenant], rw_engine: AsyncEngine
) -> None:
    """The live policies (after 0029), as the application role: tenant isolation holds."""
    a, b = two_tenants
    cases, rows = await _scenario(a, b)
    for table in TABLES:
        for name, org, user, sees in cases:
            visible = await _evaluate(rw_engine, f"SELECT id FROM {table}", org, user)  # noqa: S608
            assert visible == _expected(rows[table], sees), f"{table}, {name}"


async def test_lookup_policies_check_membership_once_per_query() -> None:
    policies = await superuser_sql(
        "SELECT tablename, policyname, cmd, roles::text[] AS roles, qual, with_check "
        "FROM pg_policies WHERE tablename = ANY(:t) AND policyname = tablename || '_select'",
        t=list(TABLES),
    )
    assert {p.tablename for p in policies} == set(TABLES)
    for p in policies:
        assert p.cmd == "SELECT", p.policyname
        assert p.roles == ["app_rw"], p.policyname
        assert p.with_check is None, p.policyname
        assert "app_current_org()" in p.qual, p.policyname
        assert "SELECT app_is_org_member(app_current_org())" in p.qual, p.policyname
        assert "app_is_org_member(org_id)" not in p.qual, p.policyname


async def test_membership_helpers_keep_their_grants() -> None:
    rows = await superuser_sql(
        "SELECT f, has_function_privilege('app_rw', f, 'EXECUTE') AS rw, "
        "has_function_privilege('public', f, 'EXECUTE') AS pub "
        "FROM unnest(ARRAY['app_is_org_member(uuid)', 'app_current_org()']) AS f"
    )
    by_name = {r.f: r for r in rows}
    assert by_name["app_is_org_member(uuid)"].rw is True
    assert by_name["app_is_org_member(uuid)"].pub is False
    assert by_name["app_current_org()"].rw is True
