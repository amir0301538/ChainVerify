import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { ShieldCheck } from 'lucide-react';
import { store, type RootState } from './store';

function HomePage() {
  const { title, phase } = useSelector((s: RootState) => s.app);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-10 w-10 text-[var(--cv-accent)]" aria-hidden />
        <h1 className="text-4xl font-semibold tracking-tight text-[var(--cv-ink)]">
          {title}
        </h1>
      </div>
      <p className="max-w-xl text-lg text-slate-700">
        Phase {phase} scaffold is online. Frontend shell with React Router, Redux
        Toolkit, and Tailwind is ready for later product phases.
      </p>
      <a
        className="inline-flex w-fit items-center rounded-md bg-[var(--cv-accent)] px-4 py-2 text-white transition hover:opacity-90"
        href="http://127.0.0.1:3000/api/docs"
        target="_blank"
        rel="noreferrer"
      >
        Open API docs
      </a>
    </main>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}
