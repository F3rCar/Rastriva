import io

import pandas as pd


def _read_table(content: bytes, filename: str) -> pd.DataFrame:
    suffix = filename.lower().rsplit(".", 1)[-1]
    try:
        if suffix == "csv":
            frame = pd.read_csv(io.BytesIO(content))
        elif suffix in {"xlsx", "xls"}:
            frame = pd.read_excel(io.BytesIO(content))
        else:
            raise ValueError(f"Formato não suportado: {filename}")
    except Exception as exc:
        raise ValueError(f"Não foi possível ler {filename}: {exc}") from exc
    frame.columns = [str(column).strip().lower() for column in frame.columns]
    if frame.empty:
        raise ValueError(f"O arquivo {filename} não contém registros.")
    return frame


def _csv_money(values: pd.Series) -> pd.Series:
    cleaned = values.astype(str).str.strip().str.replace("R$", "", regex=False)
    # Accept decimal comma and optional Brazilian thousands separators.
    comma_decimal = cleaned.str.contains(",", regex=False)
    cleaned.loc[comma_decimal] = (
        cleaned.loc[comma_decimal].str.replace(".", "", regex=False)
        .str.replace(",", ".", regex=False)
    )
    numbers = pd.to_numeric(cleaned, errors="coerce")
    if numbers.isna().any():
        raise ValueError("A coluna de valores contém números inválidos.")
    return numbers


def processar_conjunto_clientes(
    clientes_bytes: bytes,
    clientes_nome: str,
    vendas_bytes: bytes,
    vendas_nome: str,
    feedbacks_bytes: bytes | None = None,
    feedbacks_nome: str | None = None,
) -> dict:
    clientes = _read_table(clientes_bytes, clientes_nome)
    vendas = _read_table(vendas_bytes, vendas_nome)
    required_clients = {"cliente_id"}
    required_sales = {"cliente_id", "data_venda", "valor_total", "status"}
    if missing := required_clients - set(clientes.columns):
        raise ValueError(f"Arquivo de clientes sem colunas: {', '.join(sorted(missing))}")
    if missing := required_sales - set(vendas.columns):
        raise ValueError(f"Arquivo de vendas sem colunas: {', '.join(sorted(missing))}")

    clientes = clientes.dropna(subset=["cliente_id"]).drop_duplicates("cliente_id")
    vendas["cliente_id"] = vendas["cliente_id"].astype("string")
    clientes["cliente_id"] = clientes["cliente_id"].astype("string")
    vendas["data_venda"] = pd.to_datetime(vendas["data_venda"], errors="coerce")
    if vendas["data_venda"].isna().any():
        raise ValueError("A coluna data_venda contém datas inválidas.")
    vendas["valor_total"] = _csv_money(vendas["valor_total"])
    sales = vendas[vendas["status"].astype(str).str.strip().str.casefold().eq("concluida")]
    if sales.empty:
        raise ValueError("Não há vendas concluídas para analisar.")

    sales = sales[sales["cliente_id"].isin(set(clientes["cliente_id"]))]
    if sales.empty:
        raise ValueError("Nenhuma venda concluída corresponde aos clientes cadastrados.")
    by_client = sales.groupby("cliente_id").agg(
        total_gasto=("valor_total", "sum"),
        compras=("venda_id", "count") if "venda_id" in sales else ("valor_total", "count"),
        ultima_compra=("data_venda", "max"),
    )
    latest_date = sales["data_venda"].max()
    # Critério demonstrativo explícito: risco = sem compra concluída nos últimos 60 dias.
    risco_ids = set(by_client.index[by_client["ultima_compra"] < latest_date - pd.Timedelta(days=60)])
    base_ids = set(clientes["cliente_id"])
    risk_ids = risco_ids & base_ids
    analyzed_count = len(base_ids)
    total_revenue = float(sales["valor_total"].sum())
    risk_revenue = float(by_client.loc[list(risk_ids), "total_gasto"].sum()) if risk_ids else 0.0

    feedbacks = None
    if feedbacks_bytes is not None and feedbacks_nome:
        feedbacks = _read_table(feedbacks_bytes, feedbacks_nome)
        if "cliente_id" not in feedbacks or "texto" not in feedbacks:
            raise ValueError("Feedbacks precisam das colunas cliente_id e texto.")
        feedbacks["cliente_id"] = feedbacks["cliente_id"].astype("string")
        feedbacks = feedbacks[feedbacks["cliente_id"].isin(risk_ids)]
    feedback_pct = {"preco": None, "atendimento": None, "cobertura_clientes": None}
    feedback_count = 0
    if feedbacks is not None and not feedbacks.empty:
        text = feedbacks["texto"].astype(str).str.lower()
        feedback_count = len(text)
        feedback_pct["preco"] = round(float(text.str.contains("preço|preco|caro", regex=True).sum() / feedback_count * 100), 1)
        feedback_pct["atendimento"] = round(float(text.str.contains("atendimento|suporte|horário|horario|lotada", regex=True).sum() / feedback_count * 100), 1)
        feedback_pct["cobertura_clientes"] = round(
            feedbacks["cliente_id"].nunique() / max(len(risk_ids), 1) * 100, 1
        )

    monthly = sales.assign(mes=sales["data_venda"].dt.to_period("M")).groupby("mes").agg(
        receita=("valor_total", "sum"), compras=("valor_total", "count")
    ).tail(6)
    labels = [period.strftime("%b/%y") for period in monthly.index.to_timestamp()]
    monthly_revenue = [round(float(value), 2) for value in monthly["receita"]]
    monthly_purchases = [int(value) for value in monthly["compras"]]
    classified_count = len(by_client)
    risk_count = len(risk_ids)
    consumers = [classified_count - risk_count, 0, risk_count, analyzed_count - classified_count]
    metrics = {
        "clientes_analisados": analyzed_count,
        "clientes_risco": len(risk_ids),
        "receita_historica_risco": round(risk_revenue, 2),
        "receita_total": round(total_revenue, 2),
        "criterio_risco": "Sem compra concluída nos últimos 60 dias em relação à venda mais recente.",
        "clientes_com_historico": classified_count,
        "clientes_sem_historico": analyzed_count - classified_count,
        "feedbacks_analisados": feedback_count,
    }
    graphs = {
        "consumidores": consumers,
        "feedbacks_pct": feedback_pct,
        "padroes_labels": labels,
        "disponibilidade": [],
        "quantidade_compras": monthly_purchases,
        "receita": monthly_revenue,
    }
    risk_feedback_text = " ".join(feedbacks["texto"].dropna().astype(str)) if feedbacks is not None else ""
    context = {
        "metricas": metrics,
        "meses": labels,
        "compras_por_mes": monthly_purchases,
        "receita_por_mes": monthly_revenue,
        "temas_de_feedback": risk_feedback_text,
    }
    return {"metricas": metrics, "graficos": graphs, "contexto_diagnostico": context}


def processar_dados_cliente(content: bytes, filename: str) -> dict:
    """Compatibilidade: analisa planilha única que contenha registros de vendas."""
    frame = _read_table(content, filename)
    rename = {"valor": "valor_total", "receita": "valor_total"}
    frame = frame.rename(columns=rename)
    if "cliente_id" not in frame:
        frame["cliente_id"] = [f"linha-{i}" for i in range(len(frame))]
    if "data_venda" not in frame:
        frame["data_venda"] = pd.date_range("2000-01-01", periods=len(frame), freq="D")
    if "status" not in frame:
        frame["status"] = "concluida"
    if "valor_total" not in frame:
        raise ValueError("A planilha precisa conter a coluna valor_total.")
    csv_bytes = frame.to_csv(index=False).encode()
    result = processar_conjunto_clientes(
        frame[["cliente_id"]].drop_duplicates().to_csv(index=False).encode(), "clientes.csv",
        csv_bytes, "vendas.csv",
    )
    return result
