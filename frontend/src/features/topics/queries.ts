import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Category, PagedResult, Tag, TopicListItem } from '../../lib/types'

export const topicKeys = { all: ['topics'] as const, detail: (id: string) => ['topics', id] as const }
export const taxonomyKeys = { categories: ['categories'] as const, tags: ['tags'] as const }

export function useTopics(search = '', pageSize = 30) {
  const query = new URLSearchParams({ page: '1', pageSize: String(pageSize) })
  if (search.trim()) query.set('search', search.trim())
  return useQuery({ queryKey: [...topicKeys.all, search, pageSize], queryFn: () => api.get<PagedResult<TopicListItem>>(`/topics?${query}`) })
}

export function useCategories() {
  return useQuery({ queryKey: taxonomyKeys.categories, queryFn: () => api.get<Category[]>('/categories') })
}

export function useTags() {
  return useQuery({ queryKey: taxonomyKeys.tags, queryFn: () => api.get<Tag[]>('/tags') })
}
