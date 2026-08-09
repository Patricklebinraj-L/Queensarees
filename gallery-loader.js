document.addEventListener('DOMContentLoaded', () => {
    const galleryContainer = document.getElementById('dynamic-gallery');
    const categoryFilter = document.getElementById('category-filter');

    function showGalleryError(message, error) {
        if (error) {
            console.error(`[gallery] ${message}`, error);
        } else {
            console.error(`[gallery] ${message}`);
        }

        if (!galleryContainer) return;
        const alert = document.createElement('div');
        alert.className = 'col-12';
        alert.setAttribute('role', 'alert');
        alert.innerHTML = `
            <div class="alert alert-warning text-center">
                <i class="bi bi-exclamation-triangle me-2"></i>
                We couldn't load the collection right now. Please refresh the page or contact us on WhatsApp.
            </div>
        `;
        galleryContainer.innerHTML = '';
        galleryContainer.appendChild(alert);
    }

    if (!galleryContainer) {
        console.error('[gallery] Missing #dynamic-gallery container, gallery not rendered.');
        return;
    }

    if (typeof galleryData !== 'object' || galleryData === null || Object.keys(galleryData).length === 0) {
        showGalleryError('galleryData is missing or empty (is gallery-data.js loaded?).');
        return;
    }

    // Store current filter and expanded state
    let currentFilter = 'All';
    const expandedCategories = {};

    // Helper to convert to Pascal Case Title
    function toPascalCaseTitle(str) {
        return String(str)
            .replace(/_/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    function renderCategory(category, images, title) {
        const categorySection = document.createElement('div');
        categorySection.className = 'col-12 mb-5';

        const isExpanded = expandedCategories[category] || false;
        const displayImages = isExpanded ? images : images.slice(0, 6);
        const showViewAll = images.length > 6;

        let buttonHtml = '';
        if (showViewAll) {
            const buttonText = isExpanded ? 'Show Less' : 'View All';
            const buttonIcon = isExpanded ? 'bi-chevron-up' : 'bi-chevron-down';
            buttonHtml = `
                <button class="btn btn-outline-primary btn-sm view-all-btn" data-category="${category}">
                    <i class="bi ${buttonIcon}"></i> ${buttonText}
                </button>
            `;
        }

        const rowId = `images-${category.replace(/\s+/g, '-')}`;
        categorySection.innerHTML = `
            <div class="section-title mb-4">
                <h3 class="text-dark">
                    <span>${title}</span>
                </h3>
            </div>
            <div class="row g-4" id="${rowId}"></div>
            ${buttonHtml ? `<div class="text-center mt-3">${buttonHtml}</div>` : ''}
        `;

        galleryContainer.appendChild(categorySection);
        const imageRow = categorySection.querySelector(`#${CSS.escape(rowId)}`);
        if (!imageRow) {
            throw new Error(`Could not create image row for category "${category}".`);
        }

        displayImages.forEach((imagePath, index) => {
            const col = document.createElement('div');
            col.className = 'col-6 col-md-4 col-lg-3'; // Responsive grid: 2 per row on mobile, 4 on desktop
            col.innerHTML = `
                <div class="card product-card h-100 border-0 shadow-sm" style="cursor: pointer;" onclick="window.location.href='product-details.html?category=${encodeURIComponent(category)}'">
                    <img src="${imagePath}" class="card-img-top product-img" alt="${title}" loading="lazy" style="height: 350px; object-fit: cover;">
                    <div class="card-body p-2 text-center">
                        <h6 class="card-title text-truncate mb-1">${title}</h6>
                        <p class="text-primary mb-0 font-weight-bold">View Details</p>
                    </div>
                </div>
            `;

            const img = col.querySelector('img');
            if (img) {
                img.addEventListener('error', () => {
                    console.error(`[gallery] Image failed to load: ${imagePath}`);
                    col.remove();
                });
            }

            // Add staggered animation
            setTimeout(() => {
                col.style.opacity = "0";
                col.style.transform = "translateY(20px)";

                // Force reflow
                col.offsetHeight;

                // Animate in
                col.style.transition = "all 0.5s ease";
                col.style.opacity = "1";
                col.style.transform = "translateY(0)";
            }, index * 100);

            imageRow.appendChild(col);
        });
    }

    function renderGallery(filter = 'All', data = galleryData) {
        try {
            galleryContainer.innerHTML = '';

            let rendered = 0;
            for (const [category, images] of Object.entries(data)) {
                if (filter !== 'All' && category !== filter) continue;

                if (!Array.isArray(images) || images.length === 0) {
                    console.warn(`[gallery] Skipping category "${category}": no images available.`);
                    continue;
                }

                renderCategory(category, images, toPascalCaseTitle(category));
                rendered += 1;
            }

            if (rendered === 0) {
                galleryContainer.innerHTML = `
                    <div class="col-12 text-center text-muted py-5">
                        No sarees found for this selection.
                    </div>
                `;
                return;
            }

            // Add event listeners for View All buttons
            galleryContainer.querySelectorAll('.view-all-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const category = btn.dataset.category;
                    expandedCategories[category] = !expandedCategories[category];

                    // Add animation effect
                    btn.style.transform = "scale(0.95)";

                    setTimeout(() => {
                        btn.style.transform = "scale(1)";
                    }, 200);

                    // Render gallery with animation
                    renderGallery(currentFilter);
                });
            });
        } catch (error) {
            showGalleryError(`Failed to render the gallery for filter "${filter}".`, error);
        }
    }

    function setupFilters() {
        if (!categoryFilter) {
            console.warn('[gallery] Missing #category-filter, category filtering disabled.');
            return;
        }

        const categories = Object.keys(galleryData);
        categoryFilter.innerHTML = '<option value="All">All Categories</option>';

        categories.sort().forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = toPascalCaseTitle(category);
            categoryFilter.appendChild(option);
        });

        categoryFilter.addEventListener('change', (e) => {
            currentFilter = e.target.value;
            renderGallery(currentFilter);
        });

        // Search functionality
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                if (searchTerm.length > 2) {
                    // Filter based on category name/title
                    const filteredData = {};
                    for (const [cat, imgs] of Object.entries(galleryData)) {
                        if (cat.toLowerCase().includes(searchTerm)) {
                            filteredData[cat] = imgs;
                        }
                    }
                    renderGallery('All', filteredData);
                } else if (searchTerm.length === 0) {
                    renderGallery(currentFilter);
                }
            });
        }
    }

    try {
        setupFilters();
    } catch (error) {
        console.error('[gallery] Failed to set up filters.', error);
    }

    renderGallery(currentFilter);
});
