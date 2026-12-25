"""Project components (migration 0030): CRUD, attaching to issues, filter, move, isolation."""

import uuid
from contextlib import AsyncExitStack
from typing import Any

import httpx
import pytest

from tests.integration import test_issues
from tests.integration.auth_support import flush_test_redis, superuser_sql
from tests.integration.tenancy_support import make_tenant
from tests.integration.test_issues import Ctx, activity, new_issue, patch, project_role
from tests.integration.test_key_aliases import audit_rows, relocate
from tests.integration.test_projects import create_project, send

ctx = test_issues.ctx  # re-export the fixture so pytest finds it in this module


@pytest.fixture(autouse=True)
async def _clean_rate_limits() -> None:
    await flush_test_redis()


def components_path(slug: str, key: str = "WEB") -> str:
    return f"/api/v1/orgs/{slug}/projects/{key}/components"


async def add_component(
    http: httpx.AsyncClient, slug: str, name: str, key: str = "WEB", **extra: object
) -> httpx.Response:
    return await send(http, "POST", components_path(slug, key), {"name": name, **extra})


async def make_component(ctx: Ctx, name: str, key: str = "WEB") -> str:
    created = await add_component(ctx.http, ctx.slug, name, key)
    assert created.status_code == 201, created.text
    return str(created.json()["id"])


# ------------------------------------------------------------------------------ CRUD
async def test_owner_creates_lists_edits_and_deletes(ctx: Ctx) -> None:
    created = await add_component(ctx.http, ctx.slug, "API", description="Public endpoints")
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == "API"
    assert body["description"] == "Public endpoints"
    assert body["lead"] is None
    assert body["issue_count"] == 0

    listed = await ctx.http.get(components_path(ctx.slug))
    assert [c["name"] for c in listed.json()["items"]] == ["API"]

    path = f"{components_path(ctx.slug)}/{body['id']}"
    edited = await send(ctx.http, "PATCH", path, {"name": "Public API", "description": None})
    assert edited.status_code == 200, edited.text
    assert edited.json()["name"] == "Public API"
    assert edited.json()["description"] is None

    assert (await send(ctx.http, "DELETE", path)).status_code == 204
    assert (await ctx.http.get(components_path(ctx.slug))).json()["items"] == []
    assert (await send(ctx.http, "DELETE", path)).status_code == 404

    assert await audit_rows(ctx.tenant.org_id, "project.component.created") == [
        '{"name": "API", "project": "WEB"}'
    ]
    assert len(await audit_rows(ctx.tenant.org_id, "project.component.updated")) == 1
    assert len(await audit_rows(ctx.tenant.org_id, "project.component.deleted")) == 1


async def test_names_are_unique_per_project_ignoring_case(ctx: Ctx) -> None:
    await make_component(ctx, "API")
    duplicate = await add_component(ctx.http, ctx.slug, "api")
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "component_name_taken"
    # The same name is fine in another project.
    assert (await create_project(ctx.http, ctx.slug, key="OPS")).status_code == 201
    assert (await add_component(ctx.http, ctx.slug, "API", "OPS")).status_code == 201


async def test_invalid_name_is_rejected(ctx: Ctx) -> None:
    assert (await add_component(ctx.http, ctx.slug, "   ")).status_code == 422
    assert (await add_component(ctx.http, ctx.slug, "x" * 101)).status_code == 422


async def test_project_member_can_list_but_not_manage(ctx: Ctx) -> None:
    member, _ = await project_role(ctx, "member")
    component_id = await make_component(ctx, "API")
    assert (await member.get(components_path(ctx.slug))).status_code == 200
    assert (await add_component(member, ctx.slug, "Web")).status_code == 403
    path = f"{components_path(ctx.slug)}/{component_id}"
    assert (await send(member, "PATCH", path, {"name": "Nope"})).status_code == 403
    assert (await send(member, "DELETE", path)).status_code == 403


async def test_lead_must_be_a_project_member(ctx: Ctx) -> None:
    _, member_id = await project_role(ctx, "member")
    ok = await add_component(ctx.http, ctx.slug, "API", lead_id=str(member_id))
    assert ok.status_code == 201, ok.text
    assert ok.json()["lead"]["id"] == str(member_id)
    stranger = await add_component(ctx.http, ctx.slug, "Web", lead_id=str(uuid.uuid4()))
    assert stranger.status_code == 422
    assert stranger.json()["errors"][0]["field"].endswith("lead_id")


async def test_removing_a_member_clears_them_as_lead(ctx: Ctx) -> None:
    _, member_id = await project_role(ctx, "member")
    created = await add_component(ctx.http, ctx.slug, "API", lead_id=str(member_id))
    assert created.status_code == 201
    removed = await send(ctx.http, "DELETE", f"/api/v1/orgs/{ctx.slug}/members/{member_id}")
    assert removed.status_code == 204, removed.text
    listed = await ctx.http.get(components_path(ctx.slug))
    assert listed.json()["items"][0]["lead"] is None


async def test_deleting_a_component_detaches_it_from_issues(ctx: Ctx) -> None:
    component_id = await make_component(ctx, "API")
    created = await new_issue(ctx.http, ctx, ctx.body(component_ids=[component_id]))
    assert created.json()["components"] == [{"id": component_id, "name": "API"}]
    await send(ctx.http, "DELETE", f"{components_path(ctx.slug)}/{component_id}")
    fetched = await ctx.http.get(f"/api/v1/orgs/{ctx.slug}/issues/WEB-1")
    assert fetched.json()["components"] == []


# ------------------------------------------------------------------------- on issues
async def test_create_and_edit_issue_components_with_activity(ctx: Ctx) -> None:
    api = await make_component(ctx, "API")
    web = await make_component(ctx, "Web")
    created = await new_issue(ctx.http, ctx, ctx.body(component_ids=[api]))
    assert created.status_code == 201, created.text
    assert [c["name"] for c in created.json()["components"]] == ["API"]
    assert (await ctx.http.get(components_path(ctx.slug))).json()["items"][0]["issue_count"] == 1

    edited = await patch(ctx.http, ctx.slug, "WEB-1", {"component_ids": [api, web]}, '"v1"')
    assert edited.status_code == 200, edited.text
    assert [c["name"] for c in edited.json()["components"]] == ["API", "Web"]
    assert edited.json()["version"] == 2

    cleared = await patch(ctx.http, ctx.slug, "WEB-1", {"component_ids": []}, '"v2"')
    assert cleared.json()["components"] == []

    entries = [
        a for a in await activity(uuid.UUID(created.json()["id"])) if a.field == "components"
    ]
    assert len(entries) == 2
    assert [c["name"] for c in entries[0].new_value] == ["API", "Web"]
    assert entries[1].new_value == []


async def test_unchanged_components_do_not_bump_the_version(ctx: Ctx) -> None:
    api = await make_component(ctx, "API")
    await new_issue(ctx.http, ctx, ctx.body(component_ids=[api]))
    same = await patch(ctx.http, ctx.slug, "WEB-1", {"component_ids": [api]}, '"v1"')
    assert same.status_code == 200
    assert same.json()["version"] == 1


async def test_unknown_component_is_rejected(ctx: Ctx) -> None:
    created = await new_issue(ctx.http, ctx, ctx.body(component_ids=[str(uuid.uuid4())]))
    assert created.status_code == 422
    assert created.json()["errors"][0]["field"].endswith("component_ids")
    await new_issue(ctx.http, ctx)
    edited = await patch(
        ctx.http, ctx.slug, "WEB-1", {"component_ids": [str(uuid.uuid4())]}, '"v1"'
    )
    assert edited.status_code == 422


async def test_component_of_another_project_is_rejected(ctx: Ctx) -> None:
    assert (await create_project(ctx.http, ctx.slug, key="OPS")).status_code == 201
    foreign = await make_component(ctx, "API", "OPS")
    created = await new_issue(ctx.http, ctx, ctx.body(component_ids=[foreign]))
    assert created.status_code == 422


async def test_list_filter_by_component(ctx: Ctx) -> None:
    api = await make_component(ctx, "API")
    await new_issue(ctx.http, ctx, ctx.body("Untagged"))
    await new_issue(ctx.http, ctx, ctx.body("Tagged", component_ids=[api]))
    base = f"/api/v1/orgs/{ctx.slug}/issues"
    response = await ctx.http.get(f"{base}?project=WEB&component={api}")
    assert response.status_code == 200, response.text
    assert [i["key"] for i in response.json()["items"]] == ["WEB-2"]
    assert [c["name"] for c in response.json()["items"][0]["components"]] == ["API"]


# ------------------------------------------------------------------------- relocation
async def test_relocate_maps_components_by_name_and_drops_the_rest(ctx: Ctx) -> None:
    assert (await create_project(ctx.http, ctx.slug, key="OPS")).status_code == 201
    api = await make_component(ctx, "API")
    legacy = await make_component(ctx, "Legacy")
    await make_component(ctx, "API", "OPS")  # the target has a component with the same name
    created = await new_issue(ctx.http, ctx, ctx.body(component_ids=[api, legacy]))
    assert created.status_code == 201

    moved = await relocate(ctx.http, ctx.slug, "WEB-1", "OPS")
    assert moved.status_code == 200, moved.text
    assert [c["name"] for c in moved.json()["components"]] == ["API"]
    attached = await superuser_sql(
        "SELECT p.key FROM issue_components ic JOIN components c ON c.id = ic.component_id "
        "JOIN projects p ON p.id = c.project_id WHERE ic.issue_id = :i",
        i=uuid.UUID(created.json()["id"]),
    )
    assert [r.key for r in attached] == ["OPS"]


# --------------------------------------------------------------------------- isolation
async def test_components_do_not_leak_across_organizations() -> None:
    async with AsyncExitStack() as stack:
        first = await make_tenant(stack)
        second = await make_tenant(stack)
        assert (await create_project(first.http, first.slug)).status_code == 201
        assert (await create_project(second.http, second.slug)).status_code == 201
        created = await add_component(first.http, first.slug, "API")
        assert created.status_code == 201
        component_id = created.json()["id"]

        foreign = await second.http.get(components_path(first.slug))
        assert foreign.status_code == 404
        assert (await add_component(second.http, first.slug, "X")).status_code == 404
        assert (
            await send(second.http, "DELETE", f"{components_path(first.slug)}/{component_id}")
        ).status_code == 404
        own: Any = await second.http.get(components_path(second.slug))
        assert own.json()["items"] == []
