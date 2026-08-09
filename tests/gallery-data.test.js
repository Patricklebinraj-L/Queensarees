const fs = require('fs');
const path = require('path');
const { ROOT, loadDeclaration } = require('./helpers');

const galleryData = loadDeclaration('gallery-data.js', 'galleryData');

describe('galleryData', () => {
    test('is a non-empty map of categories', () => {
        expect(typeof galleryData).toBe('object');
        expect(galleryData).not.toBeNull();
        expect(Object.keys(galleryData).length).toBeGreaterThan(0);
    });

    test('every category holds a non-empty array of image paths', () => {
        for (const [category, images] of Object.entries(galleryData)) {
            expect(Array.isArray(images)).toBe(true);
            expect(images.length).toBeGreaterThan(0);
            images.forEach((image) => {
                expect(typeof image).toBe('string');
                expect(image.startsWith('images/')).toBe(true);
                expect(image).toMatch(/\.(jpe?g|png|webp)$/i);
            });
        }
    });

    test('image paths are stored under a directory matching their category', () => {
        for (const [category, images] of Object.entries(galleryData)) {
            images.forEach((image) => {
                expect(image.split('/')[1]).toBe(category);
            });
        }
    });

    test('no category contains duplicate image paths', () => {
        for (const [category, images] of Object.entries(galleryData)) {
            expect(new Set(images).size).toBe(images.length);
        }
    });

    test('category names are unique when normalised for URLs', () => {
        const keys = Object.keys(galleryData).map((key) => key.replace(/\s+/g, '-'));
        expect(new Set(keys).size).toBe(keys.length);
    });

    test('every referenced image exists on disk', () => {
        const missing = [];
        for (const images of Object.values(galleryData)) {
            images.forEach((image) => {
                if (!fs.existsSync(path.join(ROOT, image))) {
                    missing.push(image);
                }
            });
        }
        expect(missing).toEqual([]);
    });
});
