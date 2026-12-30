from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

import httpx

from config import Settings
from tools import TOOL_DEFINITIONS


@dataclass(frozen=True)
class LLMToolCall:
    id: str
    name: str
    arguments: dict[str, Any]


@dataclass(frozen=True)
class LLMResponse:
    text: str
    tool_calls: list[LLMToolCall]
    stop_reason: str


class LLMClient(Protocol):
    provider: str
    model: str

    def complete(
        self,
        system_prompt: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> LLMResponse: ...


class AnthropicLLMClient:
    provider = "anthropic"

    def __init__(self, api_key: str, model: str) -> None:
        if not api_key:
            raise RuntimeError(
                "ANTHROPIC_API_KEY is not configured. Set ANTHROPIC_API_KEY in backend/.env "
                "or switch LLM_PROVIDER=ollama or LLM_PROVIDER=replay."
            )
        import anthropic

        self._client = anthropic.Anthropic(api_key=api_key)
        self.model = model

    def complete(
        self,
        system_prompt: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> LLMResponse:
        anthropic_messages: list[dict[str, Any]] = []
        for msg in messages:
            role = msg["role"]
            if role == "user":
                anthropic_messages.append({"role": "user", "content": msg["content"]})
            elif role == "assistant":
                blocks: list[dict[str, Any]] = []
                if msg.get("content"):
                    blocks.append({"type": "text", "text": msg["content"]})
                for tc in msg.get("tool_calls", []):
                    blocks.append(
                        {
                            "type": "tool_use",
                            "id": tc["id"],
                            "name": tc["name"],
                            "input": tc["arguments"],
                        }
                    )
                anthropic_messages.append({"role": "assistant", "content": blocks})
            elif role == "tool":
                anthropic_messages.append(
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "tool_result",
                                "tool_use_id": msg["tool_call_id"],
                                "content": json.dumps(msg["result"], default=str),
                            }
                        ],
                    }
                )

        response = self._client.messages.create(
            model=self.model,
            max_tokens=1024,
            system=system_prompt,
            tools=tools,  # type: ignore[arg-type]
            messages=anthropic_messages,  # type: ignore[arg-type]
        )

        text_parts: list[str] = []
        tool_calls: list[LLMToolCall] = []
        for block in response.content:
            if block.type == "text":
                text_parts.append(block.text)
            elif block.type == "tool_use":
                tool_calls.append(
                    LLMToolCall(
                        id=str(block.id),
                        name=str(block.name),
                        arguments=dict(block.input) if isinstance(block.input, dict) else {},
                    )
                )

        return LLMResponse(
            text="\n".join(text_parts).strip(),
            tool_calls=tool_calls,
            stop_reason=str(response.stop_reason or "end_turn"),
        )


class OllamaLLMClient:
    provider = "ollama"

    def __init__(self, base_url: str, model: str) -> None:
        self._base_url = base_url.rstrip("/")
        self.model = model

    def complete(
        self,
        system_prompt: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> LLMResponse:
        ollama_messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
        for msg in messages:
            if msg["role"] == "tool":
                ollama_messages.append(
                    {
                        "role": "tool",
                        "content": json.dumps(msg["result"], default=str),
                    }
                )
            elif msg["role"] == "assistant":
                entry: dict[str, Any] = {"role": "assistant", "content": msg.get("content", "")}
                if msg.get("tool_calls"):
                    entry["tool_calls"] = [
                        {"function": {"name": tc["name"], "arguments": tc["arguments"]}}
                        for tc in msg["tool_calls"]
                    ]
                ollama_messages.append(entry)
            else:
                ollama_messages.append({"role": msg["role"], "content": msg["content"]})

        ollama_tools = [
            {
                "type": "function",
                "function": {
                    "name": t["name"],
                    "description": t["description"],
                    "parameters": t["input_schema"],
                },
            }
            for t in tools
        ]

        res = httpx.post(
            f"{self._base_url}/api/chat",
            json={
                "model": self.model,
                "messages": ollama_messages,
                "tools": ollama_tools,
                "stream": False,
            },
            timeout=60.0,
        )
        res.raise_for_status()
        payload = res.json()
        message = payload.get("message") or {}
        raw_calls = message.get("tool_calls") or []
        tool_calls = [
            LLMToolCall(
                id=f"ollama-call-{idx + 1}",
                name=str(tc.get("function", {}).get("name", "")),
                arguments=dict(tc.get("function", {}).get("arguments") or {}),
            )
            for idx, tc in enumerate(raw_calls)
        ]
        return LLMResponse(
            text=str(message.get("content") or "").strip(),
            tool_calls=tool_calls,
            stop_reason="tool_use" if tool_calls else "stop",
        )


DEFAULT_CASSETTES_PATH = Path(__file__).resolve().parent / "evals" / "recorded_responses.json"


class ReplayLLMClient:
    """Deterministic cassette client for CI benchmark evals and offline demos.

    Replays recorded tool-call plans so the real PostGIS tools still execute live,
    then formats grounded responses citing the actual alert IDs returned by PostGIS.
    """

    provider = "replay"
    model = "recorded-cassette-v1"

    def __init__(self, cassettes_path: Path | None = None) -> None:
        path = cassettes_path or DEFAULT_CASSETTES_PATH
        self._cassettes: list[dict[str, Any]] = []
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            self._cassettes = list(data.get("cases", []))

    def _match_cassette(self, question: str) -> dict[str, Any] | None:
        normalized = question.strip().lower()
        for case in self._cassettes:
            if str(case.get("question", "")).strip().lower() == normalized:
                return case
        return None

    def _infer_tool_calls(self, question: str) -> list[LLMToolCall]:
        lower = question.lower()
        state_match = re.search(r"\b(am|pa|mt|ro|ma|ms|mg|to)\b", lower)
        state = state_match.group(1).upper() if state_match else None
        source = "PRODES" if "prodes" in lower else ("DETER" if "deter" in lower else None)

        id_match = re.search(r"(?:alert|alerta)\s*#?(\d+)", lower)
        if id_match:
            return [
                LLMToolCall(
                    id="replay-1",
                    name="get_alert_by_id",
                    arguments={"alert_id": int(id_match.group(1))},
                )
            ]

        if "ndvi" in lower and "alert" not in lower and "deter" not in lower and "prodes" not in lower:
            return [LLMToolCall(id="replay-1", name="get_biome_areas", arguments={})]

        if "summary" in lower or "resumo" in lower or "total" in lower or "compare" in lower:
            args: dict[str, Any] = {}
            if state:
                args["state"] = state
            if source:
                args["source"] = source
            return [LLMToolCall(id="replay-1", name="summarize_alerts_by_area", arguments=args)]

        search_args: dict[str, Any] = {"limit": 5}
        if state:
            search_args["state"] = state
        if source:
            search_args["source"] = source
        if "critical" in lower or "crítico" in lower or "critico" in lower:
            search_args["severity"] = "Critical"
        return [LLMToolCall(id="replay-1", name="search_alerts", arguments=search_args)]

    def complete(
        self,
        system_prompt: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> LLMResponse:
        del system_prompt, tools
        user_question = next((str(m["content"]) for m in messages if m["role"] == "user"), "")
        tool_results = [m["result"] for m in messages if m["role"] == "tool"]

        if not tool_results:
            cassette = self._match_cassette(user_question)
            if cassette:
                calls = [
                    LLMToolCall(
                        id=f"cassette-{idx + 1}",
                        name=str(tc["name"]),
                        arguments=dict(tc.get("arguments") or {}),
                    )
                    for idx, tc in enumerate(cassette.get("tool_calls", []))
                ]
                return LLMResponse(text="", tool_calls=calls, stop_reason="tool_use")
            return LLMResponse(
                text="", tool_calls=self._infer_tool_calls(user_question), stop_reason="tool_use"
            )

        lines: list[str] = []
        for result in tool_results:
            if "alerts" in result:
                alerts = result["alerts"]
                if not alerts:
                    lines.append("No matching INPE alerts were found for the requested filters.")
                else:
                    lines.append(f"Found {len(alerts)} INPE alerts from PostGIS:")
                    for a in alerts[:5]:
                        loc = f"{a['municipality']}, {a['state']}" if a.get("municipality") else a["state"]
                        lines.append(
                            f"- [#{a['id']}] {a['source']} ({a['classname']}, {a['severity']}) in {loc}: "
                            f"{a['area_km2']:.3f} km² on {a['view_date']}."
                        )
            elif "groups" in result:
                groups = result["groups"]
                top_alerts = result.get("top_alerts", [])
                if not groups:
                    lines.append("No INPE alert summary records matched the requested filters.")
                else:
                    total_count = sum(g["alert_count"] for g in groups)
                    total_km2 = sum(g["total_area_km2"] for g in groups)
                    lines.append(
                        f"Summary across {len(groups)} state/source groups: "
                        f"{total_count} alerts totaling {total_km2:.3f} km²."
                    )
                    for a in top_alerts[:3]:
                        lines.append(
                            f"- Top alert [#{a['id']}] ({a['source']}, {a['state']}): "
                            f"{a['area_km2']:.3f} km² ({a['classname']}, {a['view_date']})."
                        )
            elif "alert" in result:
                a = result["alert"]
                if not a:
                    lines.append("The requested alert ID does not exist in PostGIS.")
                else:
                    loc = f"{a['municipality']}, {a['state']}" if a.get("municipality") else a["state"]
                    lines.append(
                        f"Alert [#{a['id']}] is an INPE {a['source']} {a['classname']} record "
                        f"({a['severity']}) in {loc}, covering {a['area_km2']:.3f} km² "
                        f"observed on {a['view_date']} via {a.get('satellite') or 'INPE'}."
                    )
            elif "areas" in result:
                areas = result["areas"]
                summary = ", ".join(f"{a['region_code']} ({a['ndvi_value']:.2f})" for a in areas)
                lines.append(f"Monitored regional NDVI values: {summary}.")

        return LLMResponse(text="\n".join(lines), tool_calls=[], stop_reason="end_turn")


def build_llm_client(settings: Settings) -> LLMClient:
    if settings.llm_provider == "anthropic":
        return AnthropicLLMClient(
            api_key=settings.anthropic_api_key or "",
            model=settings.anthropic_model,
        )
    if settings.llm_provider == "ollama":
        return OllamaLLMClient(
            base_url=settings.ollama_base_url,
            model=settings.ollama_model,
        )
    return ReplayLLMClient()


__all__ = [
    "AnthropicLLMClient",
    "LLMClient",
    "LLMResponse",
    "LLMToolCall",
    "OllamaLLMClient",
    "ReplayLLMClient",
    "TOOL_DEFINITIONS",
    "build_llm_client",
]
