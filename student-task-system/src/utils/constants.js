export const PRIORITY_LABELS = { high: 'High', medium: 'Medium', low: 'Low' };

// Avatar colour names are stored in the profile. Must match AVATAR_COLORS in
// supabase/functions/_shared/validate.ts
export const AVATAR_COLORS = {
  coral: '#f0587a',
  maroon: '#3b0d1b',
  blue: '#3b9be8',
  purple: '#8b5cd6',
  orange: '#f59a4a',
  green: '#2fbf8a',
};

export const SUBJECT_COLORS = ['pink', 'blue', 'purple', 'orange', 'green'];

export const initials = (name) =>
  (name || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'S';
