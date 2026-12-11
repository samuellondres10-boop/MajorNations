export interface FirebaseErrorDiagnostic {
  code: string;
  message: string;
  path?: string | null;
  operationType?: string | null;
  databaseId?: string | null;
}

/**
 * Extracts real Firebase error.code, error.message, path, and databaseId from
 * FirebaseError, FirebaseOperationError, JSON-serialized FirestoreErrorInfo, or plain Error.
 */
export function extractFirebaseErrorDetails(err: unknown): FirebaseErrorDiagnostic {
  if (err && typeof err === 'object') {
    const record = err as {
      code?: unknown;
      firebaseMessage?: unknown;
      message?: unknown;
      path?: unknown;
      operationType?: unknown;
      databaseId?: unknown;
    };

    const directCode = typeof record.code === 'string' && record.code.trim() ? record.code.trim() : null;
    const directFirebaseMessage =
      typeof record.firebaseMessage === 'string' && record.firebaseMessage.trim()
        ? record.firebaseMessage.trim()
        : null;
    const directDatabaseId =
      typeof record.databaseId === 'string' && record.databaseId.trim()
        ? record.databaseId.trim()
        : null;

    if (directCode && directFirebaseMessage) {
      return {
        code: directCode,
        message: directFirebaseMessage,
        path: typeof record.path === 'string' ? record.path : null,
        operationType: typeof record.operationType === 'string' ? record.operationType : null,
        databaseId: directDatabaseId,
      };
    }

    const rawMessage = typeof record.message === 'string' ? record.message.trim() : '';

    // Parse JSON-serialized FirestoreErrorInfo if present
    if (rawMessage.startsWith('{') && rawMessage.endsWith('}')) {
      try {
        const parsed = JSON.parse(rawMessage) as {
          code?: unknown;
          error?: unknown;
          path?: unknown;
          operationType?: unknown;
          databaseId?: unknown;
        };
        const parsedCode =
          typeof parsed.code === 'string' && parsed.code.trim()
            ? parsed.code.trim()
            : directCode ?? 'unknown';
        const parsedMsg =
          typeof parsed.error === 'string' && parsed.error.trim()
            ? parsed.error.trim()
            : rawMessage;
        return {
          code: parsedCode,
          message: parsedMsg,
          path: typeof parsed.path === 'string' ? parsed.path : null,
          operationType: typeof parsed.operationType === 'string' ? parsed.operationType : null,
          databaseId:
            typeof parsed.databaseId === 'string' && parsed.databaseId.trim()
              ? parsed.databaseId.trim()
              : directDatabaseId,
        };
      } catch {
        // Fall through to plain message
      }
    }

    return {
      code: directCode ?? 'unknown',
      message: rawMessage || String(err),
      path: typeof record.path === 'string' ? record.path : null,
      operationType: typeof record.operationType === 'string' ? record.operationType : null,
      databaseId: directDatabaseId,
    };
  }

  return {
    code: 'unknown',
    message: typeof err === 'string' ? err : String(err ?? 'Unknown error'),
  };
}

export function formatAuthCurrentUserDiagnostic(
  currentUser: { email?: string | null } | null | undefined,
): string {
  return currentUser && currentUser.email ? currentUser.email : 'NULL (NÃO LOGADO)';
}

export function isUnauthorizedDomainError(details: FirebaseErrorDiagnostic): boolean {
  const combined = `${details.code} ${details.message}`.toLowerCase();
  return combined.includes('unauthorized-domain');
}

export function isPopupClosedByUserError(details: FirebaseErrorDiagnostic): boolean {
  const combined = `${details.code} ${details.message}`.toLowerCase();
  return combined.includes('popup-closed-by-user');
}
