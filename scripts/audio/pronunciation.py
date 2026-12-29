"""Normalizador fonético para Edge TTS ($0.00).

Aplica reglas de pronunciación desde `config/tts_pronunciation.json` al texto enviado
al motor de síntesis vocal SIN alterar la ortografía original que ven los subtítulos.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_DICT_PATH = PROJECT_ROOT / "config" / "tts_pronunciation.json"

_CACHE: dict[str, str] | None = None


def load_pronunciation_rules(dict_path: Path | None = None) -> dict[str, str]:
    global _CACHE
    if dict_path is None and _CACHE is not None:
        return _CACHE
    target = dict_path or DEFAULT_DICT_PATH
    if not target.is_file():
        return {}
    try:
        data = json.loads(target.read_text(encoding="utf-8"))
        rules = data.get("rules") if isinstance(data, dict) else {}
        clean = {str(k): str(v) for k, v in (rules or {}).items() if k and v}
        if dict_path is None:
            _CACHE = clean
        return clean
    except Exception:
        return {}


def normalize_for_tts(text: str, rules: dict[str, str] | None = None) -> tuple[str, list[dict[str, str]]]:
    """Reemplaza términos difíciles por su guía fonética para Edge TTS.

    Retorna `(texto_para_tts, mapa_de_reemplazos)` para restaurar la palabra visible
    original al guardar `timestamps.json` y `subtitles.srt`.
    """
    active = rules if rules is not None else load_pronunciation_rules()
    if not text or not active:
        return text, []
    out = text
    applied: list[dict[str, str]] = []
    # Ordenar por longitud descendente para evitar reemplazos parciales
    for orig, spoken in sorted(active.items(), key=lambda kv: len(kv[0]), reverse=True):
        pat = re.compile(rf"\b{re.escape(orig)}\b", re.IGNORECASE)
        if pat.search(out):
            out = pat.sub(spoken, out)
            applied.append({"original": orig, "spoken": spoken})
    return out, applied


def restore_display_word(word: str, applied: list[dict[str, str]]) -> str:
    """Si Edge TTS devolvió la variante fonética, restaura la ortografía original en subtítulos."""
    if not word or not applied:
        return word
    low = word.lower()
    for item in applied:
        spoken_low = item["spoken"].lower()
        if spoken_low in low:
            return re.sub(re.escape(item["spoken"]), item["original"], word, flags=re.IGNORECASE)
    return word
