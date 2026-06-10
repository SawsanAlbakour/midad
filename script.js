// ---------- STATE ----------
let allPosts = [];
let favoriteIds = new Set();
let isLoading = true;
let currentView = 'home';
let selectedPostId = null;

// ---------- DOM ----------
const root = document.getElementById('root');

// ---------- LOCAL STORAGE ----------
function loadFavoritesFromStorage() {
    const stored = localStorage.getItem('blog_favorites');
    if (stored) {
        try {
            const arr = JSON.parse(stored);
            if (Array.isArray(arr)) {
                favoriteIds.clear();
                arr.forEach(id => favoriteIds.add(Number(id)));
            }
        } catch(e) { console.error(e); }
    }
}

function persistFavorites() {
    const arr = Array.from(favoriteIds);
    localStorage.setItem('blog_favorites', JSON.stringify(arr));
    renderCurrentView();
}

function toggleFavorite(postId) {
    if (favoriteIds.has(postId)) {
        favoriteIds.delete(postId);
    } else {
        favoriteIds.add(postId);
    }
    persistFavorites();
}

function isFavorite(postId) {
    return favoriteIds.has(postId);
}

// ---------- API ----------
async function fetchPosts() {
    isLoading = true;
    renderCurrentView();
    try {
        const response = await fetch('https://dummyjson.com/posts?limit=30');
        const data = await response.json();
        if (data && data.posts && Array.isArray(data.posts)) {
            allPosts = data.posts.map(post => ({
                id: post.id,
                title: post.title,
                body: post.body,
                tags: post.tags || []
            }));
        } else {
            allPosts = [];
        }
    } catch (error) {
        console.error('Error:', error);
        allPosts = [];
    } finally {
        isLoading = false;
        renderCurrentView();
    }
}

// ---------- NAVIGATION ----------
function navigateTo(view, postId = null) {
    if (view === 'home') {
        currentView = 'home';
        selectedPostId = null;
        window.location.hash = '#home';
    } else if (view === 'favorites') {
        currentView = 'favorites';
        selectedPostId = null;
        window.location.hash = '#favorites';
    } else if (view === 'details' && postId) {
        currentView = 'details';
        selectedPostId = postId;
        window.location.hash = 'details/' + postId;
    }
    renderCurrentView();
}

function handleHashChange() {
    const hash = window.location.hash.slice(1);
    if (hash === 'home' || hash === '') {
        currentView = 'home';
        selectedPostId = null;
    } else if (hash === 'favorites') {
        currentView = 'favorites';
        selectedPostId = null;
    } else if (hash.indexOf('details/') === 0) {
        const parts = hash.split('/');
        const id = parseInt(parts[1], 10);
        if (!isNaN(id) && id > 0) {
            currentView = 'details';
            selectedPostId = id;
        } else {
            currentView = 'home';
            window.location.hash = '#home';
        }
    } else {
        currentView = 'home';
        window.location.hash = '#home';
    }
    renderCurrentView();
}

// ---------- HELPERS ----------
function getPostById(id) {
    for (let i = 0; i < allPosts.length; i++) {
        if (allPosts[i].id === id) return allPosts[i];
    }
    return null;
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;');
}

// ---------- RENDER ----------
function renderHomePage() {
    if (isLoading) {
        return '<div class="loading-spinner">🌿 جلب المقالات ...</div>';
    }
    if (allPosts.length === 0) {
        return '<div class="empty-state">✨ لا توجد مقالات حالياً</div>';
    }

    let postsHtml = '';
    for (let i = 0; i < allPosts.length; i++) {
        const post = allPosts[i];
        const favActive = isFavorite(post.id);
        let tagsHtml = '';
        const tags = post.tags || [];
        for (let j = 0; j < tags.length; j++) {
            tagsHtml += '<span class="tag">#' + escapeHtml(tags[j]) + '</span>';
        }
        postsHtml += '<div class="post-card">' +
            '<h3 class="post-title">' + escapeHtml(post.title) + '</h3>' +
            '<div class="post-body">' + escapeHtml(post.body.slice(0, 120)) + (post.body.length > 120 ? '...' : '') + '</div>' +
            '<div class="tags-container">' + tagsHtml + '</div>' +
            '<div class="card-actions">' +
                '<button class="btn-fav ' + (favActive ? 'active' : '') + '" data-action="fav" data-id="' + post.id + '">' + (favActive ? '💚 مفضلة' : '🤍 أضف للمفضلة') + '</button>' +
                '<button class="btn-details" data-action="details" data-id="' + post.id + '">📖 تفاصيل</button>' +
            '</div>' +
        '</div>';
    }
    return '<div class="posts-grid">' + postsHtml + '</div>';
}

function renderFavoritesPage() {
    let favoritePosts = [];
    for (let i = 0; i < allPosts.length; i++) {
        if (favoriteIds.has(allPosts[i].id)) {
            favoritePosts.push(allPosts[i]);
        }
    }

    if (isLoading && allPosts.length === 0) {
        return '<div class="loading-spinner">جاري التحميل...</div>';
    }
    if (favoritePosts.length === 0) {
        return '<div class="empty-state">⭐ لا توجد مقالات مفضلة بعد. أضف بعضاً من الصفحة الرئيسية!</div>';
    }

    let postsHtml = '';
    for (let i = 0; i < favoritePosts.length; i++) {
        const post = favoritePosts[i];
        let tagsHtml = '';
        const tags = post.tags || [];
        for (let j = 0; j < tags.length; j++) {
            tagsHtml += '<span class="tag">#' + escapeHtml(tags[j]) + '</span>';
        }
        postsHtml += '<div class="post-card">' +
            '<h3 class="post-title">' + escapeHtml(post.title) + '</h3>' +
            '<div class="post-body">' + escapeHtml(post.body.slice(0, 120)) + (post.body.length > 120 ? '...' : '') + '</div>' +
            '<div class="tags-container">' + tagsHtml + '</div>' +
            '<div class="card-actions">' +
                '<button class="btn-fav active" data-action="removeFav" data-id="' + post.id + '">🗑️ إزالة من المفضلة</button>' +
                '<button class="btn-details" data-action="details" data-id="' + post.id + '">🔍 تفاصيل</button>' +
            '</div>' +
        '</div>';
    }
    return '<div class="posts-grid">' + postsHtml + '</div>';
}

function renderDetailsPage() {
    const post = getPostById(selectedPostId);
    if (!post) {
        return '<div class="empty-state">⚠️ المقال غير موجود <button class="back-button" id="backHomeFromError">الرجوع للرئيسية</button></div>';
    }
    const isFav = isFavorite(post.id);
    let tagsHtml = '';
    const tags = post.tags || [];
    for (let j = 0; j < tags.length; j++) {
        tagsHtml += '<span class="tag">#' + escapeHtml(tags[j]) + '</span>';
    }
    return '<div class="details-card">' +
        '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:1.5rem;">' +
            '<h2 style="font-size:1.9rem; color:#134E4A;">' + escapeHtml(post.title) + '</h2>' +
            '<button class="btn-fav ' + (isFav ? 'active' : '') + '" id="detailFavBtn" data-id="' + post.id + '">' + (isFav ? '💚 إزالة من المفضلة' : '🤍 أضف للمفضلة') + '</button>' +
        '</div>' +
        '<div class="tags-container">' + tagsHtml + '</div>' +
        '<div class="post-body" style="margin:1rem 0; line-height:1.7;">' + escapeHtml(post.body) + '</div>' +
        '<div style="margin-top:2rem; display:flex; gap:1rem;">' +
            '<button class="back-button" id="backFromDetails">← العودة للرئيسية</button>' +
            '<button class="back-button" id="viewFavFromDetails" style="background:#0D9488; color:white; border:none;">⭐ مفضلاتي</button>' +
        '</div>' +
    '</div>';
}

function renderCurrentView() {
    const favoriteCount = favoriteIds.size;
    let headerHtml = '';

    if (currentView === 'home') {
        headerHtml = '<div class="header">' +
            '<div class="logo-area">' +
                '<span class="logo-icon">🌊</span>' +
                '<span class="logo-text">مدونة الموج</span>' +
            '</div>' +
            '<div class="nav-menu">' +
                '<button class="nav-link active" data-nav="home">🏠 الرئيسية</button>' +
                '<button class="nav-link" data-nav="favorites">⭐ المفضلة <span class="favorite-badge">' + favoriteCount + '</span></button>' +
            '</div>' +
        '</div>';
    } else if (currentView === 'favorites') {
        headerHtml = '<div class="header">' +
            '<div class="logo-area">' +
                '<button class="back-button" id="backToHomeBtn">← العودة للرئيسية</button>' +
                '<span class="logo-text" style="margin-left:0.5rem;">⭐ مفضلاتي</span>' +
            '</div>' +
            '<div class="nav-menu">' +
                '<span class="favorite-badge">❤️ ' + favoriteCount + ' مقال</span>' +
            '</div>' +
        '</div>';
    } else if (currentView === 'details') {
        headerHtml = '<div class="header">' +
            '<div class="logo-area">' +
                '<button class="back-button" id="detailsBackHomeBtn">← العودة للرئيسية</button>' +
                '<span class="logo-text" style="margin-left:0.5rem;">📄 تفاصيل المقال</span>' +
            '</div>' +
            '<div class="nav-menu">' +
                '<button class="nav-link" id="gotoFavFromDetailsHeader">⭐ المفضلة (' + favoriteCount + ')</button>' +
            '</div>' +
        '</div>';
    }

    let mainContent = '';
    if (currentView === 'home') {
        mainContent = renderHomePage();
    } else if (currentView === 'favorites') {
        mainContent = renderFavoritesPage();
    } else if (currentView === 'details') {
        mainContent = renderDetailsPage();
    }

    root.innerHTML = headerHtml + '<main class="app-container">' + mainContent + '</main>';
    attachEventListeners();
}

// ---------- EVENT LISTENERS ----------
function attachEventListeners() {
    var homeNavs = document.querySelectorAll('[data-nav="home"]');
    for (var i = 0; i < homeNavs.length; i++) {
        homeNavs[i].onclick = function() { navigateTo('home'); };
    }

    var favNavs = document.querySelectorAll('[data-nav="favorites"]');
    for (var i = 0; i < favNavs.length; i++) {
        favNavs[i].onclick = function() { navigateTo('favorites'); };
    }

    var backToHome = document.getElementById('backToHomeBtn');
    if (backToHome) backToHome.onclick = function() { navigateTo('home'); };

    var detailsBackHome = document.getElementById('detailsBackHomeBtn');
    if (detailsBackHome) detailsBackHome.onclick = function() { navigateTo('home'); };

    var backFromDetails = document.getElementById('backFromDetails');
    if (backFromDetails) backFromDetails.onclick = function() { navigateTo('home'); };

    var viewFav = document.getElementById('viewFavFromDetails');
    if (viewFav) viewFav.onclick = function() { navigateTo('favorites'); };

    var gotoFavHeader = document.getElementById('gotoFavFromDetailsHeader');
    if (gotoFavHeader) gotoFavHeader.onclick = function() { navigateTo('favorites'); };

    var backHomeError = document.getElementById('backHomeFromError');
    if (backHomeError) backHomeError.onclick = function() { navigateTo('home'); };

    var self = this;
    root.onclick = function(e) {
        var btn = e.target.closest('[data-action]');
        if (!btn) return;
        var action = btn.getAttribute('data-action');
        var id = parseInt(btn.getAttribute('data-id'), 10);
        if (action === 'fav' || action === 'removeFav') {
            toggleFavorite(id);
        } else if (action === 'details') {
            navigateTo('details', id);
        }
    };

    var detailFav = document.getElementById('detailFavBtn');
    if (detailFav) {
        var newBtn = detailFav.cloneNode(true);
        detailFav.parentNode.replaceChild(newBtn, detailFav);
        newBtn.onclick = function() {
            var id = parseInt(newBtn.getAttribute('data-id'), 10);
            toggleFavorite(id);
        };
    }
}

// ---------- INIT ----------
async function init() {
    loadFavoritesFromStorage();
    await fetchPosts();
    window.addEventListener('hashchange', handleHashChange);
    if (!window.location.hash || window.location.hash === '#') {
        window.location.hash = '#home';
    } else {
        handleHashChange();
    }
}

init();