import { AVATAR_COLORS, initials } from '../utils/constants';

export default function Avatar({ name, color = 'coral', size = 'md' }) {
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ background: AVATAR_COLORS[color] || AVATAR_COLORS.coral }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
