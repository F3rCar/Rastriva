from pathlib import Path

import pytest

from app.analysis.processor import processar_conjunto_clientes

EXAMPLES = Path(__file__).resolve().parents[2] / "data" / "examples"


def analyze_examples():
    return processar_conjunto_clientes(
        (EXAMPLES / "clientes.csv").read_bytes(), "clientes.csv",
        (EXAMPLES / "vendas.csv").read_bytes(), "vendas.csv",
        (EXAMPLES / "feedbacks.csv").read_bytes(), "feedbacks.csv",
    )


def test_example_metrics_come_from_joined_records():
    result = analyze_examples()
    assert result["metricas"]["clientes_analisados"] == 5
    assert result["metricas"]["clientes_risco"] == 3
    assert result["metricas"]["receita_total"] == 2888.9
    assert result["metricas"]["receita_risco"] == 1109.9
    assert sum(result["graficos"]["consumidores"]) == 5
    assert result["graficos"]["quantidade_compras"] == [1, 1, 1, 2, 2, 2]
    assert result["graficos"]["feedbacks_pct"]["preco"] == 50.0
    assert result["graficos"]["feedbacks_pct"]["atendimento"] == 50.0
    assert "horário" not in result["contexto_diagnostico"]["temas_de_feedback"]


def test_missing_required_columns_are_rejected():
    with pytest.raises(ValueError, match="valor_total"):
        processar_conjunto_clientes(
            b"cliente_id\nC1\n", "clientes.csv",
            b"cliente_id,data_venda\nC1,2026-01-01\n", "vendas.csv",
        )
