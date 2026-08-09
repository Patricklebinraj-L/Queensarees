document.addEventListener('DOMContentLoaded', () => {
    const galleryContainer = document.getElementById('dynamic-gallery');
    const categoryFilter = document.getElementById('category-filter');
    const modalElement = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');

    if (!galleryContainer || !categoryFilter) {
        console.error('[gallery] Missing #dynamic-gallery or #category-filter, gallery not rendered.');
        return;
    }

    if (typeof galleryData !== 'object' || galleryData === null || Object.keys(galleryData).length === 0) {
        console.error('[gallery] galleryData is missing or empty (is gallery-data.js loaded?).');
        galleryContainer.innerHTML = `
            <div class="col-12" role="alert">
                <div class="alert alert-warning text-center">
                    We couldn't load the collection right now. Please refresh the page.
                </div>
            </div>
        `;
        return;
    }

    // The lightbox is optional: the gallery must still render without Bootstrap's modal.
    let imageModal = null;
    if (modalElement && modalImage && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
        try {
            imageModal = new bootstrap.Modal(modalElement);
        } catch (error) {
            console.error('[gallery] Failed to initialise the image modal.', error);
        }
    } else {
        console.warn('[gallery] Image modal unavailable (missing markup or Bootstrap).');
    }

    // Track expanded categories
    const expandedCategories = new Set();

    // Helper to convert to Pascal Case Title
    function toPascalCaseTitle(str) {
        return str
            .replace(/_/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    function renderGallery(filter = 'All') {
        galleryContainer.innerHTML = '';
        expandedCategories.clear(); // Reset expanded state when filter changes

        for (const [category, images] of Object.entries(galleryData)) {
            if (filter !== 'All' && category !== filter) continue;

            if (!Array.isArray(images) || images.length === 0) {
                console.warn(`[gallery] Skipping category "${category}": no images available.`);
                continue;
            }

            const categorySection = document.createElement('div');
            categorySection.className = 'col-12 mb-5';

            const title = toPascalCaseTitle(category);
            const categoryKey = category.replace(/\s+/g, '-');
            const isExpanded = expandedCategories.has(categoryKey);

            // Create category section with view all button
            categorySection.innerHTML = `
                <div class="section-title mb-4 d-flex justify-content-between align-items-center">
                    <h3 class="text-dark mb-0">${title}</h3>
                    <button class="btn btn-sm btn-outline-primary view-all-btn" data-category="${categoryKey}">
                        ${isExpanded ? 'Show Less' : 'View All'}
                    </button>
                </div>
                <div class="row g-4" id="images-${categoryKey}"></div>
            `;

            galleryContainer.appendChild(categorySection);
            const imageRow = categorySection.querySelector(`#${CSS.escape(`images-${categoryKey}`)}`);
            if (!imageRow) {
                console.error(`[gallery] Could not create image row for category "${category}".`);
                continue;
            }

            // Clear previous content
            imageRow.innerHTML = '';

            // Determine how many images to show
            const imagesToShow = isExpanded ? images.length : Math.min(4, images.length);

            // Show only limited number of images or all if expanded
            for (let i = 0; i < imagesToShow; i++) {
                const imagePath = images[i];
                const col = document.createElement('div');
                col.className = 'col-6 col-md-4 col-lg-3';
                col.innerHTML = `
                    <div class="card product-card h-100" style="cursor: pointer;">
                        <img src="${imagePath}" class="card-img-top product-img" alt="${title}" loading="lazy">
                        <div class="card-body p-2 text-center">
                            <small class="text-muted">${title}</small>
                        </div>
                    </div>
                `;

                col.addEventListener('click', () => {
                    if (!imageModal) return;
                    modalImage.src = imagePath;
                    imageModal.show();
                });

                imageRow.appendChild(col);
            }

            // If there are more images than shown and not expanded, add a "More" indicator
            if (!isExpanded && images.length > 4) {
                const moreCol = document.createElement('div');
                moreCol.className = 'col-6 col-md-4 col-lg-3';
                moreCol.innerHTML = `
                    <div class="card h-100 d-flex align-items-center justify-content-center bg-light">
                        <div class="text-center">
                            <p class="mb-1">+${images.length - 4} more</p>
                            <small class="text-muted">Click "View All" to see more</small>
                        </div>
                    </div>
                `;
                imageRow.appendChild(moreCol);
            }
        }

        // Add event listeners to view all buttons
        document.querySelectorAll('.view-all-btn').forEach(button => {
            button.addEventListener('click', function() {
                const category = this.getAttribute('data-category');

                // Toggle expanded state
                if (expandedCategories.has(category)) {
                    expandedCategories.delete(category);
                } else {
                    expandedCategories.add(category);
                }

                // Re-render gallery
                renderGallery(categoryFilter.value);
            });
        });
    }

    function setupFilters() {
        const categories = Object.keys(galleryData);
        categoryFilter.innerHTML = '<option value="All">All Categories</option>';

        categories.sort().forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = toPascalCaseTitle(category);
            categoryFilter.appendChild(option);
        });

        categoryFilter.addEventListener('change', (e) => {
            renderGallery(e.target.value);
        });
    }

    setupFilters();
    renderGallery();
});