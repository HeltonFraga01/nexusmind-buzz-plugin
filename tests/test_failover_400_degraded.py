"""400 "DEGRADED function" da NVIDIA é queda do modelo no upstream: o roteador tenta o próximo da escada."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import local_router  # noqa: E402

CORPO = (
    '{"error":{"message":"Function id \'f238fb4a\': DEGRADED function cannot be invoked",'
    '"type":"invalid_request_error"}}'
)


class TestFailover400Degraded(unittest.TestCase):
    def test_degraded_passa_para_o_proximo_modelo(self):
        self.assertTrue(local_router.is_retriable_error(400, CORPO))

    def test_degraded_nao_derruba_o_provedor_inteiro(self):
        self.assertFalse(local_router.is_provider_wide_error(400, CORPO))

    def test_400_de_pedido_invalido_continua_sem_failover(self):
        corpo = '{"error":{"message":"messages: field required; quality degraded"}}'
        self.assertFalse(local_router.is_retriable_error(400, corpo))


if __name__ == "__main__":
    unittest.main()
