import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { EmblemId, GameMode, MatchRecord, OptionLetter, Question } from '../types/game';

function clampString(val: string | null | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export async function ensureUserProfile(user: User): Promise<string[]> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const email = clampString(user.email, 254);
  const displayName = clampString(user.displayName, 120);
  const photoURL = clampString(user.photoURL, 500);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        disabledQuestionIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return [];
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const data = snap.data();
  const existingDisabled = Array.isArray(data.disabledQuestionIds)
    ? data.disabledQuestionIds.filter((id): id is string => typeof id === 'string').slice(0, 250)
    : [];

  // Only perform an update if Google profile metadata actually changed (avoids unnecessary writes)
  if (
    data.email !== email ||
    data.displayName !== displayName ||
    data.photoURL !== photoURL
  ) {
    try {
      await updateDoc(ref, {
        email,
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return existingDisabled;
}

export async function updateUserDisabledQuestionIds(
  uid: string,
  disabledIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  const bounded = disabledIds
    .map((id) => clampString(id, 200))
    .filter(Boolean)
    .slice(0, 250);

  try {
    await updateDoc(doc(db, 'users', uid), {
      disabledQuestionIds: bounded,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserCustomQuestions(uid: string): Promise<Question[]> {
  const path = `users/${uid}/customQuestions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'customQuestions'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const items: Array<{ createdAtMs: number; question: Question }> = [];

    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const createdAtMs =
        d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : 0;
      const type = d.type === 'written' ? 'written' : 'mcq';

      const question: Question = {
        id: String(d.id ?? docSnap.id),
        source: 'CUSTOM',
        sourceLabel: String(d.sourceLabel ?? 'Câu tự tạo'),
        numberLabel: String(d.numberLabel ?? 'Câu tùy chỉnh'),
        type,
        instruction: d.instruction ? String(d.instruction) : undefined,
        prompt: String(d.prompt ?? ''),
        dialogueLine: d.dialogueLine ? String(d.dialogueLine) : undefined,
        rewritePrefix: d.rewritePrefix ? String(d.rewritePrefix) : undefined,
        options:
          type === 'mcq'
            ? {
                A: String(d.optionA ?? ''),
                B: String(d.optionB ?? ''),
                C: String(d.optionC ?? ''),
                D: String(d.optionD ?? ''),
              }
            : undefined,
        correctOption:
          type === 'mcq' && ['A', 'B', 'C', 'D'].includes(String(d.correctOption))
            ? (d.correctOption as OptionLetter)
            : undefined,
        acceptedAnswers:
          type === 'written' && Array.isArray(d.acceptedAnswers)
            ? d.acceptedAnswers.map(String)
            : undefined,
        displayAnswer: String(d.displayAnswer ?? ''),
        isCustom: true,
      };
      items.push({ createdAtMs, question });
    });

    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items.map((item) => item.question);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserCustomQuestion(
  uid: string,
  question: Question
): Promise<Question> {
  const safeId = sanitizeId(question.id);
  const path = `users/${uid}/customQuestions/${safeId}`;

  const acceptedAnswers =
    question.type === 'written'
      ? (question.acceptedAnswers ?? [])
          .map((a) => clampString(a, 200))
          .filter(Boolean)
          .slice(0, 10)
      : [];

  const payload = {
    id: safeId,
    ownerId: uid,
    sourceLabel: clampString(question.sourceLabel || 'Câu tự tạo', 60),
    numberLabel: clampString(question.numberLabel || 'Câu tùy chỉnh', 40),
    type: question.type,
    instruction: clampString(question.instruction, 240),
    prompt: clampString(question.prompt, 600),
    dialogueLine: clampString(question.dialogueLine, 400),
    rewritePrefix: clampString(question.rewritePrefix, 200),
    optionA: question.type === 'mcq' ? clampString(question.options?.A, 240) : '',
    optionB: question.type === 'mcq' ? clampString(question.options?.B, 240) : '',
    optionC: question.type === 'mcq' ? clampString(question.options?.C, 240) : '',
    optionD: question.type === 'mcq' ? clampString(question.options?.D, 240) : '',
    correctOption: question.type === 'mcq' ? question.correctOption ?? 'A' : '',
    acceptedAnswers,
    displayAnswer: clampString(question.displayAnswer || acceptedAnswers[0] || 'A', 300),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'customQuestions', safeId), payload);
    return { ...question, id: safeId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserCustomQuestion(
  uid: string,
  questionId: string
): Promise<void> {
  const safeId = sanitizeId(questionId);
  const path = `users/${uid}/customQuestions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customQuestions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserMatchHistory(uid: string): Promise<MatchRecord[]> {
  const path = `users/${uid}/matchHistory`;
  try {
    const q = query(
      collection(db, 'users', uid, 'matchHistory'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const items: Array<{ createdAtMs: number; record: MatchRecord }> = [];

    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const createdAtMs =
        d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : 0;

      const record: MatchRecord = {
        id: String(d.id ?? docSnap.id),
        playedAt: String(d.playedAt ?? ''),
        mode: d.mode === 'solo' ? ('solo' as GameMode) : ('versus' as GameMode),
        leaderName: String(d.leaderName ?? ''),
        leaderEmblem: (['lion', 'eagle', 'wolf', 'phoenix', 'dragon', 'shield'].includes(
          String(d.leaderEmblem)
        )
          ? d.leaderEmblem
          : 'lion') as EmblemId,
        leaderScore: typeof d.leaderScore === 'number' ? d.leaderScore : 0,
        totalWarriors: typeof d.totalWarriors === 'number' ? d.totalWarriors : 1,
        sourcesUsed: Array.isArray(d.sourcesUsed) ? d.sourcesUsed.map(String) : [],
        warriors: [],
      };
      items.push({ createdAtMs, record });
    });

    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items.slice(0, 20).map((item) => item.record);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserMatchHistory(
  uid: string,
  record: MatchRecord
): Promise<MatchRecord> {
  const safeId = sanitizeId(record.id);
  const path = `users/${uid}/matchHistory/${safeId}`;

  const payload = {
    id: safeId,
    ownerId: uid,
    playedAt: clampString(record.playedAt, 60),
    mode: record.mode,
    leaderName: clampString(record.leaderName, 60),
    leaderEmblem: record.leaderEmblem,
    leaderScore: Math.max(0, Math.min(1000000, Math.round(record.leaderScore))),
    totalWarriors: Math.max(1, Math.min(6, Math.round(record.totalWarriors))),
    sourcesUsed: record.sourcesUsed
      .map((s) => clampString(s, 60))
      .filter(Boolean)
      .slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'matchHistory', safeId), payload);
    return { ...record, id: safeId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearUserMatchHistory(
  uid: string,
  records: MatchRecord[]
): Promise<void> {
  if (records.length === 0) return;
  const path = `users/${uid}/matchHistory`;
  try {
    const batch = writeBatch(db);
    records.forEach((rec) => {
      batch.delete(doc(db, 'users', uid, 'matchHistory', sanitizeId(rec.id)));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
