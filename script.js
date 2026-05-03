const genres = [
    { name: "Pop", icon: "ph-microphone-stage" },
    { name: "Rock", icon: "ph-guitar" },
    { name: "Hip Hop", icon: "ph-vinyl-record" },
    { name: "R&B", icon: "ph-heartbeat" },
    { name: "Jazz", icon: "ph-trumpet" },
    { name: "Classical", icon: "ph-piano-keys" },
    { name: "Electronic", icon: "ph-plug" },
    { name: "Dance", icon: "ph-disc" },
    { name: "Indie", icon: "ph-peace" },
    { name: "Alternative", icon: "ph-shuffle" },
    { name: "Latin", icon: "ph-maracas" },
    { name: "Reggae", icon: "ph-tree-palm" },
    { name: "Blues", icon: "ph-music-notes" },
    { name: "Metal", icon: "ph-lightning" },
    { name: "Soul", icon: "ph-speaker-hifi" },
    { name: "Funk", icon: "ph-wave-sine" },
    { name: "Punk", icon: "ph-scissors" },
    { name: "Disco", icon: "ph-sparkle" },
    { name: "House", icon: "ph-house" },
    { name: "Techno", icon: "ph-robot" },
    { name: "Ambient", icon: "ph-cloud" },
    { name: "Folk", icon: "ph-campfire" },
    { name: "Gospel", icon: "ph-hands-praying" },
    // 25 NEW GENRES
    { name: "Lofi", icon: "ph-coffee" },
    { name: "Synthwave", icon: "ph-car-profile" }
];

// Elements
const genresListEl = document.getElementById("genres-list");
const songGridEl = document.getElementById("song-grid");
const loaderEl = document.getElementById("loader");
const errorStateEl = document.getElementById("error-state");
const retryBtn = document.getElementById("retry-btn");
const currentGenreTitle = document.getElementById("current-genre-title");
const globalAudioPlayer = document.getElementById("global-audio-player");
const searchInput = document.getElementById("search-input");
const brandLogo = document.getElementById("brand-logo");
const mainHeader = document.querySelector(".main-header");
const volumeSlider = document.getElementById("volume-slider");
const volumeIcon = document.getElementById("volume-icon");
const toastContainer = document.getElementById("toast-container");
const favoritesNavBtn = document.getElementById("favorites-nav-btn");

// State
let currentGenre = null;
let playingSongId = null;
let songsData = [];
const PREVIEW_DURATION = 10; // 10 seconds limit

// Favorites LocalStorage
let favorites = JSON.parse(localStorage.getItem('yourfavgenre_favorites')) || [];

// Initialize App
function init() {
    renderGenres();
    setupAudioListeners();
    setupVolumeControl();
    
    // Pick the first genre (Pop) on load
    const firstGenre = genres[0].name;
    currentGenre = firstGenre;
    updateActiveGenreStyle();
    loadGenre(currentGenre);
    
    retryBtn.addEventListener("click", () => {
        if(currentGenre === 'Favorilerim') loadFavorites();
        else if(currentGenre) loadGenre(currentGenre);
    });

    brandLogo.addEventListener("click", () => {
        // Option 1: Load a random genre
        // Option 2: Go back to index.html (Already handled by onclick in HTML)
    });

    favoritesNavBtn.addEventListener("click", () => {
        currentGenre = 'Favorilerim';
        updateActiveGenreStyle();
        loadFavorites();
    });
    
    searchInput.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = songsData.filter(s => 
            s.trackName.toLowerCase().includes(term) || 
            s.artistName.toLowerCase().includes(term)
        );
        renderSongs(filtered);
    });
}

function renderGenres() {
    genresListEl.innerHTML = "";
    genres.forEach(genre => {
        const li = document.createElement("li");
        li.className = `genre-item ${genre.name === currentGenre ? "active" : ""}`;
        li.innerHTML = `<i class="ph ${genre.icon}"></i> <span>${genre.name}</span>`;
        li.addEventListener("click", () => {
            if (currentGenre !== genre.name) {
                currentGenre = genre.name;
                updateActiveGenreStyle();
                loadGenre(currentGenre);
            }
        });
        genresListEl.appendChild(li);
    });
}

function updateActiveGenreStyle() {
    // Regular genres
    const items = genresListEl.querySelectorAll(".genre-item");
    items.forEach(item => {
        const text = item.querySelector("span").textContent;
        if (text === currentGenre) item.classList.add("active");
        else item.classList.remove("active");
    });
    
    // Favorites nav
    if (currentGenre === 'Favorilerim') {
        favoritesNavBtn.classList.add("active");
    } else {
        favoritesNavBtn.classList.remove("active");
    }
}

async function loadGenre(genreName) {
    mainHeader.classList.remove("hidden");
    songGridEl.classList.remove("hidden");

    currentGenreTitle.textContent = genreName;
    searchInput.value = "";
    searchInput.disabled = true;
    
    songGridEl.innerHTML = "";
    loaderEl.classList.remove("hidden");
    errorStateEl.classList.add("hidden");
    stopAudio();

    try {
        // Map tricky genre names to better iTunes search terms to guarantee results
        let searchTerm = genreName;
        if (genreName === "Hip Hop") searchTerm = "rap";
        else if (genreName === "Blues") searchTerm = "blues guitar"; // Fixes pop artists flooding "blues" search
        else if (genreName === "Punk") searchTerm = "punk rock"; // Fixes daft punk flooding "punk" search
        else if (genreName === "Disco") searchTerm = "70s disco"; // Fixes panic at the disco flooding "disco" search
        else if (genreName === "K-Indie") searchTerm = "Korean Indie";
        else if (genreName === "K-RnB") searchTerm = "Korean R&B";
        else if (genreName === "Lo-Fi Hip Hop") searchTerm = "lofi hip hop";
        else if (genreName === "Chiptune") searchTerm = "8-bit video game";
        else if (genreName === "Ambient") searchTerm = "Ambient relax";

        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=song&limit=200`;
        const response = await fetch(url);
        
        if (!response.ok) throw new Error("Network error");
        
        const data = await response.json();
        
        // Strict Genre Filtering to fix iTunes API inaccuracies
        let validSongs = [];
        if (data.results) {
            // ONLY keep songs that actually have a 10-second preview URL to prevent playback errors
            const playableSongs = data.results.filter(song => song.previewUrl);

            validSongs = playableSongs.filter(song => {
                if (!song.primaryGenreName) return false;
                const primaryRaw = song.primaryGenreName.toLowerCase();
                const requestedRaw = genreName.toLowerCase();
                
                // Normalize by removing spaces and hyphens for robust matching
                const primary = primaryRaw.replace(/[-\s]/g, '');
                const requested = requestedRaw.replace(/[-\s]/g, '');
                
                // Special mappings for tricky genres that iTunes might classify differently
                if (requested === 'hiphop' || requested === 'rap' || requested === 'lofihiphop') return primary.includes('hiphop') || primary.includes('rap');
                if (requested === 'r&b' || requested === 'krnb') return primary.includes('r&b') || primary.includes('soul');
                if (requested === 'synthwave') return primary.includes('electronic') || primary.includes('synth');
                if (requested === 'lofi') return primary.includes('lofi') || primary.includes('electronic') || primary.includes('hiphop');
                if (requested === 'drill') return primary.includes('hiphop') || primary.includes('rap') || primary.includes('drill');
                if (requested === 'indie' || requested === 'kindie') return primary.includes('indie') || primary.includes('alternative');
                if (requested === 'emo') return primary.includes('emo') || primary.includes('alternative') || primary.includes('rock');
                if (requested === 'house' || requested === 'techno' || requested === 'trance' || requested === 'dubstep') return primary.includes('electronic') || primary.includes('dance') || primary.includes(requested);
                if (requested === 'reggaeton') return primary.includes('reggaeton') || primary.includes('latin');
                if (requested === 'kpop') return primary.includes('kpop') || primary.includes('korean');
                if (requested === 'jpop') return primary.includes('jpop') || primary.includes('japanese');
                if (requested === 'chiptune') return primary.includes('electronic') || primary.includes('video');
                if (requested === 'blues') return primary.includes('blues'); // Strict blues match
                if (requested === 'disco') return primary.includes('disco') || primary.includes('dance') || primary.includes('r&b') || primary.includes('soul') || primary.includes('pop');
                if (requested === 'punk') return primary.includes('punk') || primary.includes('alternative') || primary.includes('rock');
                
                // General strict match using normalized strings, or raw strings just in case
                return primary === requested || primary.includes(requested) || primaryRaw.includes(requestedRaw);
            });
            
            // Priority: Strict Valid Songs -> All Playable Songs matching the term
            if (validSongs.length >= 10) {
                songsData = validSongs.slice(0, 10);
            } else if (validSongs.length > 0) {
                // If we found some valid songs but less than 10, DO NOT PAD. Padding injects wrong genres.
                songsData = validSongs;
            } else if (playableSongs.length > 0) {
                // Total fallback if 0 valid songs
                songsData = playableSongs.slice(0, 10);
            } else {
                songsData = [];
            }
        }
        
        if (songsData.length > 0) {
            renderSongs(songsData);
            searchInput.disabled = false;
        } else {
            throw new Error("No results");
        }
    } catch (error) {
        console.error("Fetch error:", error);
        errorStateEl.classList.remove("hidden");
    } finally {
        loaderEl.classList.add("hidden");
    }
}

function loadFavorites() {
    mainHeader.classList.remove("hidden");
    songGridEl.classList.remove("hidden");

    currentGenreTitle.textContent = `${t("sidebar_favorites")} (${favorites.length})`;
    searchInput.value = "";
    searchInput.disabled = false;
    
    songGridEl.innerHTML = "";
    loaderEl.classList.add("hidden");
    errorStateEl.classList.add("hidden");
    stopAudio();
    
    songsData = favorites; // Point data to favorites for search to work
    
    if (favorites.length === 0) {
        songGridEl.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 40px; font-size: 16px;">${t("no_favorites")}</div>`;
    } else {
        renderSongs(favorites);
    }
}

function renderSongs(songs) {
    songGridEl.innerHTML = "";
    
    songs.forEach(song => {
        const artworkUrl = song.artworkUrl100 ? song.artworkUrl100.replace('100x100bb', '600x600bb') : 'assets/placeholder.jpg';
        const isFav = favorites.some(f => f.trackId === song.trackId);
        
        const card = document.createElement("div");
        card.className = "song-card";
        card.dataset.id = song.trackId;
        card.dataset.preview = song.previewUrl;
        
        card.innerHTML = `
            <div class="cover-wrapper">
                <img src="${artworkUrl}" alt="${song.trackName}" class="cover-image" loading="lazy">
                
                <div class="play-overlay">
                    <button class="play-btn" aria-label="Play ${song.trackName}">
                        <svg class="progress-ring hidden">
                            <circle class="progress-ring-circle" cx="27" cy="27" r="25"></circle>
                        </svg>
                        <i class="ph-fill ph-play play-icon"></i>
                        <div class="waves">
                            <div class="wave"></div>
                            <div class="wave"></div>
                            <div class="wave"></div>
                            <div class="wave"></div>
                        </div>
                    </button>
                </div>
            </div>
            <div class="song-info">
                <div class="song-title" title="${song.trackName}">${song.trackName}</div>
                <div class="song-artist" title="${song.artistName}">${song.artistName}</div>
            </div>
            <div class="card-actions">
                <button class="action-btn favorite ${isFav ? 'active' : ''}" title="${isFav ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}">
                    <i class="${isFav ? 'ph-fill' : 'ph'} ph-heart"></i>
                </button>
                <button class="action-btn share" title="Paylaş">
                    <i class="ph ph-share-network"></i>
                </button>
            </div>
        `;
        
        // Play via button
        const playBtn = card.querySelector(".play-btn");
        playBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            togglePlay(song.trackId, song.previewUrl, card);
        });

        // Play via card row (for mobile mode ease of use)
        card.addEventListener("click", (e) => {
            if (e.target.closest('.action-btn') || e.target.closest('.play-btn')) return;
            if (document.body.classList.contains('mobile-mode')) {
                togglePlay(song.trackId, song.previewUrl, card);
            }
        });
        
        // Favorite
        const favBtn = card.querySelector(".favorite");
        favBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(song, favBtn);
        });
        
        // Share
        const shareBtn = card.querySelector(".share");
        shareBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            copyToClipboard(`${song.trackName} - ${song.artistName}`, shareBtn);
        });
        
        songGridEl.appendChild(card);
    });
}

// Utilities Functions
function toggleFavorite(song, btnEl) {
    const index = favorites.findIndex(f => f.trackId === song.trackId);
    
    if (index > -1) {
        favorites.splice(index, 1);
        btnEl.classList.remove("active");
        btnEl.querySelector("i").className = "ph ph-heart";
        showToast(t("toast_fav_removed"), "ph-heart-break");
        
        // If we are currently in favorites view, remove the card visually
        if (currentGenre === 'Favorilerim') {
            loadFavorites();
        }
    } else {
        favorites.push(song);
        btnEl.classList.add("active");
        btnEl.querySelector("i").className = "ph-fill ph-heart";
        showToast(t("toast_fav_added"), "ph-heart");
    }
    
    localStorage.setItem('yourfavgenre_favorites', JSON.stringify(favorites));
    
    if (currentGenre === 'Favorilerim') {
        currentGenreTitle.textContent = `${t("sidebar_favorites")} (${favorites.length})`;
    }
}

function copyToClipboard(text, btnEl) {
    navigator.clipboard.writeText(text).then(() => {
        showToast(t("toast_copied"), "ph-check-circle");
    }).catch(err => {
        showToast(t("toast_copy_failed"), "ph-warning-circle");
    });
}

function showToast(message, iconClass) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<i class="${iconClass}"></i> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add("hiding");
        toast.addEventListener("animationend", () => toast.remove());
    }, 3000);
}

function setupVolumeControl() {
    globalAudioPlayer.volume = volumeSlider.value;
    
    volumeSlider.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        globalAudioPlayer.volume = val;
        
        if (val === 0) volumeIcon.className = "ph-fill ph-speaker-x";
        else if (val < 0.5) volumeIcon.className = "ph-fill ph-speaker-low";
        else volumeIcon.className = "ph-fill ph-speaker-high";
    });
}

function togglePlay(id, previewUrl, cardElement) {
    if (playingSongId === id) {
        stopAudio();
    } else {
        stopAudio();
        
        playingSongId = id;
        cardElement.classList.add("playing");
        
        const progressRing = cardElement.querySelector(".progress-ring");
        progressRing.classList.remove("hidden");
        
        globalAudioPlayer.src = previewUrl;
        globalAudioPlayer.play().catch(e => console.error("Playback prevented:", e));
    }
}

function stopAudio() {
    globalAudioPlayer.pause();
    globalAudioPlayer.currentTime = 0;
    
    if (playingSongId) {
        const prevCard = document.querySelector(`.song-card[data-id="${playingSongId}"]`);
        if (prevCard) {
            prevCard.classList.remove("playing");
            const ring = prevCard.querySelector(".progress-ring");
            const circle = prevCard.querySelector(".progress-ring-circle");
            if(ring) ring.classList.add("hidden");
            if(circle) circle.style.strokeDashoffset = 157; // Reset
        }
    }
    playingSongId = null;
}

function setupAudioListeners() {
    globalAudioPlayer.addEventListener("timeupdate", () => {
        if (!playingSongId) return;
        
        const current = globalAudioPlayer.currentTime;
        
        const card = document.querySelector(`.song-card[data-id="${playingSongId}"]`);
        if (card) {
            const circle = card.querySelector(".progress-ring-circle");
            if (circle) {
                const offset = 157 - (current / PREVIEW_DURATION) * 157;
                circle.style.strokeDashoffset = offset;
            }
        }
        
        if (current >= PREVIEW_DURATION) {
            stopAudio();
        }
    });
    
    globalAudioPlayer.addEventListener("ended", stopAudio);
}

// React to language changes
window.addEventListener('languageChanged', () => {
    if (currentGenre === 'Favorilerim') {
        currentGenreTitle.textContent = `${t("sidebar_favorites")} (${favorites.length})`;
        if (favorites.length === 0) {
            songGridEl.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 40px; font-size: 16px;">${t("no_favorites")}</div>`;
        }
    }
});

document.addEventListener("DOMContentLoaded", init);