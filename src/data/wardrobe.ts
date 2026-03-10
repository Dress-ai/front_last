export type WardrobeCategory = 'Верх' | 'Низ' | 'Обувь' | 'Верхняя одежда'

export type WardrobeItem = {
  id: string
  title: string
  category: WardrobeCategory
  image: string
}

// Временный общий список, пока нет БД
export const wardrobeItems: WardrobeItem[] = [
  { id: 't1', title: 'Футболка белая', category: 'Верх', image: 'https://source.unsplash.com/300x200/?white,tshirt' },
  { id: 't2', title: 'Рубашка сиреневая', category: 'Верх', image: 'https://source.unsplash.com/300x200/?shirt,purple' },
  { id: 'b1', title: 'Джинсы синие', category: 'Низ', image: 'https://source.unsplash.com/300x200/?jeans' },
  { id: 'b2', title: 'Юбка чёрная', category: 'Низ', image: 'https://source.unsplash.com/300x200/?skirt,black' },
  { id: 's1', title: 'Кеды белые', category: 'Обувь', image: 'https://source.unsplash.com/300x200/?sneakers,white' },
  { id: 's2', title: 'Туфли', category: 'Обувь', image: 'https://source.unsplash.com/300x200/?shoes' },
]


