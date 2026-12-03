from fastapi import UploadFile
from app.ai.agent import gerar_diagnostico_ia
from app.analysis.processor import processar_conjunto_clientes, processar_dados_cliente


class AnalysisService:

    async def process_analysis(self, file: UploadFile) -> dict:
        content = await file.read()
        dados = processar_dados_cliente(content, file.filename)
        diagnostico = gerar_diagnostico_ia(dados.get("contexto_diagnostico", dados["metricas"]))
        return {
            "metricas": dados["metricas"],
            "graficos": dados["graficos"],
            "diagnostico": diagnostico,
        }

    async def process_example_set(self, clientes: UploadFile, vendas: UploadFile, feedbacks: UploadFile | None = None) -> dict:
        clientes_data, vendas_data = await clientes.read(), await vendas.read()
        feedbacks_data = await feedbacks.read() if feedbacks else None
        dados = processar_conjunto_clientes(
            clientes_data, clientes.filename, vendas_data, vendas.filename,
            feedbacks_data, feedbacks.filename if feedbacks else None,
        )
        diagnostico = gerar_diagnostico_ia(dados["contexto_diagnostico"])
        return {"metricas": dados["metricas"], "graficos": dados["graficos"], "diagnostico": diagnostico}
