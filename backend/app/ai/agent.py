import json
import os
from google import genai
from google.genai import types


def gerar_diagnostico_ia(metricas: dict) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")

    # Fallback caso a chave da API não esteja configurada no .env
    numbers = metricas.get("metricas", metricas)
    if not api_key:
        count = numbers.get("clientes_analisados", 0)
        at_risk = numbers.get("clientes_risco", 0)
        revenue = numbers.get("receita_historica_risco", 0)
        themes = metricas.get("temas_de_feedback", "").strip()
        cause = (
            f"Temas citados nos feedbacks vinculados: {themes}"
            if themes
            else "Não há feedbacks vinculados suficientes para sugerir causas."
        )
        return {
            "problema_identificado": f"{at_risk} de {count} clientes sem compra recente (critério de 60 dias).",
            "causas_provaveis": cause,
            "clientes_impactados": f"{at_risk} clientes; gasto histórico registrado: R$ {revenue:.2f}.",
            "resposta_agente": f"A análise encontrou {at_risk} clientes sem compra concluída nos 60 dias anteriores à compra mais recente observada. O grupo teve R$ {revenue:.2f} em compras concluídas no período carregado; isso é gasto histórico, não previsão de perda futura. Critério: {numbers.get('criterio_risco', 'sem compra recente')}\n\n{cause}",
            "plano_alta": "Verificar individualmente os clientes em risco com maior valor histórico.",
            "plano_media": "Investigar os feedbacks vinculados e confirmar os motivos com os clientes.",
            "plano_baixa": "Acompanhar compras mensalmente e revisar o critério de 60 dias para cada negócio.",
        }

    client = genai.Client(api_key=api_key)

    prompt = f"""
    Você é o agente especialista de retenção da plataforma Rastriva.
    Analise estes dados de clientes:
    {json.dumps(metricas, ensure_ascii=False)}

    Responda EXATAMENTE no formato JSON com as chaves:
    {{
      "problema_identificado": "resumo curto do problema",
      "causas_provaveis": "temas observados nos feedbacks; se ausentes, informe que não há evidência",
      "clientes_impactados": "grupo ou perfil mais impactado",
      "resposta_agente": "explicação detalhada e amigável em até 2 parágrafos",
      "plano_alta": "ação corretiva de prioridade alta",
      "plano_media": "ação corretiva de prioridade média",
      "plano_baixa": "melhoria contínua de prioridade baixa"
    }}
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json"
        ),
    )

    try:
        return json.loads(response.text)
    except (TypeError, json.JSONDecodeError) as exc:
        raise ValueError("A API de IA retornou uma resposta inválida.") from exc
