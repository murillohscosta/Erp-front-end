import { env } from '@/config/env';

const ScaffoldPlaceholder = (): JSX.Element => {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <section className="card max-w-xl w-full p-8">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Etapa 1 — Base Estrutural
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-ink">ERP Omnichannel</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Scaffold do frontend pronto. As telas de Login e Gestão de Usuários serão integradas
          assim que a API estiver disponível.
        </p>
        <dl className="mt-6 grid grid-cols-1 gap-3 text-sm">
          <div className="flex justify-between border-b border-surface-border pb-2">
            <dt className="text-ink-muted">Stack</dt>
            <dd className="font-medium">Vite + React 18 + TypeScript + Tailwind</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">API Base URL</dt>
            <dd className="font-mono text-xs">{env.apiBaseUrl}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
};

export default ScaffoldPlaceholder;
