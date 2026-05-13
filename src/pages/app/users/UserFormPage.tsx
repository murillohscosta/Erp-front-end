import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { userService } from '@/services/userService';
import { friendlyErrorMessage } from '@/lib/errorMessages';
import type { ApiErrorResponse, RoleName } from '@/types/api';

const createSchema = z.object({
  email: z.string().email('Formato de email inválido'),
  name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres').max(120),
  password: z
    .string()
    .min(8, 'Senha deve ter no mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Deve conter ao menos uma maiúscula')
    .regex(/[a-z]/, 'Deve conter ao menos uma minúscula')
    .regex(/[0-9]/, 'Deve conter ao menos um dígito')
    .regex(/[^A-Za-z0-9]/, 'Deve conter ao menos um caractere especial'),
  roles: z.array(z.enum(['ADMIN', 'GESTOR', 'OPERADOR'])).min(1, 'Selecione ao menos uma role'),
  enabled: z.boolean(),
});

const editSchema = z.object({
  name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres').max(120),
  roles: z.array(z.enum(['ADMIN', 'GESTOR', 'OPERADOR'])).min(1, 'Selecione ao menos uma role'),
  enabled: z.boolean(),
});

type CreateFormData = z.infer<typeof createSchema>;

const ROLE_OPTIONS: RoleName[] = ['ADMIN', 'GESTOR', 'OPERADOR'];

export function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loadingUser, setLoadingUser] = useState(isEdit);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateFormData>({
    resolver: zodResolver(isEdit ? (editSchema as unknown as typeof createSchema) : createSchema),
    defaultValues: { roles: [], enabled: true },
  });

  const selectedRoles = watch('roles') as RoleName[];

  useEffect(() => {
    if (!isEdit || !id) return;
    setLoadingUser(true);
    userService
      .getUser(id)
      .then((user) => {
        setValue('name', user.name);
        setValue('roles', user.roles);
        setValue('enabled', user.enabled);
      })
      .catch(() => setServerError('Não foi possível carregar os dados do usuário.'))
      .finally(() => setLoadingUser(false));
  }, [id, isEdit, setValue]);

  function toggleRole(role: RoleName) {
    const current = selectedRoles ?? [];
    if (current.includes(role)) {
      setValue('roles', current.filter((r) => r !== role) as RoleName[]);
    } else {
      setValue('roles', [...current, role] as RoleName[]);
    }
  }

  async function onSubmit(data: CreateFormData) {
    setServerError(null);
    try {
      if (isEdit && id) {
        await userService.updateUser(id, {
          name: data.name,
          enabled: data.enabled,
          roles: data.roles as RoleName[],
        });
      } else {
        await userService.createUser({
          email: data.email,
          name: data.name,
          password: data.password,
          roles: data.roles as RoleName[],
        });
      }
      setSuccess(true);
      setTimeout(() => navigate('/users'), 1000);
    } catch (err) {
      setServerError(friendlyErrorMessage((err as ApiErrorResponse)?.code));
    }
  }

  if (loadingUser) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-xl">
      <button
        onClick={() => navigate('/users')}
        className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={16} />
        Voltar para Usuários
      </button>

      <h1 className="mb-6 text-2xl font-bold text-slate-900">
        {isEdit ? 'Editar Usuário' : 'Novo Usuário'}
      </h1>

      {serverError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {isEdit ? 'Usuário atualizado com sucesso!' : 'Usuário criado com sucesso!'}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {!isEdit && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              {...register('email')}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="email@empresa.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Nome</label>
          <input
            type="text"
            {...register('name')}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Nome completo"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        {!isEdit && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Senha</label>
            <input
              type="password"
              {...register('password')}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Senha@123"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Roles</label>
          <div className="flex flex-wrap gap-3">
            {ROLE_OPTIONS.map((role) => (
              <label key={role} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedRoles?.includes(role) ?? false}
                  onChange={() => toggleRole(role)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700">{role}</span>
              </label>
            ))}
          </div>
          {errors.roles && (
            <p className="mt-1 text-xs text-red-600">{errors.roles.message}</p>
          )}
        </div>

        <div>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              {...register('enabled')}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-slate-700">Conta ativa</span>
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSubmitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : isEdit ? (
              'Salvar alterações'
            ) : (
              'Criar usuário'
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
