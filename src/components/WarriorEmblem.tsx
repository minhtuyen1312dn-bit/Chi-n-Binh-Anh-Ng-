import React from 'react';
import { EmblemId, MedalTier } from '../types/game';

export const EMBLEM_OPTIONS: Array<{ id: EmblemId; label: string; color: string; bg: string }> = [
  { id: 'lion', label: 'Sư Tử Vàng', color: '#B45309', bg: '#FEF3C7' },
  { id: 'eagle', label: 'Đại Bàng Lam', color: '#1D4ED8', bg: '#DBEAFE' },
  { id: 'wolf', label: 'Sói Bạc', color: '#334155', bg: '#E2E8F0' },
  { id: 'phoenix', label: 'Phượng Hoàng', color: '#B91C1C', bg: '#FEE2E2' },
  { id: 'dragon', label: 'Rồng Lục Bảo', color: '#047857', bg: '#D1FAE5' },
  { id: 'shield', label: 'Khiên Thép', color: '#1E293B', bg: '#CBD5E1' },
];

export function WarriorEmblem({
  emblem,
  size = 40,
  className = '',
}: {
  emblem: EmblemId;
  size?: number;
  className?: string;
}) {
  const meta = EMBLEM_OPTIONS.find((e) => e.id === emblem) ?? EMBLEM_OPTIONS[0];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={meta.label}
    >
      {/* Heraldic Shield Frame */}
      <path
        d="M24 4L40 10V23C40 33.4 33.1 40.9 24 44C14.9 40.9 8 33.4 8 23V10L24 4Z"
        fill={meta.bg}
        stroke={meta.color}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Emblem Motif */}
      {emblem === 'lion' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 18L20 13L24 16L28 13L31 18" fill={meta.color} fillOpacity="0.16" />
          <circle cx="24" cy="25" r="7" fill="white" />
          <circle cx="21.5" cy="24" r="1" fill={meta.color} />
          <circle cx="26.5" cy="24" r="1" fill={meta.color} />
          <path d="M22.5 27.5L24 29L25.5 27.5" />
        </g>
      )}
      {emblem === 'eagle' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 21C16 17 20 17 24 20C28 17 32 17 35 21L31 27L24 24L17 27L13 21Z" fill={meta.color} fillOpacity="0.15" />
          <path d="M24 14V34" />
          <path d="M20 32L24 35L28 32" />
        </g>
      )}
      {emblem === 'wolf' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 16L20 20H28L32 16L31 27L24 34L17 27L16 16Z" fill="white" />
          <path d="M21 24H22.5M25.5 24H27" />
          <path d="M22.5 29L24 30.5L25.5 29" />
        </g>
      )}
      {emblem === 'phoenix' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 13C27 17 31 19 34 18C32 24 29 27 24 34C19 27 16 24 14 18C17 19 21 17 24 13Z" fill={meta.color} fillOpacity="0.16" />
          <path d="M24 19V30" />
          <path d="M20 24L24 21L28 24" />
        </g>
      )}
      {emblem === 'dragon' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 16L24 13L31 16L29 24L33 28L24 35L15 28L19 24L17 16Z" fill={meta.color} fillOpacity="0.16" />
          <path d="M21 22L24 25L27 22" />
          <path d="M24 25V31" />
        </g>
      )}
      {emblem === 'shield' && (
        <g stroke={meta.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 16L32 32" />
          <path d="M32 16L16 32" />
          <circle cx="24" cy="24" r="4.5" fill="white" />
        </g>
      )}
    </svg>
  );
}

export const MEDAL_META: Record<
  MedalTier,
  {
    name: string;
    shortName: string;
    primary: string;
    secondary: string;
    ribbon: string;
    description: string;
  }
> = {
  bronze: {
    name: 'Huy chương Đồng',
    shortName: 'Đồng',
    primary: '#B45309',
    secondary: '#FDE68A',
    ribbon: '#78350F',
    description: 'Đạt từ 60% số câu trả lời đúng tại Vòng 1 (Khởi Trận).',
  },
  silver: {
    name: 'Huy chương Bạc',
    shortName: 'Bạc',
    primary: '#475569',
    secondary: '#E2E8F0',
    ribbon: '#1E293B',
    description: 'Đạt từ 65% số câu trả lời đúng tại Vòng 2 (Xung Phong).',
  },
  gold: {
    name: 'Huy chương Vàng',
    shortName: 'Vàng',
    primary: '#D97706',
    secondary: '#FEF08A',
    ribbon: '#92400E',
    description: 'Đạt từ 70% số câu trả lời đúng tại Vòng 3 (Quyết Chiến).',
  },
  commander: {
    name: 'Vương miện Thủ Lĩnh',
    shortName: 'Thủ Lĩnh',
    primary: '#14213D',
    secondary: '#F59E0B',
    ribbon: '#B45309',
    description: 'Chiến binh dẫn đầu bảng tổng sắp chung cuộc sau 3 vòng thi đấu.',
  },
};

export function MedalIcon({
  tier,
  size = 36,
  locked = false,
  className = '',
}: {
  tier: MedalTier;
  size?: number;
  locked?: boolean;
  className?: string;
}) {
  const meta = MEDAL_META[tier];

  if (tier === 'commander') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={meta.name}
      >
        <circle
          cx="24"
          cy="24"
          r="21"
          fill={locked ? '#F1F5F9' : '#14213D'}
          stroke={locked ? '#CBD5E1' : '#F59E0B'}
          strokeWidth="2.5"
        />
        <path
          d="M12 31L14.5 18L20.5 24L24 15L27.5 24L33.5 18L36 31H12Z"
          fill={locked ? '#CBD5E1' : '#F59E0B'}
          stroke={locked ? '#94A3B8' : '#FEF3C7'}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect
          x="13"
          y="33"
          width="22"
          height="3"
          rx="1.5"
          fill={locked ? '#CBD5E1' : '#FDE68A'}
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={meta.name}
    >
      {/* Top Ribbon */}
      <path
        d="M17 5H31L28 17H20L17 5Z"
        fill={locked ? '#CBD5E1' : meta.ribbon}
      />
      {/* Metallic Disc */}
      <circle
        cx="24"
        cy="29"
        r="14"
        fill={locked ? '#F1F5F9' : meta.secondary}
        stroke={locked ? '#94A3B8' : meta.primary}
        strokeWidth="2.6"
      />
      <circle
        cx="24"
        cy="29"
        r="10"
        fill="none"
        stroke={locked ? '#CBD5E1' : meta.primary}
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      {/* Star Center */}
      <path
        d="M24 21.5L26.2 26L31.2 26.7L27.6 30.2L28.5 35.1L24 32.8L19.5 35.1L20.4 30.2L16.8 26.7L21.8 26L24 21.5Z"
        fill={locked ? '#CBD5E1' : meta.primary}
      />
    </svg>
  );
}
