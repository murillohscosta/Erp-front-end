import type { ApiErrorCode } from '@/types/api';

const MESSAGES: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'Dados inválidos. Verifique os campos destacados.',
  INVALID_CREDENTIALS: 'Email ou senha incorretos.',
  ACCOUNT_DISABLED: 'Conta desativada. Entre em contato com o administrador.',
  ACCOUNT_LOCKED: 'Conta temporariamente bloqueada por excesso de tentativas. Tente novamente em 15 minutos.',
  TOKEN_EXPIRED: 'Sessão expirada. Faça login novamente.',
  TOKEN_INVALID: 'Sessão inválida. Faça login novamente.',
  REFRESH_TOKEN_EXPIRED: 'Sessão expirada. Faça login novamente.',
  INSUFFICIENT_PERMISSIONS: 'Você não possui permissão para executar esta ação.',
  RESOURCE_NOT_FOUND: 'Recurso não encontrado.',
  RESOURCE_CONFLICT: 'Conflito ao processar a operação.',
  RATE_LIMIT_EXCEEDED: 'Muitas requisições em pouco tempo. Aguarde alguns instantes.',
  INTERNAL_ERROR: 'Erro interno do servidor. Tente novamente em instantes.',
  INSUFFICIENT_STOCK: 'Estoque insuficiente para realizar a saída.',
  DOCUMENT_INVALID: 'CPF ou CNPJ inválido.',
  ORDER_NOT_EDITABLE: 'Pedido não pode ser editado no status atual.',
  INVALID_TRANSITION: 'Transição de status inválida para este pedido.',
};

export const friendlyErrorMessage = (
  code: string | undefined,
  fallback = 'Não foi possível processar a requisição.',
): string => {
  if (!code) return fallback;
  return MESSAGES[code as ApiErrorCode] ?? fallback;
};
