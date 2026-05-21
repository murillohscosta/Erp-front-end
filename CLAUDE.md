# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ERP Omnichannel — frontend web. Etapas 1 (Auth/RBAC/JWT), 2 (Inventario) e 3 (Vendas/Pedidos) implementadas.
Fontes normativas: `../docs/contratos.md` (Etapa 1), `../docs/contratos-etapa2.md` (Etapa 2), `../docs/contratos-etapa3.md` (Etapa 3).

## Stack

- React 18 + Vite + TypeScript (strict mode, sem `any`)
- Tailwind CSS (design system em `tailwind.config.js`)
- React Router v6 (com guards de rota baseados em permissões)
- Axios com interceptors para Bearer token + refresh em 401
- Zustand para estado global de autenticação
- react-hook-form + zod para formulários e validação
- ESLint + Prettier

## Comandos

| Comando | Descrição |
|---|---|
| `npm install` | Instala dependências |
| `npm run dev` | Sobe o servidor Vite em `http://localhost:5173` |
| `npm run build` | Type-check + build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm run lint` | Executa ESLint (max-warnings=0) |
| `npm run format` | Formata `src/` com Prettier |
| `npm run type-check` | TypeScript em modo `--noEmit` |

## Variáveis de ambiente

`VITE_API_BASE_URL` — URL base da API. Em dev: `http://localhost:8080/api/v1`.
Copie `.env.example` para `.env` e ajuste se necessário.

## Convenções

- **Path alias:** `@/*` aponta para `src/*` (configurado em `vite.config.ts` e `tsconfig.app.json`).
- **Tokens:** access em memória (Zustand); refresh em `localStorage` (registrado como dívida técnica até o backend suportar cookie httpOnly).
- **Erros da API:** sempre traduzir o campo `code` da resposta (RFC 7807 simplificado, seção 1.3 dos contratos) usando `src/lib/errorMessages.ts`. Nunca exibir `message` cru.
- **RBAC:** rotas administrativas exigem permissions específicas (`USER_READ`, `USER_CREATE`, etc.) conforme matriz da seção 4.1 dos contratos.
- **Sem mocks em produção:** integração real com a API.
- **Commits:** mensagens em português descritivas.

## Security Hardening (pré-produção)

- [x] `withCredentials: true` no axios client — cookie httpOnly enviado automaticamente
- [x] `authStore.ts` — localStorage removido; refresh token gerenciado via cookie pelo servidor
- [x] `useAuth.ts` — bootstrap usa cookie (sem leitura de localStorage); logout sem token no body
- [x] `authService.ts` — `refreshToken()` e `logout()` sem argumento (cookie automático)

## Tarefas (Etapa 4 — Relatórios)

- [x] Tipos de relatório adicionados em `src/types/api.ts` (DashboardDto, SalesReportDto, InventoryReportDto, etc.)
- [x] `src/services/reportService.ts` — getDashboard, getSalesReport, getInventoryReport
- [x] `src/pages/app/reports/ReportsDashboardPage.tsx` — dashboard com métricas + gráfico de status + top produtos/clientes
- [x] `src/pages/app/reports/SalesReportPage.tsx` — relatório de vendas com filtros de período, groupBy e gráficos recharts
- [x] `src/pages/app/reports/InventoryReportPage.tsx` — relatório de estoque com gráfico por categoria + lista de críticos
- [x] `src/App.tsx` — rotas `/reports`, `/reports/sales`, `/reports/inventory`
- [x] `src/layouts/AppLayout.tsx` — seção "Relatórios" com links Dashboard/Vendas/Inventário
- [x] `recharts` adicionado como dependência (gráficos de barras)

## Tarefas (Etapa 3 — Vendas/Pedidos)

- [x] Tipos de pedido adicionados em `src/types/api.ts` (Order, OrderSummary, OrderItem, CustomerSummary, OrderStatus)
- [x] Permissões ORDER_* em `src/store/authStore.ts` ROLE_PERMISSIONS
- [x] Erros ORDER_NOT_EDITABLE + INVALID_TRANSITION em `src/lib/errorMessages.ts`
- [x] `src/services/orderService.ts` — CRUD + itens + confirm/invoice/cancel
- [x] `src/pages/app/orders/OrderListPage.tsx` — lista paginada + filtros + modal criar pedido
- [x] `src/pages/app/orders/OrderDetailPage.tsx` — detalhes + itens + ações de status
- [x] `src/App.tsx` — rotas `/orders` e `/orders/:id`
- [x] `src/layouts/AppLayout.tsx` — seção "Vendas" com link "Pedidos"

## Estrutura

```
src/
  components/      Componentes reutilizáveis
  config/          env e configurações
  hooks/           Hooks React customizados
  layouts/         Layouts compartilhados (AuthLayout, AppLayout, ...)
  lib/             Utilitários (cn, friendlyErrorMessage, ...)
  pages/
    auth/          LoginPage
    app/
      users/       UserListPage, UserFormPage
      inventory/   CategoryListPage, SupplierListPage, CustomerListPage, ProductListPage, StockMovementPage
      orders/      OrderListPage, OrderDetailPage
      DashboardPage, AuditLogPage
  services/        Cliente Axios e wrappers da API (incluindo orderService.ts)
  store/           Stores Zustand (auth, ...)
  styles/index.css Tailwind + design system
  types/api.ts     Tipos dos contratos da API
  utils/           Helpers puros
  App.tsx          Roteador principal
  main.tsx         Entry point
```
