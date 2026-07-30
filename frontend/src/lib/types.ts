import type { components } from './api-schema'

type ApiSchemas = components['schemas']

export type Locale = 'en' | 'fa'
export type Theme = 'light' | 'dark' | 'system'

export interface Owner {
  id: string
  displayName: string
  email: string
  locale: Locale
  timeZone: string
}

export type TopicStatus = ApiSchemas['TopicStatus']
export type TopicPriority = ApiSchemas['TopicPriority']
export type TopicType = ApiSchemas['TopicType']

export interface Tag {
  id: string
  name: string
  color: string
  topicCount: number
}

export interface Category {
  id: string
  name: string
  slug: string
  icon: string
  color: string
  parentId: string | null
  topicCount: number
}

export interface TopicListItem {
  id: string
  title: string
  slug: string
  icon: string
  status: TopicStatus
  priority: TopicPriority
  confidence: number
  updatedAt: string
  categoryName: string | null
  tags: Tag[]
  version: number
}

export interface TopicDetails {
  id: string
  title: string
  slug: string
  icon: string
  documentJson: string
  summary: string
  commonMistakes: string
  categoryId: string | null
  tagIds: string[]
  priority: TopicPriority
  status: TopicStatus
  type: TopicType
  confidence: number
  difficulty: number
  isPinned: boolean
  language: ApiSchemas['ContentLanguage']
  createdAt: string
  updatedAt: string
  version: number
}

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

export interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
  currentVersion?: number
  errors?: Record<string, string[]>
}
