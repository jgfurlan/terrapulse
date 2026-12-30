from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

CASSETTES_PATH = Path(__file__).resolve().parents[1] / "evals" / "recorded_responses.json"
BENCHMARK_CASES: list[dict[str, Any]] = json.loads(CASSETTES_PATH.read_text(encoding="utf-8"))["cases"]


@pytest.mark.parametrize("case", BENCHMARK_CASES, ids=[c["id"] for c in BENCHMARK_CASES])
def test_scripted_benchmark_eval_questions(api_client: TestClient, case: dict[str, Any]) -> None:
    """Benchmark questions execute real PostGIS tools, return exact expected alert IDs, and persist traces."""
    res = api_client.post("/api/chat", json={"message": case["question"]})
    assert res.status_code == 200
    body = res.json()

    assert body["status"] == "ok"
    assert body["provider"] == "replay"
    assert body["trace_id"]
    assert len(body["tool_calls"]) == 1
    assert body["tool_calls"][0]["status"] == "ok"
    assert body["tool_calls"][0]["result_count"] == case["expected_result_count"]

    actual_ids = [c["id"] for c in body["citations"]]
    assert actual_ids == case["expected_alert_ids"]

    if case.get("expected_state"):
        assert all(c["state"] == case["expected_state"] for c in body["citations"])
    if case.get("expected_source"):
        assert all(c["source"] == case["expected_source"] for c in body["citations"])

    trace_res = api_client.get(f"/api/traces/{body['trace_id']}")
    assert trace_res.status_code == 200
    trace = trace_res.json()
    assert trace["question"] == case["question"]
    assert trace["cited_alert_ids"] == case["expected_alert_ids"]


def test_replay_mode_refuses_unscripted_freeform_question(api_client: TestClient) -> None:
    """Offline replay mode does not apply keyword heuristics to free-form prompts like 'close to Manaus'."""
    res = api_client.post("/api/chat", json={"message": "Show alerts close to Manaus, I am checking"})
    assert res.status_code == 200
    body = res.json()

    assert body["status"] == "ok"
    assert body["tool_calls"] == []
    assert body["citations"] == []
    assert "LLM_PROVIDER=anthropic" in body["reply"]
