# Pôr o Carrinho online (grátis)

| Parte | Serviço | Plano |
| --- | --- | --- |
| Base de dados (PostgreSQL) | [Neon](https://neon.tech) | Free |
| Backend (Java) | [Render](https://render.com) | Free (Docker) |
| Frontend (Next.js) | [Vercel](https://vercel.com) | Hobby |

> **Sobre o plano grátis do Render:** o backend "adormece" após ~15 minutos sem uso. No primeiro acesso a seguir, a app mostra **"A acordar o servidor…"** durante 30–60 s e depois entra sozinha. É normal.
>
> Os planos gratuitos mudam com o tempo — confirme os limites na página de preços de cada serviço.

O código já está no GitHub (`RicardoJrn1/carrinho`). As três plataformas vão buscá-lo lá e **atualizam sozinhas a cada `git push`**.

---

## 1. Neon — base de dados

1. Crie conta em neon.tech → **New Project** → nome `carrinho`, região **Europe (Frankfurt)**.
2. No painel do projeto: **Connect** → desligue **Connection pooling** (o backend já tem o seu próprio).
3. Vai ver algo como:
   ```
   postgresql://neondb_owner:AbC123xyz@ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Separe em três valores (vão para o Render):
   | Variável | Valor (exemplo) |
   | --- | --- |
   | `DATABASE_URL` | `jdbc:postgresql://ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
   | `DATABASE_USER` | `neondb_owner` |
   | `DATABASE_PASSWORD` | `AbC123xyz` |

   Atenção: o `DATABASE_URL` começa por **`jdbc:postgresql://`** e **não** leva o utilizador nem a senha.

As tabelas são criadas sozinhas no primeiro arranque do backend.

## 2. Render — backend

1. Gere um segredo para as sessões (PowerShell):
   ```powershell
   $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
   Guarde o resultado — é o `JWT_SECRET`. **Não o partilhe nem o ponha no git.**
2. Em render.com: **New → Web Service** → ligue o GitHub → escolha o repositório `carrinho`.
3. Configure:
   | Campo | Valor |
   | --- | --- |
   | Name | `carrinho-api` |
   | Region | **Frankfurt** (perto do Neon) |
   | Root Directory | `backend` |
   | Runtime / Language | **Docker** (usa o `backend/Dockerfile`) |
   | Instance Type | **Free** |
   | Health Check Path | `/api/health` |
4. **Environment Variables**:
   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL` | (do passo 1) |
   | `DATABASE_USER` | (do passo 1) |
   | `DATABASE_PASSWORD` | (do passo 1) |
   | `JWT_SECRET` | (o segredo gerado) |
   | `CORS_ORIGINS` | `https://carrinho.vercel.app` — o endereço que o site vai ter no passo 3 (pode corrigir depois) |
5. **Create Web Service**. O primeiro build demora alguns minutos.
6. Quando terminar, abra `https://carrinho-api.onrender.com/api/health` (o endereço aparece no topo da página). Deve mostrar `{"status":"ok"}`.

Se o backend não arrancar, veja **Logs**: se faltar alguma variável aparece uma mensagem a dizer qual (ex.: *"Defina a variável JWT_SECRET…"*).

## 3. Vercel — frontend

1. Em vercel.com: **Add New → Project** → importe o repositório `carrinho`.
2. Configure:
   | Campo | Valor |
   | --- | --- |
   | Project Name | `carrinho` (define o endereço `https://carrinho.vercel.app`; se estiver ocupado, escolha outro) |
   | Root Directory | `frontend` |
   | Framework | Next.js (detetado sozinho) |
3. **Environment Variables**:
   | Variável | Valor |
   | --- | --- |
   | `BACKEND_URL` | `https://carrinho-api.onrender.com` (do passo 2, **sem** `/` no fim) |
   | `NEXT_PUBLIC_SITE_URL` | `https://carrinho.vercel.app` (o endereço do site) |
4. **Deploy**.
5. Se o endereço final do site for diferente do que pôs em `CORS_ORIGINS` no Render, corrija lá (Render → Environment). O backend reinicia sozinho.

## 4. Usar no telemóvel

1. Abra o endereço do site no telemóvel.
2. Menu do browser → **Adicionar ao ecrã principal** — fica como uma app.
3. Crie a sua conta e a família. Partilhe o convite (Família → Convidar) e aprove quem pedir para entrar.

> A base de dados online começa **vazia**: o que tem no PC (H2, pasta `backend/data`) não é copiado.

---

## Atualizar a app

Faça as alterações, `git commit` e `git push`. O Render e a Vercel voltam a publicar sozinhos.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| "A acordar o servidor…" no primeiro acesso | Plano grátis do Render adormece | Normal — espere 30–60 s |
| O login dá erro ou "Sem permissão" | `CORS_ORIGINS` diferente do endereço do site | Ponha exatamente `https://…vercel.app`, sem `/` no fim |
| "O servidor está com problemas" sempre | Backend parado ou base de dados inacessível | Render → Logs; confirme as variáveis do Neon |
| Backend não arranca | Variável em falta | Os logs dizem qual |
| Sessões caem depois de um deploy | `JWT_SECRET` mudou | Use sempre o mesmo segredo |
