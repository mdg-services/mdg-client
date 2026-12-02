import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { compressImage } from '@/lib/compressImage';
import { resolveFileType } from '@/lib/uploadAttachment';
import { useAuthStore } from '@/store/auth';
import type { PresignUploadResponse, User } from '@dk/shared/types';

/** What the server takes as a profile picture, and the most it takes (`/uploads/sign`, scope `avatar`). */
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/** The picked file is not a photo the server takes. */
export class AvatarFileError extends Error {}

/**
 * A picture's address, from its stored key. The address the server signs lasts 15
 * minutes, so it is asked for again every 10 while a screen is showing it. With no
 * key — or while the address is on its way — the caller shows the default picture.
 */
export function useAvatarUrl(key: string | null | undefined): string | undefined {
  const q = useQuery({
    queryKey: ['avatar-url', key],
    enabled: !!key,
    staleTime: 10 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: 1,
    queryFn: async () => (await api.get<{ url: string }>('/v1/uploads/download-url', { key: key! })).url,
  });
  return key ? q.data : undefined;
}

/** Put the server's fresh copy of the signed-in person everywhere the app reads it from. */
function useAdoptUser() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return (user: User) => {
    setUser(user);
    qc.setQueryData(['me'], user);
  };
}

/** Choose a photo → shrink it → upload it → make it this person's picture. */
export function useSetMyAvatar() {
  const adopt = useAdoptUser();
  return useMutation({
    mutationFn: async (picked: File) => {
      let file = picked;
      let contentType = resolveFileType(file, { assumeImage: true }).contentType;
      const small = await compressImage(file, { contentType });
      if (small) {
        file = small;
        contentType = small.type || contentType;
      }
      if (!AVATAR_TYPES.includes(contentType) || file.size > AVATAR_MAX_BYTES) {
        throw new AvatarFileError('That file cannot be a profile picture.');
      }
      const presign = await api.post<PresignUploadResponse>('/v1/uploads/sign', {
        filename: file.name,
        contentType,
        size: file.size,
        scope: 'avatar',
      });
      const put = await fetch(presign.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
      });
      if (!put.ok) throw new Error(`Upload failed: ${put.status}`);
      return api.put<User>('/v1/me/avatar', { storageKey: presign.storageKey });
    },
    onSuccess: adopt,
  });
}

/** Take the picture off: back to the default one. */
export function useRemoveMyAvatar() {
  const adopt = useAdoptUser();
  return useMutation({
    mutationFn: () => api.del<User>('/v1/me/avatar'),
    onSuccess: adopt,
  });
}
