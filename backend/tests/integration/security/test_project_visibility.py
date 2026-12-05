"""``app_visible_project_ids()`` (migration 0028) must mean exactly what the per-row
``app_can_view_project`` meant: the policies now test set membership, so any difference would
be a visibility change. Checked for every kind of caller against every project, plus the
policy wiring and the function's grants."""

import uuid

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from tests.integration.auth_support import superuser_sql
from tests.integration.tenancy_support import Tenant, add_member, bound
from tests.integration.test_projects import create_project

POLICIES = {
    "issues": "issues_select",
    "labels": "labels_select",
    "sprints": "sprints_select",
    "versions": "versions_select",
    "project_settings": "project_settings_select",
}


async def _user(label: str) -> uuid.UUID:
    user_id = uuid.uuid4()
    await superuser_sql(
        "INSERT INTO users (id, email, display_name, password_hash) VALUES (:u, :e, :n, 'x')",
        u=user_id,
        e=f"{label}-{user_id.hex[:10]}@example.com",
        n=label,
    )
    return user_id


async def _project_id(org_id: uuid.UUID, key: str) -> uuid.UUID:
    rows = await superuser_sql(
        "SELECT id FROM projects WHERE org_id = :o AND key = :k", o=org_id, k=key
    )
    return uuid.UUID(str(rows[0].id))


async def test_visible_set_equals_the_per_project_rule_for_every_caller(
    two_tenants: tuple[Tenant, Tenant], rw_engine: AsyncEngine
) -> None:
    a, b = two_tenants
    org = a.org_id
    for key in ("ONE", "TWO", "THREE"):
        assert (await create_project(a.http, a.slug, key=key)).status_code == 201
    one = await _project_id(org, "ONE")
    two = await _project_id(org, "TWO")
    three = await _project_id(org, "THREE")
    await superuser_sql("UPDATE projects SET archived_at = now() WHERE id = :p", p=three)

    callers: dict[str, uuid.UUID | None] = {"owner": a.user_id, "other_org_owner": b.user_id}
    for role in ("admin", "member"):
        callers[f"org_{role}"] = user = await _user(f"org-{role}")
        await add_member(org, user, role)
    for role in ("admin", "member", "viewer"):
        callers[f"project_{role}"] = user = await _user(f"project-{role}")
        await add_member(org, user, "member")
        await superuser_sql(
            "INSERT INTO project_memberships (org_id, project_id, user_id, role) "
            "VALUES (:o, :p, :u, :r)",
            o=org,
            p=one,
            u=user,
            r=role,
        )
    callers["removed_project_member"] = removed = await _user("removed")
    await add_member(org, removed, "member")
    await superuser_sql(
        "INSERT INTO project_memberships (org_id, project_id, user_id, role) "
        "VALUES (:o, :p, :u, 'admin')",
        o=org,
        p=two,
        u=removed,
    )
    await superuser_sql(
        "UPDATE org_memberships SET removed_at = now() WHERE org_id = :o AND user_id = :u",
        o=org,
        u=removed,
    )
    callers["not_in_org"] = await _user("outsider")
    callers["unknown_user"] = uuid.uuid4()

    # The expected answer for each caller, stated independently of both functions, so the test
    # also fails if the old and new rule were ever wrong in the same way.
    everything = {one, two, three}  # org owners and admins see every project, archived ones too
    expected: dict[str, set[uuid.UUID]] = {
        "owner": everything,
        "org_admin": everything,
        "org_member": set(),  # an org member sees only projects they belong to
        "project_admin": {one},
        "project_member": {one},
        "project_viewer": {one},
        "removed_project_member": set(),  # project row remains, org membership is removed
        "other_org_owner": set(),
        "not_in_org": set(),
        "unknown_user": set(),
    }
    assert set(expected) == set(callers)

    for name, user_id in callers.items():
        async with bound(rw_engine, org_id=org, user_id=user_id) as session:
            old = {
                p
                for p in (one, two, three)
                if (
                    await session.execute(text("SELECT app_can_view_project(:p)"), {"p": p})
                ).scalar_one()
            }
            new_rows = await session.execute(text("SELECT app_visible_project_ids()"))
            new = {uuid.UUID(str(r[0])) for r in new_rows}
        assert old == expected[name], f"old rule, {name}"
        assert new == expected[name], f"new rule, {name}"


async def test_visible_set_is_empty_without_a_bound_org_and_never_lists_other_orgs(
    two_tenants: tuple[Tenant, Tenant], rw_engine: AsyncEngine
) -> None:
    a, b = two_tenants
    assert (await create_project(a.http, a.slug, key="AAA")).status_code == 201
    assert (await create_project(b.http, b.slug, key="BBB")).status_code == 201
    mine = await _project_id(a.org_id, "AAA")
    theirs = await _project_id(b.org_id, "BBB")
    sql = "SELECT app_visible_project_ids()"
    async with bound(rw_engine, org_id=None, user_id=a.user_id) as session:
        assert list((await session.execute(text(sql))).all()) == []
    async with bound(rw_engine, org_id=a.org_id, user_id=a.user_id) as session:
        ids = {uuid.UUID(str(r[0])) for r in await session.execute(text(sql))}
    assert mine in ids
    assert theirs not in ids
    # Binding another org's id as this user finds nothing (not a member there).
    async with bound(rw_engine, org_id=b.org_id, user_id=a.user_id) as session:
        assert list((await session.execute(text(sql))).all()) == []


async def test_select_policies_use_the_set_and_the_function_is_not_public(
    rw_engine: AsyncEngine,
) -> None:
    rows = await superuser_sql(
        "SELECT tablename, policyname, qual FROM pg_policies WHERE policyname = ANY(:n)",
        n=list(POLICIES.values()),
    )
    assert {r.tablename: r.policyname for r in rows} == POLICIES
    for row in rows:
        assert "app_visible_project_ids" in row.qual, row.policyname
        assert "app_can_view_project" not in row.qual, row.policyname
    grants = await superuser_sql(
        "SELECT has_function_privilege('app_rw', 'app_visible_project_ids()', 'EXECUTE') AS rw, "
        "has_function_privilege('public', 'app_visible_project_ids()', 'EXECUTE') AS pub"
    )
    assert grants[0].rw is True
    assert grants[0].pub is False
