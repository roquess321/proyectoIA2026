import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from .schedule import _carrera_compatible, _normalizar

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_PROJECT_ROOT = _BACKEND_DIR.parent
CLASS_SCHEDULES_DIR = _PROJECT_ROOT / "data" / "Horarios de clases"


def _listar_carpetas_periodos() -> List[Path]:
    """Devuelve subcarpetas de data/Horarios de clases ordenadas del periodo más reciente al más antiguo."""
    if not CLASS_SCHEDULES_DIR.exists():
        return []
    dirs = [d for d in CLASS_SCHEDULES_DIR.iterdir() if d.is_dir()]
    dirs.sort(key=lambda d: d.name, reverse=True)
    return dirs


def _resolver_json_periodo(periodo: Optional[str] = None) -> tuple[Optional[Path], Optional[str], List[str]]:
    dirs = _listar_carpetas_periodos()
    periodos_disponibles = [d.name.replace("_", "-") for d in dirs]

    if not dirs:
        # Fallback: buscar JSON suelto en la raíz de data/Horarios de clases/
        if CLASS_SCHEDULES_DIR.exists():
            loose = sorted(CLASS_SCHEDULES_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True)
            if loose:
                return loose[0], None, []
        return None, None, []

    target_dir = dirs[0]
    if periodo and periodo.strip():
        norm_p = periodo.strip().replace("-", "_")
        for d in dirs:
            if d.name.replace("-", "_") == norm_p:
                target_dir = d
                break

    jsons = sorted(target_dir.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True)
    if jsons:
        return jsons[0], target_dir.name.replace("_", "-"), periodos_disponibles
    return None, target_dir.name.replace("_", "-"), periodos_disponibles


def _compact_name(text: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", _normalizar(text))


def cargar_horarios_clases_oficiales(
    periodo: Optional[str] = None,
    carrera: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Lee los horarios oficiales de clases del próximo semestre desde data/Horarios de clases/<periodo>/.
    Al añadir una nueva carpeta/resolución en esa ruta, se detecta automáticamente como el periodo más reciente.
    """
    archivo, periodo_detectado, periodos_disponibles = _resolver_json_periodo(periodo)
    if archivo is None:
        return {
            "source": "no_disponible",
            "periodo": periodo_detectado,
            "fuente": "Sin resolución de horarios de clases cargada en data/Horarios de clases/",
            "archivo": "data/Horarios de clases/",
            "periodos_disponibles": periodos_disponibles,
            "total_clases": 0,
            "clases": [],
        }

    try:
        raw = json.loads(archivo.read_text(encoding="utf-8"))
    except Exception as exc:
        return {
            "source": "error_lectura",
            "periodo": periodo_detectado,
            "fuente": f"Error al leer {archivo.name}: {exc}",
            "archivo": str(archivo.relative_to(_PROJECT_ROOT)).replace("\\", "/"),
            "periodos_disponibles": periodos_disponibles,
            "total_clases": 0,
            "clases": [],
        }

    clases_raw = raw.get("clases", [])
    if not isinstance(clases_raw, list):
        clases_raw = []

    carreras_norm = [_normalizar(carrera)] if carrera and carrera.strip() else []
    filtradas: List[Dict[str, Any]] = []
    for item in clases_raw:
        if not isinstance(item, dict):
            continue
        car_item = str(item.get("carrera", "")).strip()
        if carreras_norm and not _carrera_compatible(car_item, carreras_norm):
            continue
        filtradas.append(
            {
                "carrera": car_item,
                "semestre": str(item.get("semestre", "")).strip(),
                "seccion": str(item.get("seccion", "A")).strip() or "A",
                "asignatura": str(item.get("asignatura", "")).strip(),
                "tipo": str(item.get("tipo", "Teoría")).strip() or "Teoría",
                "dia": str(item.get("dia", "")).strip(),
                "inicio": str(item.get("inicio", "")).strip(),
                "fin": str(item.get("fin", "")).strip(),
            }
        )

    return {
        "source": "archivo_oficial",
        "periodo": raw.get("periodo") or periodo_detectado,
        "fuente": raw.get("fuente") or f"Resolución oficial ({archivo.name})",
        "archivo": str(archivo.relative_to(_PROJECT_ROOT)).replace("\\", "/"),
        "periodos_disponibles": periodos_disponibles,
        "total_clases": len(filtradas),
        "clases": filtradas,
    }
