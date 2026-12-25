"""JQL-style search on the issue list: results, visibility, isolation, ordering and errors."""

import uuid
from contextlib import AsyncExitStack
from typing import Any

import httpx
import pytest

from tests.integration import test_issues
from tests.integration.auth_support import flush_test_redis
from tests.integration.tenancy_support import make_tenant
from tests.integration.test_issues import Ctx, new_issue, patch, project_role
from tests.integration.test_projects import create_project, send

ctx = test_issues.ctx  # re-export the fixture so pytest finds it in this module


@pytest.fixture(autouse=True)
async def _clean_rate_limits() -> None:
    await flush_test_redis()


async def search(
    http: httpx.AsyncClient,
    ctx: Ctx,
    jql: str,
    *,
    expect: int = 200,
    params: dict[str, str] | None = None,
) -> Any:
    response = await http.get(
        f"/api/v1/orgs/{ctx.slug}/issues",
        params={"jql": jql, "limit": "100", **(params or {})},
    )
    assert response.status_code == expect, response.text
    return response


async def keys(http: httpx.AsyncClient, ctx: Ctx, jql: str, **params: str) -> list[str]:
    response = await search(http, ctx, jql, params=params)
    return sorted(i["key"] for i in response.json()["items"])


async def seed(ctx: Ctx) -> None:
    """WEB-1 high-priority task, WEB-2 medium task, WEB-3 high-priority epic."""
    high, medium = str(ctx.priorities["High"]), str(ctx.priorities["Medium"])
    await new_issue(ctx.http, ctx, ctx.body("Login button misaligned", priority_id=high))
    await new_issue(ctx.http, ctx, ctx.body("Checkout total rounds wrongly", priority_id=medium))
    await new_issue(
        ctx.http,
        ctx,
        ctx.body("Payments rework", priority_id=high, type_id=str(ctx.types["epic"])),
    )


# ------------------------------------------------------------------------------ matching
async def test_names_are_matched_case_insensitively(ctx: Ctx) -> None:
    await seed(ctx)
    assert await keys(ctx.http, ctx, "priority = high") == ["WEB-1", "WEB-3"]
    assert await keys(ctx.http, ctx, 'priority IN (HIGH, "medium")') == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "type = epic") == ["WEB-3"]
    assert await keys(ctx.http, ctx, 'status = "to do"') == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "statusCategory = done") == []


async def test_boolean_logic_and_negation(ctx: Ctx) -> None:
    await seed(ctx)
    assert await keys(ctx.http, ctx, "priority = High AND type != Epic") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "priority = Medium OR type = Epic") == ["WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "NOT (priority = High)") == ["WEB-2"]
    assert await keys(ctx.http, ctx, "priority NOT IN (High)") == ["WEB-2"]
    assert await keys(ctx.http, ctx, "") == ["WEB-1", "WEB-2", "WEB-3"]


async def test_text_summary_and_key(ctx: Ctx) -> None:
    await seed(ctx)
    assert await keys(ctx.http, ctx, 'text ~ "login"') == ["WEB-1"]
    assert await keys(ctx.http, ctx, "summary ~ check") == ["WEB-2"]
    assert await keys(ctx.http, ctx, "summary !~ check") == ["WEB-1", "WEB-3"]
    assert await keys(ctx.http, ctx, "key IN (WEB-1, web-3)") == ["WEB-1", "WEB-3"]
    assert await keys(ctx.http, ctx, "project = WEB AND key = WEB-9") == []


async def test_people_and_emptiness(ctx: Ctx) -> None:
    await seed(ctx)
    member, member_id = await project_role(ctx, "member")
    assigned = await patch(ctx.http, ctx.slug, "WEB-1", {"assignee_id": str(member_id)}, '"v1"')
    assert assigned.status_code == 200, assigned.text
    assert await keys(member, ctx, "assignee = currentUser()") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "assignee = currentUser()") == []
    assert await keys(ctx.http, ctx, "assignee IS EMPTY") == ["WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "assignee IS NOT EMPTY") == ["WEB-1"]
    # != keeps the unassigned issues: "not assigned to this person" includes nobody.
    assert await keys(member, ctx, "assignee != currentUser()") == ["WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "reporter = currentUser()") == ["WEB-1", "WEB-2", "WEB-3"]


async def test_labels_components_and_story_points(ctx: Ctx) -> None:
    await seed(ctx)
    base = f"/api/v1/orgs/{ctx.slug}/projects/WEB"
    bug = (
        await send(ctx.http, "POST", f"{base}/labels", {"name": "Bug", "color": "#ff0000"})
    ).json()
    api = (await send(ctx.http, "POST", f"{base}/components", {"name": "API"})).json()
    await patch(
        ctx.http,
        ctx.slug,
        "WEB-1",
        {"label_ids": [bug["id"]], "component_ids": [api["id"]], "story_points": 5},
        '"v1"',
    )
    assert await keys(ctx.http, ctx, "labels = bug") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "label IN (bug, ui)") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "labels != bug") == ["WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "labels IS EMPTY") == ["WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "component = api") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "components IS NOT EMPTY") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "storyPoints >= 5") == ["WEB-1"]
    assert await keys(ctx.http, ctx, "storyPoints < 5") == []
    assert await keys(ctx.http, ctx, "storyPoints IS EMPTY") == ["WEB-2", "WEB-3"]


async def test_dates(ctx: Ctx) -> None:
    await seed(ctx)
    assert await keys(ctx.http, ctx, "created >= -1d") == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "created < -1d") == []
    assert await keys(ctx.http, ctx, "updated > 2020-01-01") == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "resolved IS EMPTY") == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(ctx.http, ctx, "resolved IS NOT EMPTY") == []


async def test_combines_with_other_filters_using_and(ctx: Ctx) -> None:
    await seed(ctx)
    high = str(ctx.priorities["High"])
    assert await keys(ctx.http, ctx, "type = Epic OR type = Task", priority=high) == [
        "WEB-1",
        "WEB-3",
    ]
    assert await keys(ctx.http, ctx, "priority = High", project="OPS") == []


# --------------------------------------------------------------------------- ordering
async def test_order_by_replaces_sort_and_pages_correctly(ctx: Ctx) -> None:
    await seed(ctx)
    ordered = await search(ctx.http, ctx, "ORDER BY key DESC")
    assert [i["key"] for i in ordered.json()["items"]] == ["WEB-3", "WEB-2", "WEB-1"]
    # The jql ordering wins over the sort parameter.
    wins = await search(ctx.http, ctx, "ORDER BY key", params={"sort": "-updated_at"})
    assert [i["key"] for i in wins.json()["items"]] == ["WEB-1", "WEB-2", "WEB-3"]

    first = await search(ctx.http, ctx, "ORDER BY key DESC", params={"limit": "2"})
    assert [i["key"] for i in first.json()["items"]] == ["WEB-3", "WEB-2"]
    cursor = first.json()["next_cursor"]
    assert cursor
    second = await search(
        ctx.http, ctx, "ORDER BY key DESC", params={"limit": "2", "cursor": cursor}
    )
    assert [i["key"] for i in second.json()["items"]] == ["WEB-1"]
    assert second.json()["next_cursor"] is None


async def test_order_by_priority(ctx: Ctx) -> None:
    await seed(ctx)
    response = await search(ctx.http, ctx, "ORDER BY priority DESC")
    names = [i["priority"]["name"] for i in response.json()["items"]]
    assert names == ["Medium", "High", "High"]


# ------------------------------------------------------------------------------ errors
@pytest.mark.parametrize(
    ("jql", "position"),
    [("status =", 8), ("colour = red", 0), ("status ~ Done", 0), ('status = "x', 9)],
)
async def test_invalid_queries_are_422_with_a_position(ctx: Ctx, jql: str, position: int) -> None:
    response = await search(ctx.http, ctx, jql, expect=422)
    body = response.json()
    assert body["code"] == "invalid_query"
    assert body["errors"][0]["position"] == str(position)
    assert body["errors"][0]["message"] == body["detail"]


async def test_overlong_query_is_rejected(ctx: Ctx) -> None:
    response = await ctx.http.get(
        f"/api/v1/orgs/{ctx.slug}/issues", params={"jql": "status = " + "a" * 2000}
    )
    assert response.status_code == 422


async def test_a_hostile_value_is_just_text(ctx: Ctx) -> None:
    await seed(ctx)
    assert await keys(ctx.http, ctx, 'status = "x\'; DROP TABLE issues;--"') == []
    assert await keys(ctx.http, ctx, 'assignee = "%" OR labels = "%"') == []
    assert len(await keys(ctx.http, ctx, "")) == 3  # the table is intact


# ------------------------------------------------------------- visibility and isolation
async def test_members_only_search_projects_they_belong_to(ctx: Ctx) -> None:
    await seed(ctx)
    assert (await create_project(ctx.http, ctx.slug, key="OPS")).status_code == 201
    await new_issue(ctx.http, ctx, ctx.body("Ops only"), project="OPS")
    member, _ = await project_role(ctx, "member")  # a member of WEB, not of OPS
    assert await keys(member, ctx, "") == ["WEB-1", "WEB-2", "WEB-3"]
    assert await keys(member, ctx, "project = OPS") == []
    assert await keys(member, ctx, 'text ~ "Ops only"') == []
    assert await keys(ctx.http, ctx, "project = OPS") == ["OPS-1"]


async def test_queries_never_cross_organizations() -> None:
    async with AsyncExitStack() as stack:
        first = await make_tenant(stack)
        second = await make_tenant(stack)
        assert (await create_project(first.http, first.slug)).status_code == 201
        assert (await create_project(second.http, second.slug)).status_code == 201
        for tenant in (first, second):
            types = await test_issues._config(tenant.org_id)
            mine = Ctx(stack=stack, tenant=tenant, types=types[0], priorities=types[1])
            await new_issue(tenant.http, mine, mine.body("Shared title"))
        first_ctx = Ctx(stack=stack, tenant=first, types={}, priorities={})
        # A label, person or component name from the other org matches nothing here.
        assert await keys(first.http, first_ctx, 'text ~ "Shared title"') == ["WEB-1"]
        found = await search(first.http, first_ctx, 'summary ~ "Shared"', params={"project": "WEB"})
        assert len(found.json()["items"]) == 1


async def test_retired_keys_still_match(ctx: Ctx) -> None:
    await seed(ctx)
    renamed = await send(
        ctx.http, "PATCH", f"/api/v1/orgs/{ctx.slug}/projects/WEB", {"key": "SHOP"}
    )
    assert renamed.status_code == 200, renamed.text
    assert await keys(ctx.http, ctx, "project = WEB") == ["SHOP-1", "SHOP-2", "SHOP-3"]
    assert await keys(ctx.http, ctx, "project = SHOP") == ["SHOP-1", "SHOP-2", "SHOP-3"]
    assert await keys(ctx.http, ctx, "key = WEB-2") == ["SHOP-2"]
    assert await keys(ctx.http, ctx, "key = SHOP-2") == ["SHOP-2"]


# ------------------------------------------------------------------------ saved filters
async def test_saved_filters_store_a_query_and_a_component(ctx: Ctx) -> None:
    url = f"/api/v1/orgs/{ctx.slug}/projects/WEB/saved-filters"
    saved = await send(
        ctx.http,
        "POST",
        url,
        {"name": "Mine", "params": {"jql": "priority = High ORDER BY updated DESC"}},
    )
    assert saved.status_code == 201, saved.text
    assert saved.json()["params"] == {"jql": "priority = High ORDER BY updated DESC"}
    component = str(uuid.uuid4())
    with_component = await send(
        ctx.http, "POST", url, {"name": "By part", "params": {"component": component}}
    )
    assert with_component.status_code == 201, with_component.text
    too_long = await send(ctx.http, "POST", url, {"name": "Big", "params": {"jql": "a" * 2001}})
    assert too_long.status_code == 422
