import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules allows public create on teams without login while restricting all reads/updates/deletes strictly to admin', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // Global catch-all default deny
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // Every collection in blueprint has a match block
  assert.ok(blueprint.firestore['/teams/{teamId}']);
  assert.ok(blueprint.firestore['/teams/{teamId}/private/{docId}']);
  assert.ok(blueprint.firestore['/admins/{uid}']);
  assert.match(rules, /match \/teams\/\{teamId\}/);
  assert.match(rules, /match \/private\/\{docId\}/);
  assert.match(rules, /match \/\{path=\*\*\}\/private\/\{docId\}/);
  assert.match(rules, /match \/admins\/\{uid\}/);

  // Direct public create on teams collection
  assert.match(rules, /allow create: if true;/);

  // Strictly admin-only get, list, update, delete on teams (zero public PII exposure)
  assert.match(rules, /allow get: if isAdmin\(\);/);
  assert.match(rules, /allow list: if isAdmin\(\);/);
  assert.match(rules, /allow update: if isAdmin\(\);/);
  assert.match(rules, /allow delete: if isAdmin\(\);/);

  // Admin email check still guards against email spoofing
  assert.match(
    rules,
    /request\.auth\.token\.email_verified == true && request\.auth\.token\.email == 'samuellondres10@gmail\.com'/,
  );
});

test('src/lib/firebase.ts initializes named Firestore databaseId and saves public registrations directly via addDoc without prior getDoc', () => {
  const firebaseSource = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/firebase.ts'), 'utf8');
  const config = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8'),
  );

  assert.ok(typeof config.firestoreDatabaseId === 'string' && config.firestoreDatabaseId.length > 0);
  assert.match(firebaseSource, /export const FIRESTORE_DATABASE_ID: string = firebaseConfig\.firestoreDatabaseId/);
  assert.match(firebaseSource, /export const db = getFirestore\(app, FIRESTORE_DATABASE_ID\);/);
  assert.doesNotMatch(firebaseSource, /getFirestore\(\s*app\s*\)/);

  // Verify submitNationalRegistration uses addDoc directly with zero prior getDoc
  const submitFnMatch = firebaseSource.match(
    /export async function submitNationalRegistration[\s\S]*?\n\}/,
  );
  assert.ok(submitFnMatch, 'submitNationalRegistration function must exist');
  assert.match(submitFnMatch[0], /await addDoc\(collection\(db, 'teams'\),/);
  assert.doesNotMatch(submitFnMatch[0], /\bgetDoc\b|\bgetDocs\b/);
});
