import React from 'react';

interface IconProps {
  active?: boolean;
  className?: string;
}

export const ChristmasHomeIcon: React.FC<IconProps> = ({ active = false, className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} overflow-visible`}
    aria-hidden="true"
  >
    {/* Chimney */}
    <path d="M19.2 6.8V10.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    {/* Vividly rising smoke puffs */}
    <circle cx="19.6" cy="5.4" r="1.45" fill="currentColor" className="anim-smoke-a" />
    <circle cx="20.4" cy="5.2" r="1.2" fill="#fde68a" className="anim-smoke-b" />

    {/* Snow-draped gable roof */}
    <path
      d="M3.5 13.5L13.3 5.4C13.7 5.05 14.3 5.05 14.7 5.4L24.5 13.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 12.1C7.4 13.2 9.4 11.4 11.3 9.7C12.8 8.4 15.2 8.4 16.7 9.7C18.6 11.4 20.6 13.2 22.5 12.1"
      stroke={active ? '#fff8eb' : 'currentColor'}
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity={active ? 0.95 : 0.7}
    />
    {/* Cabin walls */}
    <path
      d="M6.8 12.8V21.5C6.8 22.3 7.45 23 8.25 23H19.75C20.55 23 21.2 22.3 21.2 21.5V12.8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Arched hearth doorway */}
    <path
      d="M11 23V17.4C11 15.75 12.35 14.4 14 14.4C15.65 14.4 17 15.75 17 17.4V23"
      fill="rgba(251, 146, 60, 0.25)"
      stroke={active ? '#ffd699' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    {/* Dancing flame inside the hearth doorway */}
    <path
      d="M14 15.7C14 15.7 16.2 18.6 16.2 20.4C16.2 21.8 15.2 22.8 14 22.8C12.8 22.8 11.8 21.8 11.8 20.4C11.8 18.6 14 15.7 14 15.7Z"
      fill="#fbbf24"
      className="anim-hearth-flame"
    />
    {/* Holly berry */}
    <circle
      cx="14"
      cy="10.7"
      r="1.25"
      fill={active ? '#f87171' : '#fca5a5'}
      className="anim-core-pulse"
    />
  </svg>
);

export const ChristmasSearchIcon: React.FC<IconProps> = ({ active = false, className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} overflow-visible`}
    aria-hidden="true"
  >
    {/* Actively sweeping magnifying glass */}
    <g className="anim-search-sweep">
      <circle
        cx="12.5"
        cy="12.5"
        r="7.4"
        fill={active ? 'rgba(255, 212, 140, 0.2)' : 'rgba(255, 212, 140, 0.06)'}
        stroke="currentColor"
        strokeWidth="1.85"
      />
      {/* Spinning & pulsing 4-point Bethlehem star inside lens */}
      <path
        d="M12.5 7.4L13.55 11.45L17.6 12.5L13.55 13.55L12.5 17.6L11.45 13.55L7.4 12.5L11.45 11.45L12.5 7.4Z"
        fill={active ? '#fde047' : '#fcd34d'}
        className="anim-star-spin"
      />
      {/* Handle */}
      <path d="M18.1 18.1L23.4 23.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      {/* Pine sprig & red winter berry */}
      <path
        d="M19.8 16.8C21.2 15.6 22.8 15.6 23.8 16.2"
        stroke={active ? '#6ee7b7' : '#86efac'}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="19.3" cy="17.8" r="1.45" fill="#f87171" />
    </g>
  </svg>
);

export const ChristmasSettingsIcon: React.FC<IconProps> = ({ active = false, className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} overflow-visible`}
    aria-hidden="true"
  >
    {/* Clearly rotating precision gear + 6-point snowflake */}
    <g className="anim-gear-spin">
      <path
        d="M14 3.8V6.2M14 21.8V24.2M3.8 14H6.2M21.8 14H24.2M6.8 6.8L8.5 8.5M19.5 19.5L21.2 21.2M21.2 6.8L19.5 8.5M8.5 19.5L6.8 21.2"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <circle
        cx="14"
        cy="14"
        r="7.4"
        fill={active ? 'rgba(255, 212, 140, 0.16)' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M14 9.2V18.8M9.8 11.6L18.2 16.4M18.2 11.6L9.8 16.4"
        stroke={active ? '#fde68a' : 'currentColor'}
        strokeWidth="1.55"
        strokeLinecap="round"
      />
    </g>
    {/* Pulsing crystal center */}
    <circle
      cx="14"
      cy="14"
      r="1.7"
      fill={active ? '#fde047' : '#fcd34d'}
      className="anim-core-pulse"
    />
  </svg>
);

export const ChristmasAccountIcon: React.FC<IconProps> = ({ active = false, className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} overflow-visible`}
    aria-hidden="true"
  >
    {/* Playfully dancing & tilting Santa hat */}
    <g className="anim-santa-hat">
      <path
        d="M9.4 10.6C9.9 7.2 12.2 5.2 15.6 5.4C17.8 5.5 19.5 6.8 20.5 8.8"
        fill={active ? 'rgba(248, 113, 113, 0.48)' : 'rgba(248, 113, 113, 0.28)'}
        stroke="#fca5a5"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="21.3" cy="9.2" r="1.75" fill="#fff7eb" className="anim-pom-pom" />
      <rect
        x="8.2"
        y="9.9"
        width="11.2"
        height="2.6"
        rx="1.3"
        fill={active ? 'rgba(255, 248, 235, 0.92)' : 'rgba(255, 248, 235, 0.55)'}
        stroke="currentColor"
        strokeWidth="1.45"
      />
    </g>
    {/* Head */}
    <circle cx="13.8" cy="15.3" r="3.2" stroke="currentColor" strokeWidth="1.8" />
    {/* Cozy shoulders */}
    <path
      d="M7.2 23.2C7.9 20.4 10.5 19 13.8 19C17.1 19 19.7 20.4 20.4 23.2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);
