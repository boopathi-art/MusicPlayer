// ==========================================================================
// AuraSound - Advanced Web Audio Player Script
// ==========================================================================

// Default Royalty-Free Music Library with Lyrics & Cover Art
const defaultSongs = [
    {
        id: "default-1",
        title: "Ambient Horizon",
        artist: "SoundHelix",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=400&q=80",
        lyrics: `[00:05] Drifting through the midnight skies
[00:12] Echoes of the quiet night
[00:20] Stars illuminate the mind
[00:30] Endless horizons left behind
[00:45] Feel the rhythm of the tide
[01:00] Peace and harmony inside`
    },
    {
        id: "default-2",
        title: "Synthwave Pulse",
        artist: "Retro Beat Maker",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
        cover: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&q=80",
        lyrics: `[00:04] Neon lights fading in the dark
[00:15] Electric dreams begin to spark
[00:28] Cruising down the digital highway
[00:40] Lost in the synthwaves of yesterday
[00:55] Cybernetic heartbeat strong
[01:10] Where we belong`
    },
    {
        id: "default-3",
        title: "Lofi Cafe Sunset",
        artist: "Chill Hop Collective",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
        cover: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=400&q=80",
        lyrics: `[00:02] Soft rain tapping on the pane
[00:14] Warm coffee soothing every pain
[00:26] Gentle vinyl crackle in the room
[00:42] Watching evening flowers bloom
[00:58] Slow down, take a deep breath
[01:12] Relaxing thoughts of quiet rest`
    },
    {
        id: "default-4",
        title: "Midnight Odyssey",
        artist: "Starlight Echoes",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
        cover: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=400&q=80",
        lyrics: `[00:08] Galaxies spinning far away
[00:22] Chasing memories of the day
[00:36] Celestial harmonies unite
[00:50] Radiating pure starlight
[01:05] Journey through the deep space
[01:20] In this timeless place`
    },
    {
        id: "default-5",
        title: "Acoustic Breeze",
        artist: "Melodic Strings",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
        cover: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=400&q=80",
        lyrics: `[00:05] Acoustic chords floating on the wind
[00:18] Where new beginnings start again
[00:32] Golden sunlight warming up the ground
[00:46] Joyful melodies all around
[01:02] Sing along to the ocean breeze
[01:18] Living life with calm and ease`
    }
];

// App State Initialization
let songs = [...defaultSongs];
let currentSongIndex = 0;
let isPlaying = false;
let isShuffle = false;
let repeatState = "off"; // "off", "all", "one"
let isMuted = false;
let lastVolume = 0.8;
let currentFilterMode = "all"; // "all" or "favs"
let favoriteIds = new Set(JSON.parse(localStorage.getItem("aura_favs") || "[]"));

// DOM Elements
const audio = document.getElementById("audio");
const playerContainer = document.querySelector(".player-container");
const playBtn = document.getElementById("play");
const nextBtn = document.getElementById("next");
const prevBtn = document.getElementById("prev");
const shuffleBtn = document.getElementById("shuffle");
const repeatBtn = document.getElementById("repeat");
const repeatIndicator = document.getElementById("repeat-indicator");
const favoriteBtn = document.getElementById("favorite-btn");

const title = document.getElementById("title");
const artist = document.getElementById("artist");
const cover = document.getElementById("cover");
const vinyl = document.getElementById("vinyl");

const progress = document.getElementById("progress");
const progressFill = document.getElementById("progress-fill");
const currentTimeDisplay = document.getElementById("current-time");
const durationDisplay = document.getElementById("duration");

const volume = document.getElementById("volume");
const volumeFill = document.getElementById("volume-fill");
const muteBtn = document.getElementById("mute-btn");
const volumeIcon = document.getElementById("volume-icon");
const speedSelect = document.getElementById("speed-select");

const playlistUl = document.getElementById("playlist");
const searchInput = document.getElementById("search-input");
const filterAllBtn = document.getElementById("filter-all");
const filterFavsBtn = document.getElementById("filter-favs");

const fileInput = document.getElementById("file-input");
const dropZone = document.getElementById("drop-zone");

const themeSelect = document.getElementById("theme-select");
const shortcutsBtn = document.getElementById("shortcuts-btn");
const shortcutsModal = document.getElementById("shortcuts-modal");
const closeModalBtn = document.getElementById("close-modal");

const tabBtns = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

const lyricsContent = document.getElementById("lyrics-content");

// Web Audio API & Visualizer State
let audioCtx = null;
let analyser = null;
let sourceNode = null;
let eqNodes = [];
const canvas = document.getElementById("visualizer");
const canvasCtx = canvas.getContext("2d");
let animationFrameId = null;

// Frequency Bands for 5-Band Equalizer (60, 230, 910, 3600, 14000)
const eqFrequencies = [60, 230, 910, 3600, 14000];
const eqPresets = {
    flat: [0, 0, 0, 0, 0],
    bass: [7, 5, 1, -1, -2],
    vocal: [-2, 2, 6, 3, -1],
    treble: [-3, -1, 2, 6, 8],
    electronic: [5, 3, 0, 4, 6],
    rock: [6, 3, -1, 2, 5]
};

// ==========================================================================
// Web Audio API & Visualizer Setup
// ==========================================================================
function initAudioEngine() {
    if (audioCtx) return;

    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64; // Smooth bar spectrum

        // Create Source
        sourceNode = audioCtx.createMediaElementSource(audio);

        // Build 5-band EQ filters using BiquadFilterNode
        eqNodes = eqFrequencies.map((freq, index) => {
            const filter = audioCtx.createBiquadFilter();
            if (index === 0) {
                filter.type = "lowshelf";
            } else if (index === eqFrequencies.length - 1) {
                filter.type = "highshelf";
            } else {
                filter.type = "peaking";
                filter.Q.value = 1.0;
            }
            filter.frequency.value = freq;
            filter.gain.value = 0;
            return filter;
        });

        // Chain nodes: Source -> EQ1 -> EQ2 -> EQ3 -> EQ4 -> EQ5 -> Analyser -> Destination
        let lastNode = sourceNode;
        eqNodes.forEach(node => {
            lastNode.connect(node);
            lastNode = node;
        });
        lastNode.connect(analyser);
        analyser.connect(audioCtx.destination);

        startVisualizer();
    } catch (err) {
        console.warn("Web Audio API not supported or blocked:", err);
    }
}

function startVisualizer() {
    if (!analyser || !canvasCtx) return;

    function renderFrame() {
        animationFrameId = requestAnimationFrame(renderFrame);

        const width = canvas.width = canvas.parentElement.clientWidth;
        const height = canvas.height = canvas.parentElement.clientHeight;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        canvasCtx.clearRect(0, 0, width, height);

        const barWidth = (width / bufferLength) * 1.5;
        let x = 0;

        // Get primary accent color dynamically from CSS
        const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--primary-accent').trim() || '#8b5cf6';

        for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height * 0.85;

            const gradient = canvasCtx.createLinearGradient(0, height, 0, height - barHeight);
            gradient.addColorStop(0, accentColor);
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0.8)');

            canvasCtx.fillStyle = gradient;
            canvasCtx.fillRect(x, height - barHeight, barWidth - 3, barHeight);

            x += barWidth + 2;
        }
    }

    renderFrame();
}

// ==========================================================================
// Player Controls & Logic
// ==========================================================================

function loadSong(index, shouldPlay = false) {
    if (index < 0 || index >= songs.length) return;

    currentSongIndex = index;
    const song = songs[currentSongIndex];

    audio.src = song.src;
    title.textContent = song.title;
    artist.textContent = song.artist;
    cover.src = song.cover;

    // Update favorite heart button state
    if (favoriteIds.has(song.id)) {
        favoriteBtn.classList.add("active");
        favoriteBtn.querySelector("i").className = "fas fa-heart";
    } else {
        favoriteBtn.classList.remove("active");
        favoriteBtn.querySelector("i").className = "far fa-heart";
    }

    // Load Lyrics
    if (song.lyrics) {
        lyricsContent.textContent = song.lyrics;
    } else {
        lyricsContent.innerHTML = `<p class="lyrics-placeholder">No lyrics available for this song.</p>`;
    }

    updatePlaylistUI();

    if (shouldPlay) {
        playSong();
    }
}

function playSong() {
    initAudioEngine();
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    audio.play().then(() => {
        isPlaying = true;
        playerContainer.classList.add("playing");
        playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    }).catch(err => {
        console.log("Autoplay prevented or audio load error:", err);
    });
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    playerContainer.classList.remove("playing");
    playBtn.innerHTML = '<i class="fas fa-play"></i>';
}

function togglePlay() {
    if (isPlaying) {
        pauseSong();
    } else {
        playSong();
    }
}

function nextSong() {
    if (isShuffle) {
        currentSongIndex = Math.floor(Math.random() * songs.length);
    } else {
        currentSongIndex = (currentSongIndex + 1) % songs.length;
    }
    loadSong(currentSongIndex, true);
}

function prevSong() {
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }

    if (isShuffle) {
        currentSongIndex = Math.floor(Math.random() * songs.length);
    } else {
        currentSongIndex = (currentSongIndex - 1 + songs.length) % songs.length;
    }
    loadSong(currentSongIndex, true);
}

// Modes (Shuffle / Repeat)
function toggleShuffle() {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
}

function toggleRepeat() {
    if (repeatState === "off") {
        repeatState = "all";
        repeatBtn.classList.add("active");
        repeatIndicator.textContent = "ALL";
    } else if (repeatState === "all") {
        repeatState = "one";
        repeatBtn.classList.add("active");
        repeatIndicator.textContent = "1";
    } else {
        repeatState = "off";
        repeatBtn.classList.remove("active");
        repeatIndicator.textContent = "";
    }
}

// Volume Controls
function setVolume(val) {
    audio.volume = val;
    volume.value = val;
    volumeFill.style.width = `${val * 100}%`;

    if (val == 0) {
        isMuted = true;
        volumeIcon.className = "fas fa-volume-mute";
    } else if (val < 0.5) {
        isMuted = false;
        volumeIcon.className = "fas fa-volume-down";
    } else {
        isMuted = false;
        volumeIcon.className = "fas fa-volume-up";
    }
}

function toggleMute() {
    if (isMuted) {
        setVolume(lastVolume || 0.8);
    } else {
        lastVolume = audio.volume;
        setVolume(0);
    }
}

// Speed Control
speedSelect.addEventListener("change", (e) => {
    audio.playbackRate = parseFloat(e.target.value);
});

// Favorites Toggle
function toggleFavorite(index) {
    const song = songs[index];
    if (!song) return;

    if (favoriteIds.has(song.id)) {
        favoriteIds.delete(song.id);
    } else {
        favoriteIds.add(song.id);
    }

    localStorage.setItem("aura_favs", JSON.stringify([...favoriteIds]));

    if (index === currentSongIndex) {
        if (favoriteIds.has(song.id)) {
            favoriteBtn.classList.add("active");
            favoriteBtn.querySelector("i").className = "fas fa-heart";
        } else {
            favoriteBtn.classList.remove("active");
            favoriteBtn.querySelector("i").className = "far fa-heart";
        }
    }

    updatePlaylistUI();
}

// ==========================================================================
// Playlist & UI Rendering
// ==========================================================================

function updatePlaylistUI() {
    playlistUl.innerHTML = "";

    const searchTerm = searchInput.value.toLowerCase().trim();

    songs.forEach((song, index) => {
        const matchesSearch = song.title.toLowerCase().includes(searchTerm) || song.artist.toLowerCase().includes(searchTerm);
        const matchesFav = currentFilterMode === "favs" ? favoriteIds.has(song.id) : true;

        if (!matchesSearch || !matchesFav) return;

        const li = document.createElement("li");
        li.className = `playlist-item ${index === currentSongIndex ? "active-song" : ""}`;

        const isFav = favoriteIds.has(song.id);

        li.innerHTML = `
            <div class="item-left">
                <img src="${song.cover}" alt="cover" class="item-thumb">
                <div class="item-info">
                    <span class="item-title">${song.title}</span>
                    <span class="item-artist">${song.artist}</span>
                </div>
            </div>
            <div class="item-actions">
                <button class="item-fav ${isFav ? "active" : ""}" data-index="${index}">
                    <i class="${isFav ? "fas" : "far"} fa-heart"></i>
                </button>
                ${song.isUserAdded ? `<button class="item-del" data-index="${index}"><i class="fas fa-trash-alt"></i></button>` : ""}
            </div>
        `;

        li.addEventListener("click", (e) => {
            if (e.target.closest(".item-fav") || e.target.closest(".item-del")) return;
            loadSong(index, true);
        });

        const favBtnEl = li.querySelector(".item-fav");
        favBtnEl.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(index);
        });

        if (song.isUserAdded) {
            const delBtnEl = li.querySelector(".item-del");
            delBtnEl.addEventListener("click", (e) => {
                e.stopPropagation();
                deleteUserSong(index);
            });
        }

        playlistUl.appendChild(li);
    });

    if (playlistUl.children.length === 0) {
        playlistUl.innerHTML = `<li class="playlist-placeholder" style="padding:15px; text-align:center; color:var(--text-muted); font-size:0.85rem;">No tracks found.</li>`;
    }
}

// User Local File Upload & Drag-Drop
function handleAudioFiles(files) {
    Array.from(files).forEach(file => {
        if (!file.type.startsWith("audio/")) return;

        const objectUrl = URL.createObjectURL(file);
        const fileName = file.name.replace(/\.[^/.]+$/, "");
        const parts = fileName.split("-");

        const songObj = {
            id: "user-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6),
            title: parts[1] ? parts[1].trim() : parts[0].trim(),
            artist: parts[1] ? parts[0].trim() : "Local Track",
            src: objectUrl,
            cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=400&q=80",
            lyrics: "Local audio file uploaded.",
            isUserAdded: true
        };

        songs.push(songObj);
    });

    updatePlaylistUI();
    loadSong(songs.length - files.length, true);
}

function deleteUserSong(index) {
    if (index === currentSongIndex) {
        pauseSong();
    }
    songs.splice(index, 1);
    if (currentSongIndex >= songs.length) {
        currentSongIndex = Math.max(0, songs.length - 1);
    }
    updatePlaylistUI();
    if (songs.length > 0) {
        loadSong(currentSongIndex, isPlaying);
    }
}

// ==========================================================================
// Equalizer Controls
// ==========================================================================

function setEqualizerPreset(presetName) {
    const values = eqPresets[presetName] || eqPresets.flat;
    const sliders = document.querySelectorAll(".eq-slider");

    sliders.forEach((slider, i) => {
        slider.value = values[i];
        if (eqNodes[i]) {
            eqNodes[i].gain.value = values[i];
        }
        const valSpan = slider.parentElement.querySelector(".eq-value");
        if (valSpan) {
            valSpan.textContent = `${values[i] > 0 ? "+" : ""}${values[i]}dB`;
        }
    });
}

document.querySelectorAll(".eq-slider").forEach((slider, i) => {
    slider.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (eqNodes[i]) {
            eqNodes[i].gain.value = val;
        }
        const valSpan = slider.parentElement.querySelector(".eq-value");
        if (valSpan) {
            valSpan.textContent = `${val > 0 ? "+" : ""}${val}dB`;
        }
        document.getElementById("eq-preset").value = "flat";
    });
});

document.getElementById("eq-preset").addEventListener("change", (e) => {
    setEqualizerPreset(e.target.value);
});

document.getElementById("eq-reset-btn").addEventListener("click", () => {
    setEqualizerPreset("flat");
    document.getElementById("eq-preset").value = "flat";
});

// ==========================================================================
// Event Listeners & Binding
// ==========================================================================

playBtn.addEventListener("click", togglePlay);
nextBtn.addEventListener("click", nextSong);
prevBtn.addEventListener("click", prevSong);
shuffleBtn.addEventListener("click", toggleShuffle);
repeatBtn.addEventListener("click", toggleRepeat);
favoriteBtn.addEventListener("click", () => toggleFavorite(currentSongIndex));

// Audio Time Update & Seeking
audio.addEventListener("timeupdate", () => {
    if (isNaN(audio.duration)) return;

    progress.max = audio.duration;
    progress.value = audio.currentTime;

    const percent = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = `${percent}%`;

    currentTimeDisplay.textContent = formatTime(audio.currentTime);
    durationDisplay.textContent = formatTime(audio.duration);
});

progress.addEventListener("input", () => {
    audio.currentTime = progress.value;
    const percent = (progress.value / audio.duration) * 100;
    progressFill.style.width = `${percent}%`;
});

// Audio Ended Event
audio.addEventListener("ended", () => {
    if (repeatState === "one") {
        audio.currentTime = 0;
        playSong();
    } else if (repeatState === "all" || isShuffle || currentSongIndex < songs.length - 1) {
        nextSong();
    } else {
        pauseSong();
    }
});

// Volume Slider Event
volume.addEventListener("input", (e) => {
    setVolume(parseFloat(e.target.value));
});

muteBtn.addEventListener("click", toggleMute);

// Search & Filter Events
searchInput.addEventListener("input", updatePlaylistUI);

filterAllBtn.addEventListener("click", () => {
    currentFilterMode = "all";
    filterAllBtn.classList.add("active");
    filterFavsBtn.classList.remove("active");
    updatePlaylistUI();
});

filterFavsBtn.addEventListener("click", () => {
    currentFilterMode = "favs";
    filterFavsBtn.classList.add("active");
    filterAllBtn.classList.remove("active");
    updatePlaylistUI();
});

// Drag & Drop Upload Events
fileInput.addEventListener("change", (e) => handleAudioFiles(e.target.files));

dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length) {
        handleAudioFiles(e.dataTransfer.files);
    }
});

// Tab Switcher
tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        tabBtns.forEach(b => b.classList.remove("active"));
        tabContents.forEach(c => c.classList.remove("active"));

        btn.classList.add("active");
        const tabId = btn.getAttribute("data-tab");
        document.getElementById(tabId).classList.add("active");
    });
});

// Theme Switcher
themeSelect.addEventListener("change", (e) => {
    const theme = e.target.value;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("aura_theme", theme);
});

// Load saved theme
const savedTheme = localStorage.getItem("aura_theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
themeSelect.value = savedTheme;

// Modal Controls
shortcutsBtn.addEventListener("click", () => shortcutsModal.classList.add("active"));
closeModalBtn.addEventListener("click", () => shortcutsModal.classList.remove("active"));
shortcutsModal.addEventListener("click", (e) => {
    if (e.target === shortcutsModal) shortcutsModal.classList.remove("active");
});

// Keyboard Shortcuts
document.addEventListener("keydown", (e) => {
    if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

    switch (e.code) {
        case "Space":
            e.preventDefault();
            togglePlay();
            break;
        case "ArrowLeft":
            e.preventDefault();
            audio.currentTime = Math.max(0, audio.currentTime - 5);
            break;
        case "ArrowRight":
            e.preventDefault();
            audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
            break;
        case "ArrowUp":
            e.preventDefault();
            setVolume(Math.min(1, audio.volume + 0.1));
            break;
        case "ArrowDown":
            e.preventDefault();
            setVolume(Math.max(0, audio.volume - 0.1));
            break;
        case "KeyM":
            toggleMute();
            break;
        case "KeyS":
            toggleShuffle();
            break;
        case "KeyR":
            toggleRepeat();
            break;
        case "KeyL":
            toggleFavorite(currentSongIndex);
            break;
        case "KeyN":
            nextSong();
            break;
        case "KeyP":
            prevSong();
            break;
        case "Slash":
            if (e.shiftKey) {
                e.preventDefault();
                shortcutsModal.classList.toggle("active");
            }
            break;
    }
});

// Time Helper Function
function formatTime(time) {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    let seconds = Math.floor(time % 60);
    if (seconds < 10) seconds = `0${seconds}`;
    return `${minutes}:${seconds}`;
}

// Initial Load
setVolume(0.8);
loadSong(currentSongIndex, false);