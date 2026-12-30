from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

import httpx

from config import Settings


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
    raw_content: list[Any] = field(default_factory=list)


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
                # Pass unmodified response.content blocks back so thinking blocks stay intact.
                if msg.get("raw_content"):
                    anthropic_messages.append({"role": "assistant", "content": msg["raw_content"]})
                else:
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
            max_tokens=4096,
            system=system_prompt,
            tools=tools,  # type: ignore[arg-type]
            messages=anthropic_messages,  # type: ignore[arg-type]
        )

        text_parts: list[str] = []
        tool_calls: list[LLMToolCall] = []
        raw_content = list(response.content)
        for block in raw_content:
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
            raw_content=raw_content,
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

INPE_CLASS_LABELS: dict[str, str] = {
    "DESMATAMENTO_CR": "Clear-cut deforestation",
    "DESMATAMENTO_VEG": "Vegetation suppression",
    "DESMATAMENTO": "Deforestation",
    "MINERACAO": "Mining",
    "DEGRADACAO": "Forest degradation",
    "CICATRIZ_DE_QUEIMADA": "Fire scar",
    "CS_DESORDENADO": "Selective logging (disordered)",
    "CS_GEOMETRICO": "Selective logging (geometric)",
}


def format_inpe_class(raw_code: str) -> str:
    label = INPE_CLASS_LABELS.get(raw_code.upper())
    if label:
        return f"{label} ({raw_code})"
    return raw_code


class ReplayLLMClient:
    """Deterministic scripted-cassette client for CI benchmark evals and offline demos.

    Executes only the scripted benchmark tool-call plans stored in recorded_responses.json
    against live PostGIS and formats grounded replies from tool outputs. Free-form questions
    require LLM_PROVIDER=anthropic or LLM_PROVIDER=ollama.
    """

    provider = "replay"
    model = "scripted-cassette-v1"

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
                text=(
                    "Offline replay mode only runs the scripted benchmark questions. "
                    "Set LLM_PROVIDER=anthropic (with ANTHROPIC_API_KEY) or LLM_PROVIDER=ollama "
                    "in backend/.env for free-form geospatial questions."
                ),
                tool_calls=[],
                stop_reason="end_turn",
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
                            f"- [#{a['id']}] {a['source']} ({format_inpe_class(a['classname'])}, {a['severity']}) in {loc}: "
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
                            f"{a['area_km2']:.3f} km² ({format_inpe_class(a['classname'])}, {a['view_date']})."
                        )
            elif "alert" in result:
                a = result["alert"]
                if not a:
                    lines.append("The requested alert ID does not exist in PostGIS.")
                else:
                    loc = f"{a['municipality']}, {a['state']}" if a.get("municipality") else a["state"]
                    lines.append(
                        f"Alert [#{a['id']}] is an INPE {a['source']} {format_inpe_class(a['classname'])} record "
                        f"({a['severity']}) in {loc}, covering {a['area_km2']:.3f} km² "
                        f"observed on {a['view_date']} via {a.get('satellite') or 'INPE'}."
                    )
            elif "areas" in result:
                areas = result["areas"]
                summary = ", ".join(f"{a['region_code']} ({a['ndvi_value']:.2f})" for a in areas)
                lines.append(f"Illustrative seeded NDVI baselines (not live satellite readings): {summary}.")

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
    "build_llm_client",
]
