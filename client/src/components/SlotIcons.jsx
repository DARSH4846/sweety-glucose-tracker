// Colored slot icons matching Morning, Breakfast, Lunch, and Dinner

export function SlotIcon({ slot, size = 18 }) {
  if (slot === 'Morning (fasting)') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 4V6M5.5 7.5L7 9M18.5 7.5L17 9M4 16H20" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        <path d="M7.5 16A4.5 4.5 0 0 1 16.5 16" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.8" />
      </svg>
    );
  }
  if (slot === 'After breakfast') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 9H16V15A4 4 0 0 1 12 19H9A4 4 0 0 1 5 15V9Z"
          fill="#FDE68A"
          stroke="#B45309"
          strokeWidth="1.8"
        />
        <path d="M16 10H18A2 2 0 0 1 18 14H16" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (slot === 'After lunch') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 16H20" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 16A6 6 0 0 1 18 16" fill="#FCD34D" stroke="#D97706" strokeWidth="1.8" />
        <circle cx="12" cy="8.5" r="1.2" fill="#D97706" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M19 14.5A7 7 0 0 1 9.5 5A7 7 0 1 0 19 14.5Z"
        fill="#DDD6FE"
        stroke="#6D28D9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
