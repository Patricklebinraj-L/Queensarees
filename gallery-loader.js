document.addEventListener('DOMContentLoaded', () => {
    const galleryContainer = document.getElementById('dynamic-gallery');
    const categoryFilter = document.getElementById('category-filter');
    const imageModal = new bootstrap.Modal(document.getElementById('imageModal'));
    const modalImage = document.getElementById('modalImage');

    // Store current filter and expanded state
    let currentFilter = 'All';
    const expandedCategories = {};

    function renderGallery(filter = 'All') {
        galleryContainer.innerHTML = '';

        for (const [category, images] of Object.entries(galleryData)) {
            if (filter !== 'All' && category !== filter) continue;

            const categorySection = document.createElement('div');
            categorySection.className = 'col-12 mb-5';

            const title = toTitleCase(category);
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

            categorySection.innerHTML = `
                <div class="section-title mb-4">
                    <h3 class="text-dark">
                        <span>${title}</span>
                    </h3>
                </div>
                <div class="row g-4" id="images-${categorySlug(category)}"></div>
                ${buttonHtml ? `<div class="text-center mt-3">${buttonHtml}</div>` : ''}
            `;

            galleryContainer.appendChild(categorySection);
            const imageRow = document.getElementById(`images-${categorySlug(category)}`);

            displayImages.forEach((imagePath, index) => {
                const col = document.createElement('div');
                col.className = 'col-6 col-md-4 col-lg-3'; // Responsive grid: 2 per row on mobile, 4 on desktop
                col.innerHTML = categoryCardHtml({
                    category,
                    imagePath,
                    title,
                    cardClass: 'product-card',
                    imageClass: 'product-img',
                    subtitle: 'View Details'
                });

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

        // Add event listeners for View All buttons
        document.querySelectorAll('.view-all-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const category = btn.dataset.category;
                expandedCategories[category] = !expandedCategories[category];

                // Add animation effect
                const btnIcon = btn.querySelector('i');
                btn.style.transform = "scale(0.95)";

                setTimeout(() => {
                    btn.style.transform = "scale(1)";
                }, 200);

                // Render gallery with animation
                renderGallery(currentFilter);
            });
        });
    }

    function setupFilters() {
        const categories = categoryNames();
        categoryFilter.innerHTML = '<option value="All">All Categories</option>';

        categories.sort().forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = toTitleCase(category);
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
                    // Temporarily override render to show filtered
                    const originalData = { ...galleryData };
                    Object.keys(galleryData).forEach(k => delete galleryData[k]);
                    Object.assign(galleryData, filteredData);
                    renderGallery('All');
                    Object.keys(galleryData).forEach(k => delete galleryData[k]);
                    Object.assign(galleryData, originalData);
                } else if (searchTerm.length === 0) {
                    renderGallery(currentFilter);
                }
            });
        }
    }

    setupFilters();
    renderGallery(currentFilter);
});
