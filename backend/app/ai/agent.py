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
        revenue = numbers.get("receita_risco", 0)
        return {
            "problema_identificado": f"{at_risk} de {count} clientes sem compra recente (critério de 60 dias).",
            "causas_provaveis": "Os feedbacks associados são pistas para investigação, não prova de causa.",
            "clientes_impactados": f"{at_risk} clientes, com R$ {revenue:.2f} em compras concluídas no histórico.",
            "resposta_agente": f"A análise encontrou {at_risk} clientes em risco entre {count} cadastrados. O valor histórico associado a esse grupo é R$ {revenue:.2f}. Critério: {numbers.get('criterio_risco', 'sem compra recente')}\n\nFeedbacks observados: {metricas.get('temas_de_feedback') or 'não há feedbacks vinculados a clientes em risco.'}",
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
      "causas_provaveis": "causas prováveis separadas por vírgula",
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
