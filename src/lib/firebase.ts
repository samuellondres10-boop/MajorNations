import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Region, TeamRecord, TeamStatus } from '../data/countries';
import type {
  SanitizedDriverRecord,
  SanitizedTeamPayload,
} from '../utils/registrationValidation';
import {
  isAuthorizedOrganizerAccount,
  ORGANIZER_EMAIL,
  type AdminFullRegistration,
  type AdminPrivateRoster,
} from '../utils/adminExport';

export { ORGANIZER_EMAIL };

export const FIRESTORE_DATABASE_ID: string = firebaseConfig.firestoreDatabaseId?.trim() ?? '';
if (!FIRESTORE_DATABASE_ID) {
  throw new Error('Missing firestoreDatabaseId in firebase-applet-config.json');
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  code: string;
  error: string;
  databaseId: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export class FirebaseOperationError extends Error {
  readonly code: string;
  readonly firebaseMessage: string;
  readonly databaseId: string;
  readonly operationType: OperationType;
  readonly path: string | null;

  constructor(
    code: string,
    firebaseMessage: string,
    databaseId: string,
    operationType: OperationType,
    path: string | null,
    serializedInfo: string,
  ) {
    super(serializedInfo);
    this.name = 'FirebaseOperationError';
    this.code = code;
    this.firebaseMessage = firebaseMessage;
    this.databaseId = databaseId;
    this.operationType = operationType;
    this.path = path;
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const rawCode =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : 'unknown';
  const rawMessage = error instanceof Error ? error.message : String(error);

  const errInfo: FirestoreErrorInfo = {
    code: rawCode,
    error: rawMessage,
    databaseId: FIRESTORE_DATABASE_ID,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new FirebaseOperationError(
    rawCode,
    rawMessage,
    FIRESTORE_DATABASE_ID,
    operationType,
    path,
    serialized,
  );
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isOrganizerUser(user: User | null): boolean {
  if (!user) return false;
  return isAuthorizedOrganizerAccount(user.email, user.emailVerified);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function toMillisOrNull(value: unknown): number | null {
  if (!value) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object') {
    const candidate = value as { toMillis?: () => number; seconds?: number };
    if (typeof candidate.toMillis === 'function') {
      return candidate.toMillis();
    }
    if (typeof candidate.seconds === 'number') {
      return candidate.seconds * 1000;
    }
  }
  return null;
}

function mapTeamDoc(id: string, data: Record<string, unknown>): TeamRecord {
  return {
    docId: id,
    countryCode: String(data.countryCode ?? id),
    countryName: String(data.countryName ?? ''),
    region: (data.region ?? 'Europa') as Region,
    teamTag: String(data.teamTag ?? ''),
    captainEmail: String(data.captainEmail ?? ''),
    captainGamertag: String(data.captainGamertag ?? ''),
    driverGamertags: Array.isArray(data.driverGamertags)
      ? data.driverGamertags.map(String)
      : [],
    driverCount: Number(data.driverCount ?? 0),
    status: (data.status ?? 'pendente') as TeamStatus,
    isPublic: Boolean(data.isPublic),
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMillisOrNull(data.createdAt),
    updatedAtMs: toMillisOrNull(data.updatedAt),
  };
}

function mapRosterDoc(code: string, data: Record<string, unknown>): AdminPrivateRoster {
  return {
    countryCode: String(data.countryCode ?? code),
    ownerId: String(data.ownerId ?? ''),
    captainEmail: String(data.captainEmail ?? ''),
    notes: String(data.notes ?? ''),
    drivers: Array.isArray(data.drivers) ? (data.drivers as SanitizedDriverRecord[]) : [],
    createdAtMs: toMillisOrNull(data.createdAt),
    updatedAtMs: toMillisOrNull(data.updatedAt),
  };
}

function mapInlineRoster(
  fallbackCode: string,
  data: Record<string, unknown>,
): AdminPrivateRoster | null {
  if (!Array.isArray(data.drivers) || data.drivers.length === 0) {
    return null;
  }
  return {
    countryCode: String(data.countryCode ?? fallbackCode),
    ownerId: String(data.ownerId ?? 'public'),
    captainEmail: String(data.captainEmail ?? ''),
    notes: String(data.notes ?? ''),
    drivers: data.drivers as SanitizedDriverRecord[],
    createdAtMs: toMillisOrNull(data.createdAt),
    updatedAtMs: toMillisOrNull(data.updatedAt),
  };
}

/**
 * Admin-only query: lists all registered national teams.
 */
export async function listAllTeamsForAdmin(): Promise<TeamRecord[]> {
  const path = 'teams';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapTeamDoc(docSnap.id, docSnap.data()))
      .sort(
        (a, b) =>
          (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0) ||
          a.countryName.localeCompare(b.countryName, 'pt-BR'),
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin-only real-time listener: streams all registered teams from `teams` and maps
 * inline 6-driver data immediately (falling back to legacy `teams/{docId}/private/roster`
 * only for historical docs that predate inline storage).
 */
export function subscribeAllRegistrationsForAdmin(
  onData: (entries: AdminFullRegistration[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const path = 'teams';
  const q = query(collection(db, path), limit(100));
  const legacyRosterCache = new Map<
    string,
    { updatedAtMs: number | null; roster: AdminPrivateRoster | null }
  >();
  let active = true;
  let version = 0;

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      if (!active) return;
      const currentVersion = ++version;

      const parsed = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data();
          const team = mapTeamDoc(docSnap.id, data);
          const inlineRoster = mapInlineRoster(team.countryCode, data);
          return { team, inlineRoster };
        })
        .sort(
          (a, b) =>
            (b.team.createdAtMs ?? 0) - (a.team.createdAtMs ?? 0) ||
            a.team.countryName.localeCompare(b.team.countryName, 'pt-BR'),
        );

      const liveIds = new Set(parsed.map((item) => item.team.docId ?? item.team.countryCode));
      for (const cachedId of legacyRosterCache.keys()) {
        if (!liveIds.has(cachedId)) {
          legacyRosterCache.delete(cachedId);
        }
      }

      const toFetchLegacy: TeamRecord[] = [];
      const initialEntries: AdminFullRegistration[] = parsed.map(({ team, inlineRoster }) => {
        if (inlineRoster) {
          return {
            team,
            roster: inlineRoster,
            rosterLoading: false,
          };
        }

        const recordId = team.docId ?? team.countryCode;
        const cached = legacyRosterCache.get(recordId);
        const isFresh =
          cached !== undefined &&
          cached.updatedAtMs === (team.updatedAtMs ?? null) &&
          cached.roster !== null;

        if (!isFresh) {
          toFetchLegacy.push(team);
        }
        return {
          team,
          roster: cached?.roster ?? null,
          rosterLoading: !isFresh,
        };
      });

      onData(initialEntries);

      if (toFetchLegacy.length === 0) return;

      void Promise.allSettled(
        toFetchLegacy.map(async (team) => {
          const recordId = team.docId ?? team.countryCode;
          const rosterSnap = await getDoc(doc(db, 'teams', recordId, 'private', 'roster'));
          const roster = rosterSnap.exists()
            ? mapRosterDoc(team.countryCode, rosterSnap.data())
            : null;
          legacyRosterCache.set(recordId, {
            updatedAtMs: team.updatedAtMs ?? null,
            roster,
          });
        }),
      ).then(() => {
        if (!active || currentVersion !== version) return;
        const hydrated: AdminFullRegistration[] = parsed.map(({ team, inlineRoster }) => {
          if (inlineRoster) {
            return { team, roster: inlineRoster, rosterLoading: false };
          }
          const recordId = team.docId ?? team.countryCode;
          return {
            team,
            roster: legacyRosterCache.get(recordId)?.roster ?? null,
            rosterLoading: false,
          };
        });
        onData(hydrated);
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped);
      }
    },
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export type PrivateRosterRecord = AdminPrivateRoster;

export async function getPrivateRoster(
  teamId: string,
): Promise<PrivateRosterRecord | null> {
  const path = `teams/${teamId}`;
  try {
    const teamSnap = await getDoc(doc(db, 'teams', teamId));
    if (teamSnap.exists()) {
      const inline = mapInlineRoster(teamId, teamSnap.data());
      if (inline) return inline;
    }
    const legacySnap = await getDoc(doc(db, 'teams', teamId, 'private', 'roster'));
    if (!legacySnap.exists()) return null;
    return mapRosterDoc(teamId, legacySnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Direct public registration write using `addDoc(collection(db, 'teams'), ...)` with ZERO
 * prior `getDoc` reads and ZERO auth checks. Admin edits update the existing document by ID.
 */
export async function submitNationalRegistration(
  teamPayload: SanitizedTeamPayload,
  existingDocId: string | null = null,
): Promise<void> {
  const path = existingDocId ? `teams/${existingDocId}` : 'teams';

  try {
    if (existingDocId) {
      await updateDoc(doc(db, 'teams', existingDocId), {
        teamTag: teamPayload.teamTag,
        captainEmail: teamPayload.captainEmail,
        captainGamertag: teamPayload.captainGamertag,
        driverGamertags: teamPayload.driverGamertags,
        drivers: teamPayload.drivers,
        driverCount: teamPayload.driverCount,
        notes: teamPayload.notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(collection(db, 'teams'), {
        ...teamPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingDocId ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function updateTeamStatusAsOrganizer(
  teamId: string,
  status: TeamStatus,
): Promise<void> {
  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNationalRegistration(teamId: string): Promise<void> {
  const path = `teams/${teamId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'teams', teamId, 'private', 'roster'));
    batch.delete(doc(db, 'teams', teamId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
