const { extractInlineScript, extractBody, runPageScript } = require('./helpers');

const PAGE_SCRIPT = extractInlineScript('product-details.html');
const PAGE_BODY = extractBody('product-details.html');

const CATEGORY = 'Royal Premium Silk Sarees';
const OTHER_CATEGORIES = ['Cotton Sarees', 'Art Silk Sarees', 'Bridal Sarees', 'Kanchi Sarees'];

function imagesFor(category, count) {
    return Array.from({ length: count }, (_, index) => `images/${category}/img-${index}.jpeg`);
}

function buildGalleryData() {
    const data = { [CATEGORY]: imagesFor(CATEGORY, 3) };
    OTHER_CATEGORIES.forEach((category) => {
        data[category] = imagesFor(category, 2);
    });
    return data;
}

const PREMIUM_PRODUCT = {
    title: 'Royal Premium Silk Sarees',
    material: 'Pure Silk Type',
    price: 2200,
    market_price: 10000,
    wash_care: 'Dry wash only',
    category: 'Premium Silk Saree'
};

const COTTON_PRODUCT = {
    title: 'Mangalyam Checked Cotton Sarees',
    material: 'Arani Cotton',
    price: 799,
    category: 'Cotton Saree'
};

/** Evaluates the page's inline script and returns the functions it declares. */
function loadPageScript() {
    return runPageScript(PAGE_SCRIPT, '{ normalizeString, findProductMatch }');
}

function stubLocation(search) {
    const navigations = [];
    delete window.location;
    window.location = {
        search,
        get href() {
            return `http://localhost/product-details.html${search}`;
        },
        set href(value) {
            navigations.push(value);
        }
    };
    return navigations;
}

function renderPage(search) {
    document.body.innerHTML = PAGE_BODY;
    const navigations = stubLocation(search);
    loadPageScript().fireDomReady();
    return navigations;
}

function text(id) {
    return document.getElementById(id).textContent;
}

function specRows() {
    return Array.from(document.querySelectorAll('#specs-table tr')).map((row) =>
        Array.from(row.children).map((cell) => cell.textContent)
    );
}

describe('product-details.html', () => {
    const originalLocation = window.location;

    beforeEach(() => {
        global.galleryData = buildGalleryData();
        global.productsData = [PREMIUM_PRODUCT, COTTON_PRODUCT];
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        console.log.mockRestore();
        delete global.galleryData;
        delete global.productsData;
        window.location = originalLocation;
    });

    describe('normalizeString', () => {
        test('lowercases and strips every non alphanumeric character', () => {
            const { normalizeString } = loadPageScript();
            expect(normalizeString('Royal Premium Silk - Sarees!')).toBe('royalpremiumsilksarees');
            expect(normalizeString('KORVAI  BORDER_2')).toBe('korvaiborder2');
        });

        test('returns an empty string for punctuation only input', () => {
            const { normalizeString } = loadPageScript();
            expect(normalizeString('--- !!!')).toBe('');
        });
    });

    describe('findProductMatch', () => {
        test('matches a product whose title equals the category', () => {
            const { findProductMatch } = loadPageScript();
            expect(findProductMatch(CATEGORY, global.productsData)).toBe(PREMIUM_PRODUCT);
        });

        test('ignores case and separators when matching titles', () => {
            const { findProductMatch } = loadPageScript();
            expect(findProductMatch('royal-premium-silk-sarees', global.productsData)).toBe(
                PREMIUM_PRODUCT
            );
        });

        test('matches on distinctive words rather than the generic "saree" words', () => {
            const { findProductMatch } = loadPageScript();
            expect(findProductMatch('Arani Cotton Saree', global.productsData)).toBe(
                COTTON_PRODUCT
            );
        });

        test('returns null when nothing scores above zero', () => {
            const { findProductMatch } = loadPageScript();
            expect(findProductMatch('Denim Jacket', global.productsData)).toBeNull();
        });

        test('returns null for an empty product list', () => {
            const { findProductMatch } = loadPageScript();
            expect(findProductMatch(CATEGORY, [])).toBeNull();
        });

        test('keeps the first product when several tie on score', () => {
            const { findProductMatch } = loadPageScript();
            const first = { title: 'Cotton Sarees', price: 1, category: 'Cotton Saree' };
            const second = { title: 'Cotton Sarees', price: 2, category: 'Cotton Saree' };
            expect(findProductMatch('Cotton Sarees', [first, second])).toBe(first);
        });
    });

    describe('page rendering', () => {
        test('redirects to the home page when the category is missing', () => {
            const navigations = renderPage('');
            expect(navigations).toEqual(['index.html']);
            expect(text('display-title')).toBe('Loading...');
        });

        test('redirects to the home page for an unknown category', () => {
            const navigations = renderPage('?category=Unknown%20Category');
            expect(navigations).toEqual(['index.html']);
        });

        test('shows the first gallery image as the main image', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);
            expect(document.getElementById('main-product-img').getAttribute('src')).toBe(
                global.galleryData[CATEGORY][0]
            );
        });

        test('renders a thumbnail per image on desktop and mobile, first one active', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const desktop = document.querySelectorAll('#thumbnail-container .thumbnail-img');
            const mobile = document.querySelectorAll('#mobile-thumbnail-container .thumbnail-img');
            expect(desktop).toHaveLength(3);
            expect(mobile).toHaveLength(3);
            expect(desktop[0].classList.contains('active')).toBe(true);
            expect(desktop[1].classList.contains('active')).toBe(false);
        });

        test('clicking a thumbnail swaps the main image and moves the active class', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const thumbnails = document.querySelectorAll('#thumbnail-container .thumbnail-img');
            thumbnails[2].onclick();

            expect(document.getElementById('main-product-img').getAttribute('src')).toBe(
                global.galleryData[CATEGORY][2]
            );
            expect(thumbnails[2].classList.contains('active')).toBe(true);
            expect(thumbnails[0].classList.contains('active')).toBe(false);
        });

        test('renders title, price, category and discount for a matched product', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            expect(text('display-title')).toBe(PREMIUM_PRODUCT.title);
            expect(text('display-price')).toBe('₹2200');
            expect(text('display-category')).toBe(PREMIUM_PRODUCT.category);
            expect(text('display-market-price')).toBe('₹10000');
            expect(text('display-discount')).toBe('78% OFF');
        });

        test('leaves market price and discount empty when there is no market price', () => {
            global.galleryData['Mangalyam Checked Cotton Sarees'] = imagesFor('cotton', 1);
            renderPage('?category=Mangalyam%20Checked%20Cotton%20Sarees');

            expect(text('display-title')).toBe(COTTON_PRODUCT.title);
            expect(text('display-market-price')).toBe('');
            expect(text('display-discount')).toBe('');
        });

        test('builds the specs table from the product, category first', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            expect(specRows()).toEqual([
                ['Category', 'Premium Silk Saree'],
                ['Material', 'Pure Silk Type'],
                ['Wash care', 'Dry wash only']
            ]);
        });

        test('omits title, price, market price and category from the spec rows', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const labels = specRows()
                .slice(1)
                .map(([label]) => label);
            expect(labels).not.toContain('Title');
            expect(labels).not.toContain('Price');
            expect(labels).not.toContain('Market_price');
        });

        test('prefills the WhatsApp link with the product name and price', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const href = document.getElementById('whatsapp-buy-link').href;
            expect(href.startsWith('https://wa.me/message/JZO62ZUSYHR4C1?text=')).toBe(true);
            expect(decodeURIComponent(href.split('text=')[1])).toContain(
                `${PREMIUM_PRODUCT.title} priced at ₹${PREMIUM_PRODUCT.price}`
            );
        });

        test('falls back to the category name when no product matches', () => {
            global.productsData = [];
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            expect(text('display-title')).toBe(CATEGORY);
            expect(text('display-price')).toBe('Price on Inquiry');
            expect(document.getElementById('whatsapp-buy-link').href).toBe(
                'https://wa.me/message/JZO62ZUSYHR4C1'
            );
        });

        test('lists up to four other categories as similar products', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const cards = document.querySelectorAll('#similar-products > div');
            expect(cards).toHaveLength(4);
            const titles = Array.from(cards, (card) => card.querySelector('h6').textContent);
            expect(titles).not.toContain(CATEGORY);
            titles.forEach((title) => expect(OTHER_CATEGORIES).toContain(title));
            expect(new Set(titles).size).toBe(titles.length);
        });

        test('links each similar product to its own details page', () => {
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            const card = document.querySelector('#similar-products .card');
            const title = card.querySelector('h6').textContent;
            expect(card.getAttribute('onclick')).toContain(
                `product-details.html?category=${encodeURIComponent(title)}`
            );
            expect(card.querySelector('img').getAttribute('src')).toBe(
                global.galleryData[title][0]
            );
        });

        test('renders fewer similar products when few categories exist', () => {
            global.galleryData = {
                [CATEGORY]: imagesFor(CATEGORY, 1),
                'Cotton Sarees': imagesFor('Cotton Sarees', 1)
            };
            renderPage(`?category=${encodeURIComponent(CATEGORY)}`);

            expect(document.querySelectorAll('#similar-products > div')).toHaveLength(1);
        });
    });
});
