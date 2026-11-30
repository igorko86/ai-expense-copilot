'use client';

import { useState, useEffect, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { Send, Bot, Wallet, LogOut } from 'lucide-react';

const TOKEN_KEY = 'expense_copilot_token';
const EMAIL_KEY = 'expense_copilot_email';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [isRegister, setIsRegister] = useState(false);
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [input, setInput] = useState('');

  useEffect(() => {
    setToken(localStorage.getItem(TOKEN_KEY));
    setEmail(localStorage.getItem(EMAIL_KEY));
  }, []);

  // Передаємо актуальний Bearer-токен у BFF-роут /api/chat
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }),
    [token]
  );

  const { messages, sendMessage, status, setMessages } = useChat({
    transport,
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formEmail, password: formPassword }),
      });
      if (!res.ok) throw new Error('Помилка авторизації');
      const data = await res.json();
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(EMAIL_KEY, data.email);
      setToken(data.token);
      setEmail(data.email);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Помилка входу');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
    setToken(null);
    setEmail(null);
    setMessages([]);
  };

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput('');
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-xl shadow-md p-6 border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="text-blue-600" size={24} />
            <h2 className="text-xl font-bold text-slate-800">
              {isRegister ? 'Реєстрація (Next.js)' : 'Вхід в AI Expense Copilot'}
            </h2>
          </div>

          <form onSubmit={handleAuth} className="flex flex-col gap-3">
            <input
              type="email"
              placeholder="Email"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              required
              className="p-2.5 border border-slate-300 rounded-lg text-sm text-slate-800"
            />
            <input
              type="password"
              placeholder="Пароль"
              value={formPassword}
              onChange={(e) => setFormPassword(e.target.value)}
              required
              minLength={6}
              className="p-2.5 border border-slate-300 rounded-lg text-sm text-slate-800"
            />
            {authError && <p className="text-red-600 text-sm">{authError}</p>}
            <button
              type="submit"
              className="p-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 cursor-pointer"
            >
              {isRegister ? 'Зареєструватися' : 'Увійти'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setAuthError(null);
            }}
            className="mt-4 text-sm text-blue-600 underline cursor-pointer"
          >
            {isRegister ? 'Вже є акаунт? Увійти' : 'Немає акаунта? Зареєструватися'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 flex justify-center">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-md p-6 flex flex-col h-[80vh]">
        {/* Шапка */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Wallet className="text-blue-600" size={28} />
            <div>
              <h1 className="text-xl font-bold text-slate-800">AI Expense Copilot</h1>
              <p className="text-xs text-slate-500">Next.js App Router + Vercel AI SDK + Java Spring AI</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-600">{email}</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut size={14} />
              Вийти
            </button>
          </div>
        </div>

        {/* Вікно чату */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 mt-10 text-sm">
              Запитай мене про твої витрати з бази PostgreSQL (наприклад: «Скільки я витратив на їжу?»)
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-800 border border-slate-200'
                }`}
              >
                {m.parts.map((part, idx) =>
                  part.type === 'text' ? <span key={idx}>{part.text}</span> : null
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Bot size={16} className="animate-bounce" />
              Java Spring AI аналізує дані...
            </div>
          )}
        </div>

        {/* Форма відправки */}
        <form onSubmit={handleSubmit} className="pt-4 border-t border-slate-200 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Напиши запитання..."
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 text-slate-800"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-700 disabled:bg-slate-400 cursor-pointer"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </main>
  );
}
