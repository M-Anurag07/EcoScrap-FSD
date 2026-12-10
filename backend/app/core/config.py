import os
from pathlib import Path


def _load_env_files() -> None:
    """Load key=value pairs from backend/.env and root .env into os.environ."""
    backend_dir = Path(__file__).resolve().parent.parent.parent
    root_dir = backend_dir.parent
    for env_path in (backend_dir / ".env", root_dir / ".env"):
        if not env_path.is_file():
            continue
        try:
            for raw_line in env_path.read_text(encoding="utf-8-sig").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and not os.environ.get(key):
                    os.environ[key] = value
        except OSError:
            pass


_load_env_files()


def _normalize_database_url(raw_url: str) -> str:
    """Normalize legacy postgres:// URIs to postgresql:// for SQLAlchemy 2.0."""
    if raw_url.startswith("postgres://"):
        return "postgresql://" + raw_url[len("postgres://"):]
    return raw_url


def _parse_cors_origins() -> list[str]:
    default_origins = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:3000",
        "https://ecoscrap-fullstackdev-git-main-m-anurag07.vercel.app",
    ]
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return default_origins
    parsed = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    return parsed or default_origins


class Settings:
    PROJECT_NAME: str = "EcoScrap AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "ecoscrap-super-secret-production-jwt-key-change-in-prod-2026",
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))

    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATABASE_URL: str = _normalize_database_url(
        os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR}/ecoscrap.db")
    )

    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()

    CORS_ORIGINS: list[str] = _parse_cors_origins()
    CORS_ORIGIN_REGEX: str | None = os.getenv(
        "CORS_ORIGIN_REGEX",
        r"^https://ecoscrap-.*\.vercel\.app$",
    )


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
