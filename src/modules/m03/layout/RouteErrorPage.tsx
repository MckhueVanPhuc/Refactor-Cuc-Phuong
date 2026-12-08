import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { logClientEvent } from '../../../shared/observability/clientLogger';
import { reportAppError } from '../../../shared/observability/errorReporter';
import { Banner } from '../../../shared/ui/Banner';
import { formatMessage } from '../messages/catalog';

// Thông điệp lỗi import() động của Chromium, Safari và Firefox
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Failed to fetch/i;

export function isChunkLoadError(error: unknown): boolean {
  return error instanceof Error && CHUNK_ERROR.test(error.message);
}

/**
 * `errorElement` của cây `/admin/*` (T046): màn không tải được vì mất mạng → MSG-NETWORK-FAILED
 * (M03 chỉ chạy online); lỗi khác → MSG-GENERIC. Chi tiết an toàn vào structured log và Error Tracker (BR-M03-L10).
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const messageKey = isChunkLoadError(error) ? 'MSG-NETWORK-FAILED' : 'MSG-GENERIC';

  useEffect(() => {
    logClientEvent('ERROR', 'm03/routes', messageKey, { error });
    reportAppError(error, {
      route: typeof window !== 'undefined' ? window.location.pathname : '/admin',
      messageKey,
    });
  }, [error, messageKey]);

  return (
    <main>
      <Banner tone="error">{formatMessage(messageKey)}</Banner>
    </main>
  );
}
