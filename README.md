# Rastriva

A Rastriva ajuda pequenas e médias empresas a identificar sinais de perda de clientes e planejar ações de retenção. O backend é uma API FastAPI com PostgreSQL; o frontend é uma página estática que envia uma planilha e apresenta a análise.

## Estrutura

- `backend/`: API, processamento de planilhas, modelo de dados e migrations Alembic.
- `frontend/`: aplicação React + TypeScript (Vite) com gráficos Chart.js.
- `data/examples/`: arquivos CSV para testes.
- `docs/`: documentação do projeto.

## Pré-requisitos

- Python 3.12 ou superior e [uv](https://docs.astral.sh/uv/).
- PostgreSQL em execução e um banco de dados já criado para a aplicação.
- Node.js 18 ou superior (para o frontend).

## Preparar o backend

No PowerShell, a partir da raiz do repositório:

```powershell
cd backend
uv sync
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edite `backend/.env` e substitua a URL de exemplo pela conexão do seu PostgreSQL. A variável deve ter este formato:

```text
DATABASE_URL=postgresql+psycopg://USUARIO:SENHA@localhost:5432/NOME_DO_BANCO
```

O arquivo `.env` é ignorado pelo Git. Não coloque credenciais reais em `.env.example`.

Com o banco já criado, aplique a migration existente e inicie a API:

```powershell
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

A API ficará disponível em `http://127.0.0.1:8000` e a documentação interativa em `http://127.0.0.1:8000/docs`. Mantenha esse terminal aberto.

## Testar a API

O endpoint principal para o conjunto dos exemplos é `POST /api/v1/analyses/examples/`. Envie os campos multipart `clientes` e `vendas`, e opcionalmente `feedbacks`. Os três arquivos de `data/examples/` podem ser selecionados juntos no botão **Analisar exemplos** da interface. A API cruza os dados pelo `cliente_id`, considera em risco quem não tem compra concluída nos 60 dias anteriores à venda mais recente do conjunto e calcula contagem de compras, receita mensal e temas mencionados nos feedbacks associados. Esse critério é uma regra demonstrativa e deve ser validado para cada negócio.

Também é possível enviar um CSV de vendas diretamente ao endpoint `POST /api/v1/analyses/`, que requer `cliente_id`, `data_venda`, `valor_total` e `status` (pode haver `venda_id`).

Abra `http://127.0.0.1:8000/docs`, escolha `POST /api/v1/analyses/examples/`, clique em **Try it out** e envie `clientes.csv`, `vendas.csv` e `feedbacks.csv` nos respectivos campos.

A resposta bem-sucedida retorna HTTP 200 com `id`, `name`, `file_name`, `status: "completed"`, `metricas`, `graficos`, `diagnostico`, `created_at` e `updated_at`. O resultado também é salvo na tabela `analyses`; o conteúdo do arquivo não é armazenado. A rota aceita um arquivo `.csv`, `.xlsx` ou `.xls` por requisição.

Para conferir a gravação no PostgreSQL, execute no banco configurado:

```sql
SELECT id, name, file_name, status, created_at FROM analyses ORDER BY created_at DESC LIMIT 5;
```

Os testes automatizados usam uma sessão de banco simulada e não precisam de PostgreSQL. Em outro terminal, dentro de `backend`:

```powershell
uv run pytest -q
```

Execute os comandos de `uv` a partir de `backend`; a configuração dos imports e testes está no `backend/pyproject.toml`.

## Testar pelo frontend

Em um terminal, deixe a API rodando em `http://127.0.0.1:8000`. Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`, clique em **Upload do arquivo** e escolha `data/examples/vendas.csv`. Aguarde a mensagem de conclusão: os cartões, gráficos e textos de diagnóstico serão atualizados com a resposta da API. Confira também o novo registro em `analyses` usando a consulta SQL acima.

O frontend tem um único botão de envio. Ele aceita uma planilha de vendas (CSV ou Excel) ou vários CSVs de clientes, vendas e feedbacks. Para o conjunto, os nomes devem conter `cliente`, `venda` e, opcionalmente, `feedback`, pois a interface usa esses nomes para encaminhar os arquivos aos campos certos da API. Em desenvolvimento o Vite faz proxy de `/api` para `http://127.0.0.1:8000` (ajustável com `BACKEND_URL`); para apontar para outro host, defina `VITE_API_URL`.

Sem `GEMINI_API_KEY`, a API gera um resumo determinístico a partir das métricas calculadas e dos feedbacks vinculados aos clientes em risco. Com a chave configurada, usa Gemini para redigir o diagnóstico. O gasto histórico associado aos clientes em risco não é uma previsão de receita perdida. O gráfico mostra somente compras concluídas e receita mensal, em eixos separados; não há série de disponibilidade porque os arquivos atuais não permitem medi-la. Feedbacks sem ID não podem ser associados a clientes.

## Dependências Python

As dependências do backend são declaradas em `backend/pyproject.toml` e espelhadas em `backend/requirements.txt`. Para instalar com pip, execute a partir da raiz `pip install -r backend/requirements.txt`; para desenvolvimento, o projeto também mantém `backend/uv.lock`.

## Publicar na web com atualização por push

O repositório inclui `render.yaml` para criar o frontend e a API no Render. Ao conectar o GitHub e habilitar os dois serviços do Blueprint, cada push na branch conectada recompila e publica as mudanças automaticamente. Isso é publicação após push, não atualização enquanto se edita sem commitar.

1. Crie um projeto PostgreSQL no Supabase (ou outro PostgreSQL acessível) e copie a URL de conexão compatível com Psycopg, no formato `postgresql+psycopg://...`.
2. No Render, crie um **Blueprint** a partir do repositório GitHub `F3rCar/Rastriva` e confirme os serviços `rastriva-api` e `rastriva-web`.
3. Configure `DATABASE_URL` no serviço da API com a URL PostgreSQL. No frontend, configure `VITE_API_URL` com a URL pública da API, por exemplo `https://rastriva-api.onrender.com` (sem `/` final). Em `FRONTEND_ORIGIN`, informe a URL pública do frontend, por exemplo `https://rastriva-web.onrender.com`.
4. `GEMINI_API_KEY` é opcional; sem ela, a API usa o diagnóstico calculado localmente.
5. Aguarde o primeiro deploy. A API migra o banco ao iniciar e o frontend fica disponível na URL pública do serviço estático.

Depois, cada commit enviado à branch configurada dispara um novo deploy. Mantenha `DATABASE_URL` e chaves privadas apenas nas variáveis de ambiente do provedor; não as grave no Git. O banco precisa aceitar conexões externas do serviço de hospedagem. O plano grátis do host pode suspender serviços após inatividade, causando demora na primeira abertura.

O Supabase é usado aqui como banco PostgreSQL; a API FastAPI e a interface React são hospedadas separadamente. O arquivo `render.yaml` pode ser adaptado para outros provedores que aceitem frontend estático e serviço Python.
