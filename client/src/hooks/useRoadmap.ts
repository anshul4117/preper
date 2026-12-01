import { useQuery } from '@tanstack/react-query';
import { RoadmapTemplateDTO } from '@prep-scrapbook/shared';
import { apiFetch } from '../lib/api';

export function useRoadmap() {
  return useQuery<RoadmapTemplateDTO>({
    queryKey: ['roadmap'],
    queryFn: () => apiFetch<RoadmapTemplateDTO>('/api/roadmap', { skipAuth: true }),
    staleTime: 5 * 60 * 1000,
  });
}
