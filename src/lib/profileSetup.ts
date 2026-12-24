import type { DbArtist } from '../context/PlazzaDataContext';

export interface ProfileSetupStatus {
  hasCustomPfp: boolean;
  hasCustomBio: boolean;
  needsSetup: boolean;
}

export function getProfileSetupStatus(
  artist?: Pick<DbArtist, 'avatar_url' | 'bio_line_1'> | null,
): ProfileSetupStatus {
  const avatar = (artist?.avatar_url || '').trim();
  const hasCustomPfp = Boolean(
    avatar.length > 0 && !avatar.startsWith('/images/'),
  );
  const bio = (artist?.bio_line_1 || '').trim();
  const hasCustomBio = Boolean(
    bio.length > 0 && bio !== 'Creator on PLAZZA Music.',
  );

  return {
    hasCustomPfp,
    hasCustomBio,
    needsSetup: !hasCustomPfp || !hasCustomBio,
  };
}
