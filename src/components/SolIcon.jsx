export default function SolIcon({ className = '', size = 16, alt = 'SOL' }) {
  return (
    <img
      src="/sol-icon.png"
      alt={alt}
      className={`sol-icon ${className}`.trim()}
      width={size}
      height={size}
      draggable={false}
    />
  )
}
