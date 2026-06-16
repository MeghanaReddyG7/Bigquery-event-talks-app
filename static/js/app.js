// JavaScript for BigQuery Release Notes App

document.addEventListener('DOMContentLoaded', () => {
    // App State
    let state = {
        releases: [],
        filteredReleases: [],
        currentFilter: 'all',
        searchQuery: '',
        selectedRelease: null
    };

    // DOM Elements
    const elements = {
        refreshBtn: document.getElementById('refresh-btn'),
        refreshIcon: document.getElementById('refresh-icon'),
        searchInput: document.getElementById('search-input'),
        clearSearchBtn: document.getElementById('clear-search-btn'),
        filterContainer: document.getElementById('filter-container'),
        resultsCount: document.getElementById('results-count'),
        loadingState: document.getElementById('loading-state'),
        errorState: document.getElementById('error-state'),
        errorMessage: document.getElementById('error-message'),
        retryBtn: document.getElementById('retry-btn'),
        emptyState: document.getElementById('empty-state'),
        clearFiltersBtn: document.getElementById('clear-filters-btn'),
        releasesList: document.getElementById('releases-list'),
        toastContainer: document.getElementById('toast-container'),
        
        // Modal elements
        tweetModal: document.getElementById('tweet-modal'),
        closeModalBtn: document.getElementById('close-modal-btn'),
        cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
        submitTweetBtn: document.getElementById('submit-tweet-btn'),
        tweetTextarea: document.getElementById('tweet-textarea'),
        modalNoteBadge: document.getElementById('modal-note-badge'),
        modalNoteDate: document.getElementById('modal-note-date'),
        modalNotePreviewText: document.getElementById('modal-note-preview-text'),
        charCount: document.getElementById('char-count'),
        charProgress: document.getElementById('char-progress'),
        charWarning: document.getElementById('char-warning')
    };

    // Constants
    const CHAR_LIMIT = 280;
    const DASH_ARRAY = 62.83; // 2 * pi * r (r=10)

    // Initial Load
    fetchReleases();

    // Event Listeners
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    elements.retryBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search Event Listeners
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        toggleClearSearchButton();
        applyFilters();
    });

    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        toggleClearSearchButton();
        applyFilters();
        elements.searchInput.focus();
    });

    // Filter pills
    elements.filterContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        // Toggle active class
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');

        state.currentFilter = pill.dataset.filter;
        applyFilters();
    });

    elements.clearFiltersBtn.addEventListener('click', resetFilters);

    // Modal Event Listeners
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });

    elements.tweetTextarea.addEventListener('input', updateTweetCounter);
    
    elements.submitTweetBtn.addEventListener('click', submitTweet);

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.tweetModal.style.display === 'flex') {
            closeTweetModal();
        }
    });

    // Helper functions

    function toggleClearSearchButton() {
        if (state.searchQuery.length > 0) {
            elements.clearSearchBtn.style.display = 'block';
        } else {
            elements.clearSearchBtn.style.display = 'none';
        }
    }

    function resetFilters() {
        elements.searchInput.value = '';
        state.searchQuery = '';
        toggleClearSearchButton();
        
        state.currentFilter = 'all';
        document.querySelectorAll('.filter-pill').forEach(btn => {
            if (btn.dataset.filter === 'all') {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        applyFilters();
    }

    // Toast System
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Define SVG icons for types
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        } else if (type === 'error') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        } else {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
        }

        toast.innerHTML = `
            ${iconSvg}
            <span>${message}</span>
        `;
        
        elements.toastContainer.appendChild(toast);
        
        // Fade out and remove toast
        setTimeout(() => {
            toast.classList.add('fade-out');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3500);
    }

    // API Call
    async function fetchReleases(forceRefresh = false) {
        showLoading(true);
        elements.errorState.style.display = 'none';
        elements.releasesList.style.display = 'none';

        if (forceRefresh) {
            elements.refreshIcon.classList.add('spin');
            elements.refreshBtn.disabled = true;
        }

        try {
            const response = await fetch(`/api/releases${forceRefresh ? '?refresh=true' : ''}`);
            const data = await response.json();

            if (data.status === 'success') {
                state.releases = data.releases;
                applyFilters();
                
                if (forceRefresh) {
                    showToast('Release notes updated from Google Cloud!', 'success');
                } else if (data.source === 'cache') {
                    console.log('Serving from cache.');
                }
            } else {
                throw new Error(data.message || 'Unknown server error');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            elements.errorMessage.textContent = `Could not connect to server: ${error.message}`;
            elements.errorState.style.display = 'flex';
            showToast('Failed to fetch updates.', 'error');
        } finally {
            showLoading(false);
            if (forceRefresh) {
                elements.refreshIcon.classList.remove('spin');
                elements.refreshBtn.disabled = false;
            }
        }
    }

    function showLoading(isLoading) {
        if (isLoading) {
            elements.loadingState.style.display = 'block';
            elements.emptyState.style.display = 'none';
        } else {
            elements.loadingState.style.display = 'none';
        }
    }

    // Filter Logic
    function applyFilters() {
        // Filter by note type and search text query
        state.filteredReleases = state.releases.filter(release => {
            // Type filtering
            const typeLower = release.type.toLowerCase();
            let matchesType = false;

            if (state.currentFilter === 'all') {
                matchesType = true;
            } else if (state.currentFilter === 'feature') {
                matchesType = typeLower === 'feature';
            } else if (state.currentFilter === 'issue') {
                matchesType = typeLower === 'issue';
            } else if (state.currentFilter === 'change') {
                matchesType = typeLower === 'change';
            } else if (state.currentFilter === 'deprecation') {
                matchesType = typeLower === 'deprecation';
            } else if (state.currentFilter === 'other') {
                matchesType = !['feature', 'issue', 'change', 'deprecation'].includes(typeLower);
            }

            // Search query filtering
            const contentPlain = release.content.toLowerCase();
            const datePlain = release.date.toLowerCase();
            const matchesSearch = contentPlain.includes(state.searchQuery) || 
                                  datePlain.includes(state.searchQuery) ||
                                  typeLower.includes(state.searchQuery);

            return matchesType && matchesSearch;
        });

        // Update stats badge
        elements.resultsCount.textContent = state.filteredReleases.length;

        // Render Results
        renderReleases();
    }

    // Render Cards in Timeline
    function renderReleases() {
        elements.releasesList.innerHTML = '';
        
        if (state.filteredReleases.length === 0) {
            elements.releasesList.style.display = 'none';
            elements.emptyState.style.display = 'flex';
            return;
        }

        elements.emptyState.style.display = 'none';
        elements.releasesList.style.display = 'flex';

        state.filteredReleases.forEach((release, index) => {
            const card = document.createElement('div');
            const typeColor = getThemeColorClass(release.type);
            
            card.className = 'release-card';
            card.dataset.typeColor = typeColor;
            // Add a slight stagger entry animation
            card.style.animationDelay = `${Math.min(index * 0.05, 0.5)}s`;

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="type-badge ${typeColor}">${release.type}</span>
                        <span class="card-date">${release.date}</span>
                    </div>
                    <div class="card-link-wrapper">
                        <a href="${release.link}" target="_blank" rel="noopener noreferrer" class="link-btn" title="View official release notes">
                            <span>Source</span>
                            <svg class="icon-external" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
                            </svg>
                        </a>
                    </div>
                </div>
                
                <div class="card-content">
                    ${release.content}
                </div>
                
                <div class="card-actions">
                    <button class="share-tweet-btn" data-id="${release.id}">
                        <svg class="icon-x-logo" viewBox="0 0 24 24">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet Update</span>
                    </button>
                </div>
            `;

            // Tweet button click handler
            const tweetBtn = card.querySelector('.share-tweet-btn');
            tweetBtn.addEventListener('click', () => {
                openTweetModal(release);
            });

            elements.releasesList.appendChild(card);
        });
    }

    // Determine color theme based on release type
    function getThemeColorClass(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'feature';
        if (t.includes('issue') || t.includes('bug')) return 'issue';
        if (t.includes('change')) return 'change';
        if (t.includes('deprecation')) return 'deprecation';
        return 'other';
    }

    // Convert HTML string to plain text for tweets
    function stripHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    }

    // Modal Operations
    function openTweetModal(release) {
        state.selectedRelease = release;
        
        // Badge style on modal
        const typeColor = getThemeColorClass(release.type);
        elements.modalNoteBadge.className = `preview-label type-badge ${typeColor}`;
        elements.modalNoteBadge.textContent = release.type;
        elements.modalNoteDate.textContent = release.date;
        
        // Clean preview text
        const plainText = stripHtml(release.content).replace(/\s+/g, ' ').trim();
        elements.modalNotePreviewText.textContent = plainText;

        // Generate draft tweet text
        const maxLengthContent = 130; // Truncate content to fit nicely
        let contentSnippet = plainText;
        if (contentSnippet.length > maxLengthContent) {
            contentSnippet = contentSnippet.substring(0, maxLengthContent - 3) + '...';
        }

        const tweetDraft = `🚨 BigQuery Update (${release.date})\n\n${release.type}: ${contentSnippet}\n\nRead details: ${release.link}\n#BigQuery #GoogleCloud`;
        
        elements.tweetTextarea.value = tweetDraft;
        elements.tweetModal.style.display = 'flex';
        
        // Focus and trigger counter
        elements.tweetTextarea.focus();
        elements.tweetTextarea.setSelectionRange(0, 0); // Put cursor at beginning
        updateTweetCounter();
    }

    function closeTweetModal() {
        elements.tweetModal.style.display = 'none';
        state.selectedRelease = null;
    }

    function updateTweetCounter() {
        const text = elements.tweetTextarea.value;
        const count = text.length;
        const remaining = CHAR_LIMIT - count;
        
        elements.charCount.textContent = remaining;

        // Ring progress logic
        const percent = Math.min(count / CHAR_LIMIT, 1);
        const offset = DASH_ARRAY - (percent * DASH_ARRAY);
        elements.charProgress.style.strokeDashoffset = offset;

        // Update colors based on length
        elements.charCount.className = '';
        if (remaining <= 20 && remaining >= 0) {
            elements.charCount.classList.add('warning');
            elements.charProgress.style.stroke = 'var(--accent-issue)';
        } else if (remaining < 0) {
            elements.charCount.classList.add('danger');
            elements.charProgress.style.stroke = 'var(--accent-deprecation)';
        } else {
            elements.charProgress.style.stroke = 'var(--accent-primary)';
        }

        // Limit feedback warning
        if (remaining < 0) {
            elements.charWarning.style.display = 'block';
            elements.submitTweetBtn.disabled = true;
            elements.submitTweetBtn.style.opacity = '0.5';
            elements.submitTweetBtn.style.cursor = 'not-allowed';
        } else {
            elements.charWarning.style.display = 'none';
            elements.submitTweetBtn.disabled = false;
            elements.submitTweetBtn.style.opacity = '1';
            elements.submitTweetBtn.style.cursor = 'pointer';
        }
    }

    function submitTweet() {
        const text = elements.tweetTextarea.value;
        if (text.length > CHAR_LIMIT) {
            showToast("Tweet exceeds the character limit!", "error");
            return;
        }

        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(tweetUrl, '_blank', 'width=550,height=420,toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes');
        
        closeTweetModal();
        showToast("Opening X (Twitter) composer...", "success");
    }
});
