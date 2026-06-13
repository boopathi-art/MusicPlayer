const songs = [
{
    title: "SoundHelix Song 1",
    artist: "Artist One",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/300?random=1"
},
{
    title: "SoundHelix Song 2",
    artist: "Artist Two",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/300?random=2"
},
{
    title: "SoundHelix Song 3",
    artist: "Artist Three",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/300?random=3"
}
];

const audio = document.getElementById("audio");
const playBtn = document.getElementById("play");
const nextBtn = document.getElementById("next");
const prevBtn = document.getElementById("prev");

const title = document.getElementById("title");
const artist = document.getElementById("artist");
const cover = document.getElementById("cover");

const progress = document.getElementById("progress");
const volume = document.getElementById("volume");

const currentTime = document.getElementById("current-time");
const duration = document.getElementById("duration");

const playlist = document.getElementById("playlist");

let songIndex = 0;

function loadSong(index){

    audio.src = songs[index].src;
    title.textContent = songs[index].title;
    artist.textContent = songs[index].artist;
    cover.src = songs[index].cover;

    document
    .querySelectorAll("#playlist li")
    .forEach(li => li.classList.remove("active-song"));

    if(document.querySelectorAll("#playlist li")[index]){
        document.querySelectorAll("#playlist li")[index]
        .classList.add("active-song");
    }
}

function playSong(){
    audio.play();
    playBtn.innerHTML =
    '<i class="fas fa-pause"></i>';
}

function pauseSong(){
    audio.pause();
    playBtn.innerHTML =
    '<i class="fas fa-play"></i>';
}

playBtn.addEventListener("click", () => {

    if(audio.paused){
        playSong();
    }
    else{
        pauseSong();
    }
});

nextBtn.addEventListener("click", () => {
    songIndex++;

    if(songIndex > songs.length - 1){
        songIndex = 0;
    }

    loadSong(songIndex);
    playSong();
});

prevBtn.addEventListener("click", () => {
    songIndex--;

    if(songIndex < 0){
        songIndex = songs.length - 1;
    }

    loadSong(songIndex);
    playSong();
});

audio.addEventListener("timeupdate", () => {

    progress.max = audio.duration;

    progress.value = audio.currentTime;

    currentTime.textContent =
    formatTime(audio.currentTime);

    duration.textContent =
    formatTime(audio.duration);
});

progress.addEventListener("input", () => {
    audio.currentTime = progress.value;
});

volume.addEventListener("input", () => {
    audio.volume = volume.value;
});

audio.addEventListener("ended", () => {

    songIndex++;

    if(songIndex >= songs.length){
        songIndex = 0;
    }

    loadSong(songIndex);
    playSong();
});

function formatTime(time){

    if(isNaN(time)) return "0:00";

    let minutes =
    Math.floor(time / 60);

    let seconds =
    Math.floor(time % 60);

    if(seconds < 10){
        seconds = "0" + seconds;
    }

    return `${minutes}:${seconds}`;
}

songs.forEach((song, index) => {

    const li = document.createElement("li");

    li.textContent =
    `${song.title} - ${song.artist}`;

    li.addEventListener("click", () => {

        songIndex = index;

        loadSong(songIndex);

        playSong();
    });

    playlist.appendChild(li);
});

loadSong(songIndex);