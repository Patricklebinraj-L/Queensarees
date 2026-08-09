const { loadDeclaration } = require('./helpers');

const productsData = loadDeclaration('products-data.js', 'productsData');

describe('productsData', () => {
    test('is a non-empty array of objects', () => {
        expect(Array.isArray(productsData)).toBe(true);
        expect(productsData.length).toBeGreaterThan(0);
        productsData.forEach((product) => {
            expect(typeof product).toBe('object');
            expect(product).not.toBeNull();
        });
    });

    test('every product has the fields the details page renders', () => {
        productsData.forEach((product) => {
            expect(typeof product.title).toBe('string');
            expect(product.title.trim()).not.toBe('');
            expect(typeof product.category).toBe('string');
            expect(product.category.trim()).not.toBe('');
            expect(typeof product.price).toBe('number');
            expect(product.price).toBeGreaterThan(0);
        });
    });

    test('market price, when present, is above the selling price', () => {
        productsData
            .filter((product) => product.market_price !== undefined)
            .forEach((product) => {
                expect(typeof product.market_price).toBe('number');
                expect(product.market_price).toBeGreaterThan(product.price);
            });
    });

    test('discount percentages stay within a sane range', () => {
        productsData
            .filter((product) => product.market_price !== undefined)
            .forEach((product) => {
                const discount = Math.round(
                    ((product.market_price - product.price) / product.market_price) * 100
                );
                expect(discount).toBeGreaterThan(0);
                expect(discount).toBeLessThan(100);
            });
    });

    test('numeric measurements are positive numbers when present', () => {
        productsData.forEach((product) => {
            ['length_meters', 'weight_grams'].forEach((field) => {
                if (product[field] !== undefined) {
                    expect(typeof product[field]).toBe('number');
                    expect(product[field]).toBeGreaterThan(0);
                }
            });
        });
    });

    test('titles are unique', () => {
        const titles = productsData.map((product) => product.title);
        expect(new Set(titles).size).toBe(titles.length);
    });

    test('no string field is blank', () => {
        productsData.forEach((product) => {
            Object.entries(product).forEach(([key, value]) => {
                if (typeof value === 'string') {
                    expect(value.trim()).not.toBe('');
                }
            });
        });
    });
});
