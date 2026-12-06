'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { attachDisplayImages } = require('../src/domain/catalog');

function sampleGetDisplayImage(product) {
  if (!product.img) {
    return {
      img: product.img,
      imgSigned: '/res/logo.jpg',
      needsImage: true,
    };
  }
  if (product.img.includes('cloudinary.com')) {
    return {
      img: product.img,
      imgSigned: '/res/logo.jpg',
      needsImage: true,
    };
  }
  if (product.img.includes('amazonaws.com')) {
    return {
      img: product.img,
      imgSigned: 'placeholder-before-override',
      needsImage: false,
    };
  }
  return {
    img: product.img,
    imgSigned: product.img,
    needsImage: false,
  };
}

test('attachDisplayImages resolves S3 URLs synchronously with zero console.log calls', () => {
  const s3Url = 'https://emenu-bucket.s3.eu-west-1.amazonaws.com/products/baklava.webp';
  const input = [
    { _id: 'p1', name: 'بقلاوة بالفستق', img: s3Url, price_regular: 45 },
    { _id: 'p2', name: 'معمول بالتمر', img: 'https://s3.amazonaws.com/emenu/maamoul.jpg', price_regular: 30 },
  ];

  const logCalls = [];
  const originalLog = console.log;
  console.log = (...args) => {
    logCalls.push(args);
  };

  let result;
  try {
    result = attachDisplayImages(input, sampleGetDisplayImage);
  } finally {
    console.log = originalLog;
  }

  assert.equal(Array.isArray(result), true);
  assert.equal(typeof result.then, 'undefined');
  assert.equal(logCalls.length, 0);
  assert.equal(result.length, 2);
  assert.equal(result[0].imgSigned, s3Url);
  assert.equal(result[0].needsImage, false);
  assert.equal(result[1].imgSigned, 'https://s3.amazonaws.com/emenu/maamoul.jpg');
});

test('attachDisplayImages preserves getDisplayImage output for non-S3 or missing images without mutating inputs', () => {
  const cloudinaryProduct = Object.freeze({
    _id: 'p3',
    name: 'كنافة',
    img: 'https://res.cloudinary.com/demo/image/upload/kunafa.jpg',
  });
  const missingImgProduct = Object.freeze({
    _id: 'p4',
    name: 'بسبوسة',
  });
  const localImgProduct = Object.freeze({
    _id: 'p5',
    name: 'غريبة',
    img: '/uploads/ghoriba.png',
  });

  const sharedImageMeta = Object.freeze({
    imgSigned: '/res/custom-fallback.jpg',
    needsImage: true,
  });

  const products = Object.freeze([cloudinaryProduct, missingImgProduct, localImgProduct]);
  const result = attachDisplayImages(products, sampleGetDisplayImage);

  assert.equal(result[0].imgSigned, '/res/logo.jpg');
  assert.equal(result[0].needsImage, true);
  assert.equal(result[1].imgSigned, '/res/logo.jpg');
  assert.equal(result[1].needsImage, true);
  assert.equal(result[2].imgSigned, '/uploads/ghoriba.png');
  assert.equal(result[2].needsImage, false);

  assert.equal('imgSigned' in cloudinaryProduct, false);
  assert.equal('imgSigned' in missingImgProduct, false);

  // Also ensure frozen imageData returned from getDisplayImage is never mutated on S3 override
  const s3Product = Object.freeze({
    _id: 'p6',
    name: 'هريسة',
    img: 'https://bucket.s3.amazonaws.com/harissa.jpg',
  });
  const s3Result = attachDisplayImages([s3Product], () => sharedImageMeta);
  assert.equal(s3Result[0].imgSigned, s3Product.img);
  assert.equal(sharedImageMeta.imgSigned, '/res/custom-fallback.jpg');
});

test('attachDisplayImages handles empty and non-array inputs defensively', () => {
  assert.deepEqual(attachDisplayImages([], sampleGetDisplayImage), []);
  assert.deepEqual(attachDisplayImages(null, sampleGetDisplayImage), []);
  assert.deepEqual(attachDisplayImages(undefined, sampleGetDisplayImage), []);
  assert.deepEqual(attachDisplayImages('not-an-array', sampleGetDisplayImage), []);
  assert.deepEqual(attachDisplayImages({}, sampleGetDisplayImage), []);
});
