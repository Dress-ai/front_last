export interface UserData {
  name: string
  email: string
  avatar: string
  gender?: 'male' | 'female' | ''
  clothingSize: string
  shoeSize: number
  height: number
  religion: string
  region: string
  styles: string[]
  customBadge?: string
}

export interface LinkedAccountItem {
  provider: 'google' | 'vk' | 'telegram'
  name: string
  email?: string
  username?: string
  connected: boolean
}
