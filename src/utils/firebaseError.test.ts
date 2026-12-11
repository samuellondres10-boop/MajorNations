import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFirebaseErrorDetails,
  formatAuthCurrentUserDiagnostic,
  isPopupClosedByUserError,
  isUnauthorizedDomainError,
} from './firebaseError';

test('extractFirebaseErrorDetails extracts code and message from native FirebaseError', () => {
  const fakeFirebaseErr = Object.assign(
    new Error('Missing or insufficient permissions.'),
    { code: 'permission-denied' },
  );
  const details = extractFirebaseErrorDetails(fakeFirebaseErr);
  assert.equal(details.code, 'permission-denied');
  assert.equal(details.message, 'Missing or insufficient permissions.');
});

test('extractFirebaseErrorDetails extracts code, firebaseMessage, path, and databaseId from wrapped operation error', () => {
  const wrapped = Object.assign(new Error('{"error":"..."}'), {
    code: 'permission-denied',
    firebaseMessage: 'FirebaseError: Missing or insufficient permissions.',
    path: 'teams/BR',
    operationType: 'create',
    databaseId: 'ai-studio-6b963de2-491f-46f6-bd9a-1d05c60abadf',
  });
  const details = extractFirebaseErrorDetails(wrapped);
  assert.equal(details.code, 'permission-denied');
  assert.equal(details.message, 'FirebaseError: Missing or insufficient permissions.');
  assert.equal(details.path, 'teams/BR');
  assert.equal(details.operationType, 'create');
  assert.equal(details.databaseId, 'ai-studio-6b963de2-491f-46f6-bd9a-1d05c60abadf');
});

test('extractFirebaseErrorDetails parses JSON-serialized FirestoreErrorInfo fallback', () => {
  const jsonErr = new Error(
    JSON.stringify({
      code: 'failed-precondition',
      error: 'The query requires an index.',
      databaseId: 'ai-studio-6b963de2-491f-46f6-bd9a-1d05c60abadf',
      operationType: 'list',
      path: 'teams',
    }),
  );
  const details = extractFirebaseErrorDetails(jsonErr);
  assert.equal(details.code, 'failed-precondition');
  assert.equal(details.message, 'The query requires an index.');
  assert.equal(details.path, 'teams');
  assert.equal(details.databaseId, 'ai-studio-6b963de2-491f-46f6-bd9a-1d05c60abadf');
});

test('formatAuthCurrentUserDiagnostic returns email when logged in or NULL (NÃO LOGADO)', () => {
  assert.equal(
    formatAuthCurrentUserDiagnostic({ email: 'samuellondres10@gmail.com' }),
    'samuellondres10@gmail.com',
  );
  assert.equal(formatAuthCurrentUserDiagnostic(null), 'NULL (NÃO LOGADO)');
  assert.equal(formatAuthCurrentUserDiagnostic({ email: null }), 'NULL (NÃO LOGADO)');
});

test('isUnauthorizedDomainError and isPopupClosedByUserError detect Google popup auth codes', () => {
  assert.equal(
    isUnauthorizedDomainError({
      code: 'auth/unauthorized-domain',
      message: 'This domain is not authorized for OAuth operations.',
    }),
    true,
  );
  assert.equal(
    isUnauthorizedDomainError({
      code: 'permission-denied',
      message: 'Missing or insufficient permissions.',
    }),
    false,
  );
  assert.equal(
    isPopupClosedByUserError({
      code: 'auth/popup-closed-by-user',
      message: 'Firebase: Error (auth/popup-closed-by-user).',
    }),
    true,
  );
});
