"""
Gestor de cola FIFO en memoria (thread-safe) para ejecuciones del scraper Playwright.

Objetivos:
- Limitar la concurrencia máxima de instancias de Chromium (por defecto 1, configurable vía
  `SCRAPER_MAX_CONCURRENT`) para evitar picos de RAM/CPU en servidores livianos (ej. 4 GB RAM).
- Evitar duplicados simultáneos para la misma Cédula de Identidad (`ScraperDuplicateJobError`).
- Limitar el largo máximo de la cola (`SCRAPER_MAX_QUEUED`) devolviendo 429 si hay saturación.
- Emitir actualizaciones en tiempo real de posición en cola para el stream SSE.
"""

from __future__ import annotations

import os
import threading
import time
from collections import deque
from contextlib import contextmanager
from typing import Callable, Deque, Dict, Iterator, Optional, Set


QueueUpdateCallback = Optional[Callable[[int, int], None]]


class ScraperDuplicateJobError(RuntimeError):
    """Se intenta encolar/ejecutar una sincronización ya activa o en espera para la misma cédula."""


class ScraperQueueFullError(RuntimeError):
    """La cola alcanzó el máximo de trabajos en espera permitidos."""


class ScraperQueueTimeoutError(TimeoutError):
    """Se agotó el tiempo máximo de espera en la cola antes de obtener turno."""


class ScraperQueueManager:
    def __init__(
        self,
        max_concurrent: int = 1,
        max_queued: int = 8,
        wait_timeout_seconds: float = 180.0,
    ) -> None:
        self.max_concurrent = max(1, int(max_concurrent))
        self.max_queued = max(0, int(max_queued))
        self.wait_timeout_seconds = max(1.0, float(wait_timeout_seconds))

        self._cond = threading.Condition(threading.Lock())
        self._active: Set[str] = set()
        self._waiting: Deque[str] = deque()

    def _position_unlocked(self, cedula: str) -> int:
        try:
            return list(self._waiting).index(cedula) + 1
        except ValueError:
            return 0

    def get_status(self) -> Dict[str, int]:
        with self._cond:
            return {
                "active_jobs": len(self._active),
                "queued_jobs": len(self._waiting),
                "max_concurrent": self.max_concurrent,
                "max_queued": self.max_queued,
            }

    @contextmanager
    def acquire(
        self,
        cedula: str,
        on_queue_update: QueueUpdateCallback = None,
    ) -> Iterator[None]:
        """
        Adquiere un turno exclusivo FIFO para ejecutar Playwright para `cedula`.
        Bloquea el hilo actual hasta obtener turno o vencer `wait_timeout_seconds`.
        """
        clean_ci = (cedula or "").strip().replace(".", "") or "anon"
        acquired = False
        queued = False

        with self._cond:
            if clean_ci in self._active or clean_ci in self._waiting:
                raise ScraperDuplicateJobError(
                    f"Ya existe una sincronización en curso o en cola para la C.I. {clean_ci}."
                )

            if len(self._active) < self.max_concurrent and len(self._waiting) == 0:
                self._active.add(clean_ci)
                acquired = True
            else:
                if len(self._waiting) >= self.max_queued:
                    raise ScraperQueueFullError(
                        f"El servidor está procesando varias sincronizaciones ({len(self._waiting)} en cola). "
                        "Intentá nuevamente en un minuto."
                    )
                self._waiting.append(clean_ci)
                queued = True
                last_pos = len(self._waiting)
                last_total = len(self._waiting)

        if queued and on_queue_update is not None:
            try:
                on_queue_update(last_pos, last_total)
            except Exception:
                pass

        if not acquired:
            deadline = time.monotonic() + self.wait_timeout_seconds
            with self._cond:
                try:
                    while True:
                        if (
                            len(self._active) < self.max_concurrent
                            and self._waiting
                            and self._waiting[0] == clean_ci
                        ):
                            self._waiting.popleft()
                            self._active.add(clean_ci)
                            acquired = True
                            self._cond.notify_all()
                            break

                        remaining = deadline - time.monotonic()
                        if remaining <= 0:
                            if clean_ci in self._waiting:
                                self._waiting.remove(clean_ci)
                            self._cond.notify_all()
                            raise ScraperQueueTimeoutError(
                                "Tiempo de espera agotado en la cola de sincronización. Intentá nuevamente."
                            )

                        # Esperar notificación o despertar cada 2s para refrescar posición si cambió
                        self._cond.wait(timeout=min(2.0, remaining))
                        cur_pos = self._position_unlocked(clean_ci)
                        cur_total = len(self._waiting)
                        if (
                            on_queue_update is not None
                            and cur_pos > 0
                            and (cur_pos != last_pos or cur_total != last_total)
                        ):
                            last_pos = cur_pos
                            last_total = cur_total
                            try:
                                on_queue_update(cur_pos, cur_total)
                            except Exception:
                                pass
                except BaseException:
                    if not acquired and clean_ci in self._waiting:
                        self._waiting.remove(clean_ci)
                        self._cond.notify_all()
                    raise

        try:
            yield
        finally:
            with self._cond:
                self._active.discard(clean_ci)
                if clean_ci in self._waiting:
                    self._waiting.remove(clean_ci)
                self._cond.notify_all()


scraper_queue = ScraperQueueManager(
    max_concurrent=int(os.getenv("SCRAPER_MAX_CONCURRENT", "1")),
    max_queued=int(os.getenv("SCRAPER_MAX_QUEUED", "8")),
    wait_timeout_seconds=float(os.getenv("SCRAPER_QUEUE_WAIT_TIMEOUT", "180")),
)
