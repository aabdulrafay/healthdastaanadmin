import { apiErrors } from '@/messages/en.json';

export function errorMessage(code: unknown) {
  const messages: Record<string, string> = apiErrors;
  return typeof code === 'string' && Object.hasOwn(messages, code)
    ? messages[code]
    : messages.fallback;
}
