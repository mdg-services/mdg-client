import { sceneUrl } from '@/lib/art';
import type { OilCompanyId } from '@dk/shared/types';

export function OilCompanyMark({ company, className }: { company: OilCompanyId; className?: string }) {
  return <img className={className} src={sceneUrl(`company-${company}`)} alt="" width={56} height={56} decoding="async" />;
}
