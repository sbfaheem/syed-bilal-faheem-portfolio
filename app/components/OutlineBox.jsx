export function outlineClasses({
  variant = 'card',
  interactive = false,
  featured = false,
  noGlow = false,
  className = ''
} = {}) {
  return [
    'outline',
    `outline--${variant}`,
    interactive ? 'outline--interactive' : '',
    featured ? 'outline--featured' : '',
    noGlow ? 'outline--no-glow' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');
}

export default function OutlineBox({
  as: Tag = 'div',
  variant = 'card',
  interactive = false,
  featured = false,
  noGlow = false,
  className = '',
  children,
  ...props
}) {
  return (
    <Tag
      className={outlineClasses({ variant, interactive, featured, noGlow, className })}
      {...props}
    >
      {children}
    </Tag>
  );
}
