import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getProductImageUrl, FALLBACK_PRODUCT_IMAGE } from '../../utils/productImage';

function ProductGalleryImage({ src, alt, imageKey, ...motionProps }) {
  const [imageSrc, setImageSrc] = useState(() => getProductImageUrl(src));

  useEffect(() => {
    setImageSrc(getProductImageUrl(src));
  }, [src, imageKey]);

  return (
    <motion.img
      key={imageKey}
      src={imageSrc}
      alt={alt}
      onError={() => {
        if (imageSrc !== FALLBACK_PRODUCT_IMAGE) {
          setImageSrc(FALLBACK_PRODUCT_IMAGE);
        }
      }}
      {...motionProps}
    />
  );
}

export default ProductGalleryImage;
