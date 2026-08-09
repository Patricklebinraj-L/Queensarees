const { installBootstrapStub } = require('./helpers');

const CATEGORY_MANY = 'kanchi soft silk sarees';
const CATEGORY_FEW = 'Cotton Sarees';

function imagesFor(category, count) {
    return Array.from({ length: count }, (_, index) => `images/${category}/img-${index}.jpeg`);
}

function setupDom() {
    document.body.innerHTML = `
        <select id="category-filter"></select>
        <input id="search-input" />
        <div id="dynamic-gallery"></div>
        <div id="imageModal"><img id="modalImage" /></div>
    `;
}

function bootGallery() {
    jest.resetModules();
    require('../gallery-loader.js');
    document.dispatchEvent(new window.Event('DOMContentLoaded'));
    jest.runAllTimers();
}

function categoryRow(category) {
    return document.getElementById(`images-${category.replace(/\s+/g, '-')}`);
}

function cardCount(category) {
    return categoryRow(category).children.length;
}

describe('gallery-loader.js', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        installBootstrapStub();
        global.galleryData = {
            [CATEGORY_MANY]: imagesFor(CATEGORY_MANY, 9),
            [CATEGORY_FEW]: imagesFor(CATEGORY_FEW, 3)
        };
        setupDom();
        bootGallery();
    });

    afterEach(() => {
        jest.useRealTimers();
        delete global.galleryData;
        delete global.bootstrap;
    });

    describe('category filter', () => {
        test('is populated with "All Categories" plus every category, sorted', () => {
            const options = Array.from(document.querySelectorAll('#category-filter option'));
            expect(options.map((option) => option.value)).toEqual([
                'All',
                ...Object.keys(global.galleryData).sort()
            ]);
        });

        test('labels options in Pascal Case with underscores replaced', () => {
            const option = Array.from(document.querySelectorAll('#category-filter option')).find(
                (candidate) => candidate.value === CATEGORY_MANY
            );
            expect(option.textContent).toBe('Kanchi Soft Silk Sarees');
        });

        test('selecting a category renders only that category', () => {
            const select = document.getElementById('category-filter');
            select.value = CATEGORY_FEW;
            select.dispatchEvent(new window.Event('change'));
            jest.runAllTimers();

            expect(categoryRow(CATEGORY_FEW)).not.toBeNull();
            expect(categoryRow(CATEGORY_MANY)).toBeNull();
        });

        test('selecting "All" again renders every category', () => {
            const select = document.getElementById('category-filter');
            select.value = CATEGORY_FEW;
            select.dispatchEvent(new window.Event('change'));
            select.value = 'All';
            select.dispatchEvent(new window.Event('change'));
            jest.runAllTimers();

            expect(document.getElementById('dynamic-gallery').children.length).toBe(2);
        });
    });

    describe('rendering', () => {
        test('shows a section per category with a Pascal Case heading', () => {
            const headings = Array.from(document.querySelectorAll('#dynamic-gallery h3')).map(
                (heading) => heading.textContent.trim()
            );
            expect(headings).toContain('Kanchi Soft Silk Sarees');
            expect(headings).toContain('Cotton Sarees');
        });

        test('caps a collapsed category at six images', () => {
            expect(cardCount(CATEGORY_MANY)).toBe(6);
        });

        test('renders every image of a category with six or fewer images', () => {
            expect(cardCount(CATEGORY_FEW)).toBe(3);
        });

        test('renders each image path and links the card to the details page', () => {
            const card = categoryRow(CATEGORY_FEW).querySelector('.product-card');
            const image = card.querySelector('img');
            expect(image.getAttribute('src')).toBe(global.galleryData[CATEGORY_FEW][0]);
            expect(image.getAttribute('loading')).toBe('lazy');
            expect(card.getAttribute('onclick')).toContain(
                `product-details.html?category=${encodeURIComponent(CATEGORY_FEW)}`
            );
        });

        test('animates cards into view once their stagger timer fires', () => {
            const card = categoryRow(CATEGORY_FEW).children[0];
            expect(card.style.opacity).toBe('1');
            expect(card.style.transform).toBe('translateY(0)');
        });
    });

    describe('view all button', () => {
        test('is rendered only for categories with more than six images', () => {
            const buttons = Array.from(document.querySelectorAll('.view-all-btn'));
            expect(buttons).toHaveLength(1);
            expect(buttons[0].dataset.category).toBe(CATEGORY_MANY);
            expect(buttons[0].textContent.trim()).toBe('View All');
        });

        test('expands the category and switches to "Show Less" when clicked', () => {
            document.querySelector('.view-all-btn').click();
            jest.runAllTimers();

            expect(cardCount(CATEGORY_MANY)).toBe(9);
            const button = document.querySelector('.view-all-btn');
            expect(button.textContent.trim()).toBe('Show Less');
            expect(button.querySelector('i').className).toContain('bi-chevron-up');
        });

        test('collapses the category again on a second click', () => {
            document.querySelector('.view-all-btn').click();
            jest.runAllTimers();
            document.querySelector('.view-all-btn').click();
            jest.runAllTimers();

            expect(cardCount(CATEGORY_MANY)).toBe(6);
            expect(document.querySelector('.view-all-btn').textContent.trim()).toBe('View All');
        });

        test('keeps the expanded state while the filter stays unchanged', () => {
            document.querySelector('.view-all-btn').click();
            jest.runAllTimers();

            const select = document.getElementById('category-filter');
            select.value = CATEGORY_MANY;
            select.dispatchEvent(new window.Event('change'));
            jest.runAllTimers();

            expect(cardCount(CATEGORY_MANY)).toBe(9);
        });
    });

    describe('search', () => {
        test('shows only categories matching the term', () => {
            const search = document.getElementById('search-input');
            search.value = 'cotton';
            search.dispatchEvent(new window.Event('input'));
            jest.runAllTimers();

            expect(categoryRow(CATEGORY_FEW)).not.toBeNull();
            expect(categoryRow(CATEGORY_MANY)).toBeNull();
        });

        test('is case insensitive and leaves galleryData untouched', () => {
            const before = Object.keys(global.galleryData);
            const search = document.getElementById('search-input');
            search.value = 'COTTON';
            search.dispatchEvent(new window.Event('input'));
            jest.runAllTimers();

            expect(categoryRow(CATEGORY_FEW)).not.toBeNull();
            expect(Object.keys(global.galleryData)).toEqual(before);
        });

        test('ignores terms of three characters or fewer', () => {
            const search = document.getElementById('search-input');
            search.value = 'co';
            search.dispatchEvent(new window.Event('input'));
            jest.runAllTimers();

            expect(document.getElementById('dynamic-gallery').children.length).toBe(2);
        });

        test('restores the active filter when the term is cleared', () => {
            const select = document.getElementById('category-filter');
            select.value = CATEGORY_MANY;
            select.dispatchEvent(new window.Event('change'));

            const search = document.getElementById('search-input');
            search.value = 'cotton';
            search.dispatchEvent(new window.Event('input'));
            search.value = '';
            search.dispatchEvent(new window.Event('input'));
            jest.runAllTimers();

            expect(categoryRow(CATEGORY_MANY)).not.toBeNull();
            expect(categoryRow(CATEGORY_FEW)).toBeNull();
        });

        test('renders nothing when no category matches', () => {
            const search = document.getElementById('search-input');
            search.value = 'zzzz';
            search.dispatchEvent(new window.Event('input'));
            jest.runAllTimers();

            expect(document.getElementById('dynamic-gallery').children.length).toBe(0);
        });
    });

    test('renders without a search input present', () => {
        document.body.innerHTML = `
            <select id="category-filter"></select>
            <div id="dynamic-gallery"></div>
            <div id="imageModal"><img id="modalImage" /></div>
        `;
        expect(() => bootGallery()).not.toThrow();
        expect(document.getElementById('dynamic-gallery').children.length).toBe(2);
    });
});
