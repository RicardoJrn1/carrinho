export default function Card({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag className={`rounded-card bg-surface/90 p-5 shadow-soft ring-1 ring-line/60 ${className}`} {...props}>
      {children}
    </Tag>
  );
}
