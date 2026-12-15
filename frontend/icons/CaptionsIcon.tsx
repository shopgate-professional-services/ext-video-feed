interface CaptionsIconProps {
  isOff: boolean;
}

/**
 * The usual sign for captions, crossed out while they are off.
 * @returns The icon.
 */
const CaptionsIcon = ({ isOff }: CaptionsIconProps) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="3" y="5.500" width="18" height="13" rx="2" />
    <path d="M10.500 10.300a2 2 0 1 0 0 3.400M17 10.300a2 2 0 1 0 0 3.400" />
    {isOff ? <path d="M4 21.500L20 2.500" /> : null}
  </svg>
);

export default CaptionsIcon;
