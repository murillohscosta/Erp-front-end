# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ERP Omnichannel — frontend web para a Etapa 1 (Base Estrutural e Segurança / RBAC + JWT).
A fonte da verdade dos contratos está em `../docs/contratos.md` (versão 1.0.0).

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

## Estrutura

```
src/
  components/      Componentes reutilizáveis
  config/          env e configurações
  hooks/           Hooks React customizados
  layouts/         Layouts compartilhados (AuthLayout, AppLayout, ...)
  lib/             Utilitários (cn, friendlyErrorMessage, ...)
  pages/           Páginas roteadas
  services/        Cliente Axios e wrappers da API
  store/           Stores Zustand (auth, ...)
  styles/index.css Tailwind + design system
  types/api.ts     Tipos dos contratos da API
  utils/           Helpers puros
  App.tsx          Roteador principal
  main.tsx         Entry point
```
