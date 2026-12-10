"""T220: os testes de sync nunca gravam o registro de grupos no ~/.buzz real (lição T194)."""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALVOS = [
    "tests/test_t158_grupos_dinamicos.py",
    "tests/test_t177_catalogo_pi.py",
    "tests/test_t190_catalogo_v11.py",
    "tests/test_t214_sync_auth.py",
]


class RegistroIsoladoTest(unittest.TestCase):
    def test_sync_em_teste_nao_grava_registro_no_home(self):
        with tempfile.TemporaryDirectory() as fake_home:
            env = dict(os.environ, HOME=fake_home)
            env.pop("ORGFY_BUZZ_DIR", None)
            env.pop("PI_CODING_AGENT_DIR", None)
            r = subprocess.run(
                [sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", *ALVOS],
                cwd=ROOT, env=env, capture_output=True, text=True, timeout=600,
            )
            self.assertEqual(r.returncode, 0, r.stdout[-2000:] + r.stderr[-2000:])
            vazado = Path(fake_home) / ".buzz" / ".scratch" / "nexusmind-groups.json"
            self.assertFalse(vazado.exists(), "teste de sync gravou o registro no HOME")


if __name__ == "__main__":
    unittest.main()
