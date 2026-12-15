interface SoundIconProps {
  muted: boolean;
}

/**
 * A loudspeaker, crossed out while the sound is off.
 * @returns The icon.
 */
const SoundIcon = ({ muted }: SoundIconProps) => (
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
    <path d="M4 9.5v5h3.500l5 4v-13l-5 4z" />
    {muted
      ? <path d="M16.500 9.500l5 5M21.500 9.500l-5 5" />
      : <path d="M16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" />}
  </svg>
);

export default SoundIcon;
