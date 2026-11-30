import { createUIMessageStream, createUIMessageStreamResponse } from 'ai';

export async function POST(req: Request) {
  // 1. Дістаємо JWT-токен із запиту браузера
  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return new Response('Unauthorized: Missing token', { status: 401 });
  }

  const { messages } = await req.json();
  const lastMessage = messages[messages.length - 1];

  const question = lastMessage?.parts
    ? lastMessage.parts
        .filter((p: any) => p.type === 'text')
        .map((p: any) => p.text)
        .join('')
    : lastMessage?.content || '';

  const backendUrl = process.env.BACKEND_URL || 'http://localhost:8080';
  const javaBackendUrl = `${backendUrl}/api/ai/expenses/chat/stream?question=${encodeURIComponent(question)}&chatId=nextjs-session`;

  // 2. Пересилаємо запит разом із заголовком Authorization у Spring Boot
  const javaResponse = await fetch(javaBackendUrl, {
    method: 'GET',
    headers: {
      Authorization: authHeader,
      Accept: 'text/event-stream',
    },
  });

  if (!javaResponse.ok || !javaResponse.body) {
    return new Response('Java backend stream unavailable', { status: javaResponse.status || 502 });
  }

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const reader = javaResponse.body!.getReader();
      const decoder = new TextDecoder();
      const textId = crypto.randomUUID();
      let buffer = '';

      writer.write({ type: 'text-start', id: textId });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.replace(/\r$/, '');
          if (line.startsWith('data:')) {
            const token = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
            if (token) {
              writer.write({ type: 'text-delta', id: textId, delta: token });
            }
          }
        }
      }

      if (buffer.startsWith('data:')) {
        const token = buffer.startsWith('data: ') ? buffer.slice(6) : buffer.slice(5);
        if (token) {
          writer.write({ type: 'text-delta', id: textId, delta: token });
        }
      }

      writer.write({ type: 'text-end', id: textId });
    },
  });

  return createUIMessageStreamResponse({ stream });
}
