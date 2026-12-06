'use strict';

/**
 * Synchronously attach resolved display image metadata to catalog products.
 * Ensures public-read S3 URLs (`amazonaws.com`) map directly to `imgSigned`
 * without per-product logging or unnecessary async wrapping.
 *
 * @param {Array<Record<string, any>> | null | undefined} products
 * @param {(product: Record<string, any>) => Record<string, any>} getDisplayImage
 * @returns {Array<Record<string, any>>}
 */
function attachDisplayImages(products, getDisplayImage) {
  if (!Array.isArray(products) || products.length === 0) {
    return [];
  }
  if (typeof getDisplayImage !== 'function') {
    throw new TypeError('getDisplayImage must be a function');
  }

  return products.map((product) => {
    const imageData = getDisplayImage(product) || {};
    const isS3Url = Boolean(
      product &&
        typeof product.img === 'string' &&
        product.img.includes('amazonaws.com')
    );

    if (isS3Url) {
      return {
        ...product,
        ...imageData,
        imgSigned: product.img,
      };
    }

    return {
      ...product,
      ...imageData,
    };
  });
}

module.exports = {
  attachDisplayImages,
};
