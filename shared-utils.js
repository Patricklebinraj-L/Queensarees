// Shared helpers used by index.html, product-details.html and gallery-loader.js.

const WHATSAPP_LINK = 'https://wa.me/message/JZO62ZUSYHR4C1';

function whatsAppLink(message) {
    return message ? `${WHATSAPP_LINK}?text=${encodeURIComponent(message)}` : WHATSAPP_LINK;
}

function toTitleCase(str) {
    return String(str)
        .replace(/_/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

function toSpecLabel(key) {
    return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
}

function categorySlug(category) {
    return category.replace(/\s+/g, '-');
}

function productDetailsUrl(category) {
    return `product-details.html?category=${encodeURIComponent(category)}`;
}

function formatPrice(amount) {
    return `₹${amount}`;
}

function discountPercent(marketPrice, price) {
    return Math.round(((marketPrice - price) / marketPrice) * 100);
}

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function randomSample(items, count) {
    return [...items].sort(() => 0.5 - Math.random()).slice(0, count);
}

function categoryNames() {
    return Object.keys(galleryData);
}

function randomGalleryImage() {
    const category = randomItem(categoryNames());
    return { image: randomItem(galleryData[category]), category };
}

function randomImagesFromCategory(category, count) {
    const images = galleryData[category];
    if (!images || images.length === 0) return [];
    return randomSample(images, count);
}

// Markup for a clickable card linking to the details page of a category.
function categoryCardHtml({ category, imagePath, title, imageHeight = 350, imageClass = '', cardClass = '', subtitle = '' }) {
    return `
        <div class="card h-100 border-0 shadow-sm ${cardClass}" style="cursor: pointer;" onclick="window.location.href='${productDetailsUrl(category)}'">
            <img src="${imagePath}" class="card-img-top ${imageClass}" alt="${title}" loading="lazy" style="height: ${imageHeight}px; object-fit: cover;">
            <div class="card-body p-2 text-center">
                <h6 class="card-title text-truncate mb-1">${title}</h6>
                ${subtitle ? `<p class="text-primary mb-0 font-weight-bold">${subtitle}</p>` : ''}
            </div>
        </div>
    `;
}
