const { extractInlineScript, runPageScript } = require('./helpers');

const PAGE_SCRIPT = extractInlineScript('index.html');

const SOFT_SILK = 'Kanchi soft silk sarees';
const SILK_COTTON = 'KORVAI BORDER SILK COTTON  SAREES';
const BRIDAL = 'LUXURY PALLAKU DESIGN  SOFT SILK SAREES';
const PREMIUM = 'Royal Premium Silk Sarees';

function imagesFor(category, count) {
    return Array.from({ length: count }, (_, index) => `images/${category}/img-${index}.jpeg`);
}

function loadPageScript() {
    return runPageScript(
        PAGE_SCRIPT,
        `{
            getRandomImage,
            getRandomImagesFromCategory,
            setRandomImagesForScroller,
            setRandomImagesForBoxes,
            loadTopCategories
        }`
    );
}

describe('index.html', () => {
    beforeEach(() => {
        global.galleryData = {
            [SOFT_SILK]: imagesFor(SOFT_SILK, 3),
            [SILK_COTTON]: imagesFor(SILK_COTTON, 2),
            [BRIDAL]: imagesFor(BRIDAL, 4),
            [PREMIUM]: imagesFor(PREMIUM, 5)
        };
        document.body.innerHTML = `
            <div class="hero-background">
                <img id="hero-bg-img" />
            </div>
            <img class="scroller-img" />
            <img class="scroller-img" />
            <div class="ad-card"><img /></div>
            <div class="ad-card"><img /></div>
            <div class="row" id="top-categories-row"></div>
            <a href="#products">Products</a>
            <div id="products"></div>
        `;
    });

    afterEach(() => {
        delete global.galleryData;
        jest.useRealTimers();
    });

    describe('getRandomImage', () => {
        test('returns an image belonging to the reported category', () => {
            const { getRandomImage } = loadPageScript();
            for (let i = 0; i < 25; i++) {
                const { image, category } = getRandomImage();
                expect(Object.keys(global.galleryData)).toContain(category);
                expect(global.galleryData[category]).toContain(image);
            }
        });

        test('honours Math.random to pick the first image of the first category', () => {
            jest.spyOn(Math, 'random').mockReturnValue(0);
            const { getRandomImage } = loadPageScript();

            expect(getRandomImage()).toEqual({
                category: SOFT_SILK,
                image: global.galleryData[SOFT_SILK][0]
            });
            Math.random.mockRestore();
        });
    });

    describe('getRandomImagesFromCategory', () => {
        test('returns the requested number of images from that category', () => {
            const { getRandomImagesFromCategory } = loadPageScript();
            const images = getRandomImagesFromCategory(PREMIUM, 3);

            expect(images).toHaveLength(3);
            expect(new Set(images).size).toBe(3);
            images.forEach((image) => expect(global.galleryData[PREMIUM]).toContain(image));
        });

        test('caps the result at the number of available images', () => {
            const { getRandomImagesFromCategory } = loadPageScript();
            expect(getRandomImagesFromCategory(SILK_COTTON, 10)).toHaveLength(2);
        });

        test('returns an empty array for unknown or empty categories', () => {
            const { getRandomImagesFromCategory } = loadPageScript();
            global.galleryData['Empty Category'] = [];

            expect(getRandomImagesFromCategory('Nope', 2)).toEqual([]);
            expect(getRandomImagesFromCategory('Empty Category', 2)).toEqual([]);
        });

        test('does not mutate the source category array', () => {
            const { getRandomImagesFromCategory } = loadPageScript();
            const before = [...global.galleryData[PREMIUM]];
            getRandomImagesFromCategory(PREMIUM, 5);

            expect(global.galleryData[PREMIUM]).toEqual(before);
        });
    });

    describe('setRandomImagesForScroller', () => {
        test('fills every scroller image with a gallery image and its category as alt', () => {
            loadPageScript().setRandomImagesForScroller();

            document.querySelectorAll('.scroller-img').forEach((img) => {
                const src = img.getAttribute('src');
                expect(src).toMatch(/^images\//);
                expect(global.galleryData[img.getAttribute('alt')]).toContain(src);
            });
        });

        test('sets the hero image and the hero background style', () => {
            // A path without spaces keeps jsdom's CSS parser from dropping the url() value.
            global.galleryData = { SoftSilk: ['images/SoftSilk/img-0.jpeg'] };
            loadPageScript().setRandomImagesForScroller();

            expect(document.getElementById('hero-bg-img').getAttribute('src')).toBe(
                'images/SoftSilk/img-0.jpeg'
            );

            const hero = document.querySelector('.hero-background');
            expect(hero.style.backgroundImage).toBe('url(images/SoftSilk/img-0.jpeg)');
            expect(hero.style.backgroundSize).toBe('cover');
            expect(hero.style.backgroundPosition).toBe('center');
        });

        test('works on a page without a hero image', () => {
            document.body.innerHTML = '<img class="scroller-img" />';
            const { setRandomImagesForScroller } = loadPageScript();

            expect(() => setRandomImagesForScroller()).not.toThrow();
            expect(document.querySelector('.scroller-img').getAttribute('src')).toMatch(/^images\//);
        });
    });

    describe('setRandomImagesForBoxes', () => {
        test('gives every ad card an image with its category as alt text', () => {
            loadPageScript().setRandomImagesForBoxes();

            const cards = document.querySelectorAll('.ad-card img');
            expect(cards).toHaveLength(2);
            cards.forEach((img) => {
                expect(global.galleryData[img.getAttribute('alt')]).toContain(
                    img.getAttribute('src')
                );
            });
        });

        test('skips ad cards that contain no image element', () => {
            document.body.innerHTML = '<div class="ad-card"></div>';
            const { setRandomImagesForBoxes } = loadPageScript();

            expect(() => setRandomImagesForBoxes()).not.toThrow();
        });
    });

    describe('loadTopCategories', () => {
        test('renders one card per configured group with its image and item count', () => {
            loadPageScript().loadTopCategories();

            const cards = document.querySelectorAll('#top-categories-row .category-card');
            expect(cards).toHaveLength(4);
            expect(Array.from(cards, (card) => card.querySelector('h4').textContent)).toEqual([
                'Soft Silk',
                'Silk Cotton',
                'Bridal',
                'Premium'
            ]);
            expect(cards[3].querySelector('img').getAttribute('src')).toBe(
                global.galleryData[PREMIUM][0]
            );
            expect(cards[3].querySelector('p').textContent).toBe('5 Items');
        });

        test('falls back to matching on the display name when the key is absent', () => {
            global.galleryData = { 'Handloom Bridal Collection': imagesFor('bridal', 2) };
            loadPageScript().loadTopCategories();

            const cards = document.querySelectorAll('#top-categories-row .category-card');
            expect(cards).toHaveLength(1);
            expect(cards[0].querySelector('h4').textContent).toBe('Bridal');
            expect(cards[0].querySelector('p').textContent).toBe('2 Items');
        });

        test('wires the card to select the category in the filter', () => {
            loadPageScript().loadTopCategories();

            const onclick = document
                .querySelector('#top-categories-row .category-card')
                .getAttribute('onclick');
            expect(onclick).toContain(`value='${SOFT_SILK}'`);
            expect(onclick).toContain("dispatchEvent(new Event('change'))");
        });

        test('renders nothing when no category matches a group', () => {
            global.galleryData = { 'Denim Jackets': imagesFor('denim', 1) };
            loadPageScript().loadTopCategories();

            expect(document.getElementById('top-categories-row').innerHTML.trim()).toBe('');
        });

        test('is a no-op when the row is missing', () => {
            document.body.innerHTML = '';
            const { loadTopCategories } = loadPageScript();

            expect(() => loadTopCategories()).not.toThrow();
        });
    });

    describe('page initialisation', () => {
        test('populates scroller, ad cards and top categories on DOM ready', () => {
            jest.useFakeTimers();
            loadPageScript().fireDomReady();

            expect(document.querySelector('.scroller-img').getAttribute('src')).toMatch(/^images\//);
            expect(document.querySelector('.ad-card img').getAttribute('src')).toMatch(/^images\//);
            expect(document.querySelectorAll('#top-categories-row .category-card')).toHaveLength(4);
        });

        test('refreshes the random images every 30 seconds', () => {
            jest.useFakeTimers();
            loadPageScript().fireDomReady();

            const heroImage = document.getElementById('hero-bg-img');
            heroImage.removeAttribute('src');
            jest.advanceTimersByTime(30000);

            expect(heroImage.getAttribute('src')).toMatch(/^images\//);
        });
    });

    describe('smooth scrolling', () => {
        test('scrolls to the anchor target instead of navigating', () => {
            loadPageScript();

            const target = document.getElementById('products');
            target.scrollIntoView = jest.fn();
            const anchor = document.querySelector('a[href^="#"]');
            const event = new window.MouseEvent('click', { bubbles: true, cancelable: true });
            anchor.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(true);
            expect(target.scrollIntoView).toHaveBeenCalledWith({
                behavior: 'smooth',
                block: 'start'
            });
        });

        test('does not throw when the anchor target does not exist', () => {
            document.body.innerHTML = '<a href="#missing">Missing</a>';
            loadPageScript();

            const anchor = document.querySelector('a[href^="#"]');
            expect(() => anchor.click()).not.toThrow();
        });
    });
});
