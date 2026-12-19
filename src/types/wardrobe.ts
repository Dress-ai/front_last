export interface Category {
  id: string
  name: string
  slug: string
  parent: string | null
  parent_name?: string
  children_count?: number
}

export interface Tag {
  id: string
  name: string
  type: string
  type_display?: string
}

export interface WardrobeItem {
  id: string
  user_id: string
  category: string | Category
  category_name: string
  category_slug?: string
  subcategory?: string
  name: string
  description?: string
  image?: string
  back_image?: string | null
  color?: string
  season?: string
  style?: string
  material?: string
  brand?: string
  size?: string
  is_favorite: boolean
  visibility: string
  tags?: Tag[]
  detailed_analysis?: string
  item_type?: 'clothing' | 'accessory'
  created_at: string
  updated_at?: string
}

export type WardrobeTab = 'all' | 'clothing' | 'accessory' | 'favorites'

export interface WardrobeFilterState {
  searchQuery: string
  selectedCategory: string
  selectedSeason: string
  selectedStyle: string
  activeTab: WardrobeTab
}
