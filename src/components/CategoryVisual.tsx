import { useState } from 'react';
import { Atom, Compass, Film, Heart, Moon, Shield, Smile } from 'lucide-react';

interface CategoryVisualProps {
  imageUrl?: string;
  alt: string;
  iconKey?: string;
  className?: string;
}

export function CategoryIcon({ iconKey, className = 'w-4 h-4' }: { iconKey?: string; className?: string }) {
  switch (iconKey) {
    case 'heart':
      return <Heart className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'smile':
      return <Smile className={className} />;
    case 'shield':
      return <Shield className={className} />;
    default:
      return <Film className={className} />;
  }
}

export function CategoryVisual({
  imageUrl,
  alt,
  iconKey,
  className = 'w-full h-36 object-cover',
}: CategoryVisualProps) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#EEF1F5] text-[#526071] ${className}`}
        aria-label={alt}
      >
        <CategoryIcon iconKey={iconKey} className="w-7 h-7 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
