export default function Grid({ children, cols = 4, gap = 20, style }: { children: React.ReactNode, cols?: number, gap?: number, style?: React.CSSProperties }) {
  // Адаптивные колонки: на мобильных - 1, на планшетах - 2, на десктопе - cols
  return (
    <div 
      className="responsive-grid"
      style={{ 
        display: 'grid', 
        gridTemplateColumns: `repeat(${cols}, 1fr)`, 
        gap, 
        ...style 
      }}
      data-cols={cols}
    >
      {children}
    </div>
  )
}


