# ERP Omnichannel — Frontend Web

Interface web do ERP Omnichannel, construída com React 18 + Vite + TypeScript + Tailwind CSS.

## Stack

| Tecnologia | Versão | Função |
|---|---|---|
| React | 18 | UI framework |
| Vite | 5 | Build tool / dev server |
| TypeScript | 5 (strict) | Tipagem estática |
| Tailwind CSS | 3 | Estilização utilitária |
| React Router | v6 | Roteamento com guards |
| Zustand | 4 | Estado global (auth) |
| Axios | 1 | HTTP client + interceptors |
| react-hook-form | 7 | Formulários |
| zod | 3 | Validação de schema |
| lucide-react | — | Ícones |

## Pré-requisitos

- Node.js 20+
- npm 10+
- Backend rodando em `http://localhost:8080/api/v1`

## Setup

```bash
npm install
cp .env.example .env       # ajuste VITE_API_BASE_URL se necessário
npm run dev                # http://localhost:5173
```

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Dev server (Vite HMR) |
| `npm run build` | Type-check + build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` | ESLint (max-warnings=0) |
| `npm run format` | Prettier em `src/` |
| `npm run type-check` | TypeScript em modo `--noEmit` |

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | URL base da API backend |

## Estrutura de pastas

```
src/
  components/
    guards/          PrivateRoute, PermissionRoute
    ui/              Modal (componente reutilizável)
  config/            Configurações de ambiente
  hooks/             useAuth (bootstrap e refresh automático)
  layouts/           AuthLayout, AppLayout (sidebar + header)
  lib/               cn (classnames), friendlyErrorMessage
  pages/
    auth/            LoginPage
    app/
      users/         UserListPage, UserFormPage
      inventory/     CategoryListPage, SupplierListPage,
                     CustomerListPage, ProductListPage,
                     StockMovementPage
      AuditLogPage
      DashboardPage
  services/          api.ts (Axios + interceptors), authService,
                     userService, auditService,
                     categoryService, supplierService,
                     customerService, productService,
                     stockMovementService
  store/             authStore (Zustand)
  styles/            index.css (Tailwind)
  types/             api.ts (todos os tipos e interfaces da API)
  App.tsx            Roteador principal
  main.tsx           Entry point
```

## Rotas e permissões

| Rota | Permissão necessária |
|---|---|
| `/dashboard` | autenticado |
| `/users` | `USER_READ` |
| `/users/new` | `USER_CREATE` |
| `/users/:id/edit` | `USER_UPDATE` |
| `/audit` | `AUDIT_READ` |
| `/categories` | `CATEGORY_READ` |
| `/suppliers` | `SUPPLIER_READ` |
| `/customers` | `CUSTOMER_READ` |
| `/products` | `PRODUCT_READ` |
| `/stock-movements` | `STOCK_MOVE` |

## Matriz RBAC (frontend)

| Permissão | ADMIN | GESTOR | OPERADOR |
|---|:---:|:---:|:---:|
| USER_READ/CREATE/UPDATE/DELETE | ✅ | — | — |
| AUDIT_READ | ✅ | ✅ | — |
| CATEGORY_READ | ✅ | ✅ | ✅ |
| CATEGORY_CREATE/UPDATE | ✅ | ✅ | — |
| CATEGORY_DELETE | ✅ | — | — |
| SUPPLIER_READ | ✅ | ✅ | ✅ |
| SUPPLIER_CREATE/UPDATE | ✅ | ✅ | — |
| SUPPLIER_DELETE | ✅ | — | — |
| CUSTOMER_READ | ✅ | ✅ | ✅ |
| CUSTOMER_CREATE/UPDATE | ✅ | ✅ | ✅ |
| CUSTOMER_DELETE | ✅ | — | — |
| PRODUCT_READ | ✅ | ✅ | ✅ |
| PRODUCT_CREATE/UPDATE | ✅ | ✅ | — |
| PRODUCT_DELETE | ✅ | — | — |
| STOCK_MOVE | ✅ | ✅ | ✅ |

## Funcionalidades por etapa

### Etapa 1 — Base Estrutural e Segurança
- Login com JWT (access 15 min + refresh 7 dias com rotação automática)
- Interceptor Axios: injeta Bearer token, faz refresh transparente em 401
- Guards de rota: `PrivateRoute` (autenticação) e `PermissionRoute` (RBAC)
- CRUD de Usuários com controle de roles e status
- Log de Auditoria com filtros por ação e período
- Dashboard com métricas reais

### Etapa 2 — Módulos Core (Inventário)
- **Categorias:** CRUD com soft delete, proteção contra exclusão com produtos ativos
- **Fornecedores:** CRUD com endereço completo, CNPJ imutável após criação
- **Clientes:** CRUD com suporte a CPF e CNPJ (validação de dígitos verificadores no backend)
- **Produtos:** CRUD com SKU único, vínculo a categoria e fornecedor, badge de estoque baixo, filtros avançados
- **Movimentações:** Registro de ENTRADA / SAÍDA / AJUSTE via modal na tela de Produtos; lista com filtros por tipo e período. SAÍDA com estoque insuficiente retorna erro amigável.

## Convenções

- Path alias `@/*` → `src/*`
- Access token: memória (Zustand); refresh token: `localStorage`
- Erros da API: sempre traduzir `code` via `src/lib/errorMessages.ts`
- Nunca exibir `message` cru da API
- Sem mocks em produção

## Documentação de referência

- Contratos Etapa 1: `../docs/contratos.md`
- Contratos Etapa 2: `../docs/contratos-etapa2.md`
- Plano de desenvolvimento: `../plano_desenvolvimento_erp_omnichannel.md`
- Convenções de desenvolvimento: `CLAUDE.md`
