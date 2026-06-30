import React, { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getProductImageUrl } from '../../utils/productImage';

function ProductThumbnail({ src, alt = 'Product', className = 'w-10 h-10', iconClassName = 'w-4 h-4' }) {
  const [failed, setFailed] = useState(false);
  const imageUrl = getProductImageUrl(src, '');

  useEffect(() => {
    setFailed(false);
  }, [src, imageUrl]);

  if (!imageUrl || failed) {
    return (
      <div className={`${className} rounded-lg bg-gray-850 border border-gray-800 flex items-center justify-center text-gray-500 shrink-0`}>
        <ImageIcon className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      className={`${className} object-cover rounded-lg border border-gray-800 bg-gray-900 shrink-0`}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}

export default ProductThumbnail;
