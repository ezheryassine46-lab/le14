export function PlusIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M8 3V13M3 8H13" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function MinusIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M3 8H13" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon({ className = 'w-4 h-4', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.25" stroke={stroke} strokeWidth="1.5" />
      <path d="M12 12L15.75 15.75" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 6L8 10L12 6"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TableIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M2.5 6.5H15.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4.5 6.5V14.5M13.5 6.5V14.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 6.5V12.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function BagIcon({ className = 'w-4 h-4', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4.25 6.25H13.75L14.5 14.5A1.5 1.5 0 0 1 13 16.1H5A1.5 1.5 0 0 1 3.5 14.5L4.25 6.25Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 6.25V4.75A2.5 2.5 0 0 1 11.5 4.75V6.25"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckIcon({ className = 'w-5 h-5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" stroke={stroke} strokeWidth="1.5" />
      <path
        d="M6.5 10.2L8.9 12.6L13.7 7.6"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SparkleIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 1.75L9.55 6.45L14.25 8L9.55 9.55L8 14.25L6.45 9.55L1.75 8L6.45 6.45L8 1.75Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VolumeOnIcon({ className = 'w-4 h-4', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3.5 7H6.5L10.5 3.75V14.25L6.5 11H3.5A1 1 0 0 1 2.5 10V8A1 1 0 0 1 3.5 7Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13 6.5A3.5 3.5 0 0 1 13 11.5M15 4.5A6.2 6.2 0 0 1 15 13.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VolumeOffIcon({ className = 'w-4 h-4', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3.5 7H6.5L10.5 3.75V14.25L6.5 11H3.5A1 1 0 0 1 2.5 10V8A1 1 0 0 1 3.5 7Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13 7L16.5 10.5M16.5 7L13 10.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ClockIcon({ className = 'w-3.5 h-3.5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6" stroke={stroke} strokeWidth="1.5" />
      <path d="M8 4.8V8.2L10.2 9.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LockIcon({ className = 'w-5 h-5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="4" y="9" width="12" height="8.5" rx="2.5" stroke={stroke} strokeWidth="1.5" />
      <path
        d="M6.8 9V6.8A3.2 3.2 0 0 1 13.2 6.8V9"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BackspaceIcon({ className = 'w-5 h-5', stroke = 'currentColor' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7.5 4.5H16A1.5 1.5 0 0 1 17.5 6V14A1.5 1.5 0 0 1 16 15.5H7.5L2.5 10L7.5 4.5Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10.5 8L14 11.5M14 8L10.5 11.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
