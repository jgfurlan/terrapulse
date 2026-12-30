from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

CASSETTES_PATH = Path(__file__).resolve().parents[1] / "evals" / "recorded_responses.json"
BENCHMARK_CASES = json.loads(CASSETTES_PATH.read_text(encoding="utf-8"))["cases"]


@pytest.mark.parametrize("case", BENCHMARK_CASES, ids=[c["id"] for c in BENCHMARK_CASES])
def test_recorded_benchmark_eval_questions(api_client: TestClient, case: dict[str, object]) -> None:
    """LAF-73 terrapulse-agente (2): reference questions run in CI with recorded responses, citing IDs and logging traces."""
    res = api_client.post("/api/chat", json={"message": case["question"]})
    assert res.status_code == 200
    body = res.json()

    assert body["status"] == "ok"
    assert body["provider"] == "replay"
    assert body["trace_id"]

    tool_names = [tc["name"] for tc in body["tool_calls"]]
    assert case["expected_tool"] in tool_names

    if case["expect_citations"]:
        assert len(body["citations"]) > 0
        for citation in body["citations"]:
            assert f"[#{citation['id']}]" in body["reply"]

    trace_res = api_client.get(f"/api/traces/{body['trace_id']}")
    assert trace_res.status_code == 200
    trace = trace_res.json()
    assert trace["question"] == case["question"]
    assert trace["cited_alert_ids"] == [c["id"] for c in body["citations"]]
