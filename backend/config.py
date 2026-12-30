from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

DEFAULT_DATABASE_URL = "postgresql://postgres:postgrespassword@localhost:5432/terrapulse"
DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"


def parse_cors_origins(raw: str | None) -> list[str]:
    """Parse explicit CORS origins and reject wildcards when credentials are enabled."""
    value = (raw or DEFAULT_CORS_ORIGINS).strip()
    origins = [origin.strip().rstrip("/") for origin in value.split(",") if origin.strip()]
    if not origins:
        origins = [o.strip() for o in DEFAULT_CORS_ORIGINS.split(",")]
    if any(origin == "*" for origin in origins):
        raise ValueError(
            "Wildcard '*' is not allowed in CORS_ORIGINS when allow_credentials=True. "
            "Configure explicit origins (e.g. http://localhost:3000)."
        )
    return origins


def default_sample_path() -> Path:
    env_path = os.getenv("INPE_SAMPLE_PATH")
    if env_path:
        return Path(env_path)
    repo_candidate = Path(__file__).resolve().parent.parent / "database" / "inpe_sample_alerts.geojson"
    if repo_candidate.exists():
        return repo_candidate
    return Path("/database/inpe_sample_alerts.geojson")


def default_schema_path() -> Path:
    env_path = os.getenv("DB_SCHEMA_PATH")
    if env_path:
        return Path(env_path)
    repo_candidate = Path(__file__).resolve().parent.parent / "database" / "schema.sql"
    if repo_candidate.exists():
        return repo_candidate
    return Path("/database/schema.sql")


@dataclass(frozen=True)
class Settings:
    database_url: str
    cors_origins: list[str]
    llm_provider: str
    anthropic_api_key: str | None
    anthropic_model: str
    ollama_base_url: str
    ollama_model: str
    auto_seed_inpe: bool
    inpe_sample_path: Path
    schema_path: Path


def get_settings() -> Settings:
    provider = os.getenv("LLM_PROVIDER", "anthropic").strip().lower()
    if provider not in {"anthropic", "ollama", "replay"}:
        raise ValueError(f"Unsupported LLM_PROVIDER: {provider!r}")

    return Settings(
        database_url=os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL),
        cors_origins=parse_cors_origins(os.getenv("CORS_ORIGINS")),
        llm_provider=provider,
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY") or None,
        anthropic_model=os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-20250514"),
        ollama_base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/"),
        ollama_model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
        auto_seed_inpe=os.getenv("AUTO_SEED_INPE", "true").strip().lower() in {"1", "true", "yes"},
        inpe_sample_path=default_sample_path(),
        schema_path=default_schema_path(),
    )
