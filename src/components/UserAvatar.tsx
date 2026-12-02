import { Avatar, type AvatarProps } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/api/useMyAvatar';

/**
 * A person's picture: their photo when they have set one, else the default (their
 * initials on a colour from their name). Give it the user and it fetches the photo's
 * address itself.
 */
export function UserAvatar({
  user,
  ...rest
}: { user: { name: string; avatarKey?: string | null } } & Omit<AvatarProps, 'name' | 'src'>) {
  const src = useAvatarUrl(user.avatarKey);
  return <Avatar name={user.name} src={src} {...rest} />;
}
