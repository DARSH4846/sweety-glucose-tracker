export default function BrandLogo({ size = 34, dark = false }) {
  const dropFill = dark ? '#FFFFFF' : 'url(#sweetyGrad)';
  const pulseStroke = dark ? '#6D28D9' : '#FFFFFF';

  return (
    <div className="brand">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sweetyGrad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
        <path
          d="M20 4C20 4 9 16.2 9 23.8C9 29.99 13.92 35 20 35C26.08 35 31 29.99 31 23.8C31 16.2 20 4 20 4Z"
          fill={dropFill}
        />
        <path
          d="M13 24H16.2L18 19.5L20.4 27.5L22.4 24H27"
          stroke={pulseStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div>
        <div className={dark ? 'brand-name light' : 'brand-name'}>Sweety</div>
        {!dark && <div className="brand-sub">Blood Glucose Tracker</div>}
      </div>
    </div>
  );
}
