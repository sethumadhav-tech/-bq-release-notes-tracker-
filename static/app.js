document.addEventListener('DOMContentLoaded', () => {
    // State
    let releases = [];
    let activeFilter = 'all';
    let searchQuery = '';
    
    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const searchInput = document.getElementById('search-input');
    const tagFilters = document.querySelectorAll('.tag-filter');
    const releasesContainer = document.getElementById('releases-container');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');
    const emptyState = document.getElementById('empty-state');
    
    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const submitTweetBtn = document.getElementById('submit-tweet-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');

    // Fetch Releases
    async function fetchReleases() {
        showLoading(true);
        showError(false, '');
        showEmpty(false);
        
        try {
            const response = await fetch('/api/releases');
            const data = await response.json();
            
            if (data.success) {
                releases = data.releases.map(release => {
                    return {
                        ...release,
                        parsedBlocks: parseEntryContent(release.content, release.title)
                    };
                });
                renderReleases();
            } else {
                throw new Error(data.error || 'Unknown error occurred');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            showError(true, error.message || 'Failed to fetch release notes feed. Please try again.');
        } finally {
            showLoading(false);
        }
    }

    // Parse Entry HTML into specific blocks
    function parseEntryContent(contentHtml, dateTitle) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = contentHtml;
        
        const blocks = [];
        const headers = tempDiv.querySelectorAll('h3, h4');
        
        if (headers.length === 0) {
            blocks.push({
                type: 'General',
                html: contentHtml,
                text: tempDiv.textContent.replace(/\s+/g, ' ').trim()
            });
        } else {
            headers.forEach((header) => {
                const type = header.textContent.trim();
                let htmlContent = '';
                let textContent = '';
                
                let sibling = header.nextElementSibling;
                while (sibling && sibling.tagName !== 'H3' && sibling.tagName !== 'H4') {
                    htmlContent += sibling.outerHTML;
                    textContent += sibling.textContent + ' ';
                    sibling = sibling.nextElementSibling;
                }
                
                // If there's no sibling text, use the header text itself or fallback
                if (!textContent.trim()) {
                    textContent = header.nextSibling ? header.nextSibling.textContent : '';
                }
                
                blocks.push({
                    type: type,
                    html: htmlContent || '<p>Details in release notes.</p>',
                    text: textContent.replace(/\s+/g, ' ').trim() || 'Details in release notes.'
                });
            });
        }
        return blocks;
    }

    // Helper to map type string to CSS class
    function getBadgeClass(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'badge-feature';
        if (t.includes('change')) return 'badge-change';
        if (t.includes('deprecat')) return 'badge-deprecation';
        if (t.includes('fix')) return 'badge-fix';
        return 'badge-change'; // fallback
    }

    // Render Releases Grid
    function renderReleases() {
        releasesContainer.innerHTML = '';
        
        // Filter list
        const filteredReleases = releases.map(release => {
            // Filter blocks inside the release
            const matchingBlocks = release.parsedBlocks.filter(block => {
                const matchesTag = activeFilter === 'all' || 
                    block.type.toLowerCase().includes(activeFilter.toLowerCase()) ||
                    (activeFilter === 'deprecation' && block.type.toLowerCase().includes('deprecat'));
                    
                const matchesSearch = !searchQuery || 
                    release.title.toLowerCase().includes(searchQuery) ||
                    block.type.toLowerCase().includes(searchQuery) ||
                    block.text.toLowerCase().includes(searchQuery);
                    
                return matchesTag && matchesSearch;
            });
            
            return {
                ...release,
                filteredBlocks: matchingBlocks
            };
        }).filter(release => release.filteredBlocks.length > 0);

        if (filteredReleases.length === 0) {
            showEmpty(true);
            return;
        }

        showEmpty(false);

        filteredReleases.forEach((release, index) => {
            const card = document.createElement('div');
            card.className = 'release-card';
            card.style.animationDelay = `${index * 0.05}s`;
            
            // Format Relative time or just display date
            const dateStr = release.title; 
            
            let blocksHtml = '';
            release.filteredBlocks.forEach((block, blockIndex) => {
                const badgeClass = getBadgeClass(block.type);
                blocksHtml += `
                    <div class="release-update-block">
                        <div class="update-badge-header">
                            <span class="badge ${badgeClass}">${block.type}</span>
                            <button class="btn-action-tweet" data-release-index="${releases.indexOf(release)}" data-block-index="${release.parsedBlocks.indexOf(block)}">
                                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                </svg>
                                Tweet Update
                            </button>
                        </div>
                        <div class="update-description">
                            ${block.html}
                        </div>
                    </div>
                `;
            });

            card.innerHTML = `
                <div class="card-header">
                    <h2 class="card-title">${release.title}</h2>
                    <span class="card-meta">BigQuery Release</span>
                </div>
                <div class="card-body">
                    ${blocksHtml}
                </div>
            `;
            
            releasesContainer.appendChild(card);
        });

        // Add Tweet listeners
        document.querySelectorAll('.btn-action-tweet').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const releaseIdx = e.currentTarget.getAttribute('data-release-index');
                const blockIdx = e.currentTarget.getAttribute('data-block-index');
                openTweetComposer(releaseIdx, blockIdx);
            });
        });
    }

    // Open Tweet Composer Modal
    function openTweetComposer(releaseIdx, blockIdx) {
        const release = releases[releaseIdx];
        const block = release.parsedBlocks[blockIdx];
        
        // Clean text and limit characters
        let cleanText = block.text;
        
        // Construct standard tweet prefix/suffix
        const prefix = `📢 BigQuery Update (${release.title}): [${block.type}]\n\n`;
        const suffix = `\n\n#BigQuery #GoogleCloud`;
        
        const availableLen = 280 - prefix.length - suffix.length;
        
        if (cleanText.length > availableLen) {
            cleanText = cleanText.substring(0, availableLen - 3) + '...';
        }
        
        const fullTweetText = `${prefix}${cleanText}${suffix}`;
        
        tweetTextarea.value = fullTweetText;
        updateCharCounter();
        
        tweetModal.classList.remove('hidden');
        tweetTextarea.focus();
    }

    // Update Tweet Character Counter
    function updateCharCounter() {
        const len = tweetTextarea.value.length;
        charCounter.textContent = `${len} / 280`;
        
        charCounter.className = 'char-counter';
        if (len > 250) {
            charCounter.classList.add('warning');
        }
        if (len > 280) {
            charCounter.classList.add('danger');
        }
    }

    // Share/Post on X
    function submitTweet() {
        const text = encodeURIComponent(tweetTextarea.value);
        const url = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(url, '_blank');
        tweetModal.classList.add('hidden');
    }

    // Toggle States Helpers
    function showLoading(show) {
        if (show) {
            loadingState.classList.remove('hidden');
            refreshBtn.classList.add('refreshing');
            refreshBtn.disabled = true;
        } else {
            loadingState.classList.add('hidden');
            refreshBtn.classList.remove('refreshing');
            refreshBtn.disabled = false;
        }
    }

    function showError(show, msg) {
        if (show) {
            errorMessage.textContent = msg;
            errorState.classList.remove('hidden');
            releasesContainer.classList.add('hidden');
        } else {
            errorState.classList.add('hidden');
            releasesContainer.classList.remove('hidden');
        }
    }

    function showEmpty(show) {
        if (show) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }
    }

    // Event Listeners
    refreshBtn.addEventListener('click', fetchReleases);
    retryBtn.addEventListener('click', fetchReleases);
    
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderReleases();
    });

    tagFilters.forEach(button => {
        button.addEventListener('click', (e) => {
            tagFilters.forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            activeFilter = e.target.getAttribute('data-type');
            renderReleases();
        });
    });

    // Modal Events
    closeModalBtn.addEventListener('click', () => tweetModal.classList.add('hidden'));
    cancelTweetBtn.addEventListener('click', () => tweetModal.classList.add('hidden'));
    submitTweetBtn.addEventListener('click', submitTweet);
    
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            tweetModal.classList.add('hidden');
        }
    });

    // Init
    fetchReleases();
});
