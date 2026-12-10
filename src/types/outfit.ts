import type { WardrobeItem } from './wardrobe'

export interface OutfitItemReference {
  wardrobe_item_id?: string
  id?: string
  order?: number
  [key: string]: any
}

export interface GeneratedOutfit {
  id?: string
  name: string
  description?: string
  image?: string
  outfit?: Array<WardrobeItem | Record<string, any>>
  confidence?: number
  original_confidence?: number
  compatibility_score?: number
  compatibility_analysis?: any
  explanation?: string
}

export interface OutfitFeedbackPayload {
  user_id: string
  outfit_id?: string
  feedback_type: 'like' | 'dislike'
  outfit_data: Record<string, any>
  occasion?: string
  style?: string
  season?: string
  weather?: string
  screenshot_data?: string
}

export interface OutfitGenerationParams {
  occasion: string
  user_id: string
  style?: string
  season?: string
  weather?: string
  preferred_colors?: string[]
  wardrobe_item_ids?: string[]
  anchors?: Record<string, string>
  existing_outfits?: string[][]
  notes?: string
  use_images: boolean
  include_accessories: boolean
  include_outerwear: boolean
}
