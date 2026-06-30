import React, { useState, useEffect } from 'react';
import { getProductImageUrl, FALLBACK_PRODUCT_IMAGE } from '../../utils/productImage';

function SafeProductImage({
  src,
  alt = 'Product',
  className = '',
  fallback = FALLBACK_PRODUCT_IMAGE,
  ...props
}) {
  const [imageSrc, setImageSrc] = useState(() => getProductImageUrl(src, fallback));

  useEffect(() => {
    setImageSrc(getProductImageUrl(src, fallback));
  }, [src, fallback]);

  return (
    <img
      {...props}
      src={imageSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => {
        if (imageSrc !== fallback) {
          setImageSrc(fallback);
        }
      }}
    />
  );
}

export default SafeProductImage;
