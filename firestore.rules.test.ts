/**
 * Payload-First Security Test Specification for Chiến Binh Anh Ngữ Firestore Rules.
 * Verifies all 12 "Dirty Dozen" payloads are rejected with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of User Profile',
    operation: 'get',
    path: '/users/userA',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Create',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: false },
    payload: {
      uid: 'userA',
      email: 'a@gmail.com',
      displayName: 'User A',
      photoURL: '',
      disabledQuestionIds: [],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/userA',
    auth: { uid: 'userB', email: 'b@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Blanket Listing of Users Collection',
    operation: 'list',
    path: '/users',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing in Custom Question',
    operation: 'create',
    path: '/users/userA/customQuestions/custom-1',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      id: 'custom-1',
      ownerId: 'userB',
      sourceLabel: 'Câu tự tạo',
      numberLabel: 'Câu #1',
      type: 'mcq',
      instruction: '',
      prompt: 'My father usually ______ breakfast.',
      dialogueLine: '',
      rewritePrefix: '',
      optionA: 'prepares',
      optionB: 'prepare',
      optionC: 'preparing',
      optionD: 'prepared',
      correctOption: 'A',
      acceptedAnswers: [],
      displayAnswer: 'A. prepares',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection (isAdmin)',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      uid: 'userA',
      email: 'a@gmail.com',
      displayName: 'User A',
      photoURL: '',
      disabledQuestionIds: [],
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Forged Client Timestamp on Match History',
    operation: 'create',
    path: '/users/userA/matchHistory/match-1',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      id: 'match-1',
      ownerId: 'userA',
      playedAt: '10:00 · 01/01/2026',
      mode: 'versus',
      leaderName: 'Đội Sư Tử',
      leaderEmblem: 'lion',
      leaderScore: 500,
      totalWarriors: 2,
      sourcesUsed: ['Test 1'],
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning with Illegal Characters',
    operation: 'create',
    path: '/users/userA/customQuestions/bad$id!evil',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      id: 'bad$id!evil',
      ownerId: 'userA',
      prompt: 'Valid English prompt text here.',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/ghostUser/customQuestions/custom-1',
    auth: { uid: 'ghostUser', email: 'g@gmail.com', email_verified: true },
    payload: {
      id: 'custom-1',
      ownerId: 'ghostUser',
      prompt: 'Valid English prompt text here.',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable UID Tampering on Profile Update',
    operation: 'update',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      uid: 'userB',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on disabledQuestionIds Update',
    operation: 'update',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'a@gmail.com', email_verified: true },
    payload: {
      disabledQuestionIds: 'not-an-array',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-User Match History List Attempt',
    operation: 'list',
    path: '/users/userA/matchHistory',
    auth: { uid: 'userB', email: 'b@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
