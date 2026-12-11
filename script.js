const defaultProfiles = [
  {
    id: 1,
    name: "Aarav Sharma",
    age: 23,
    occupation: "Software Developer",
    city: "Lucknow",
    area: "Gomti Nagar",
    rent: 9000,
    budget: 12000,
    room: "Private",
    cleanliness: "Very clean",
    sleep: "Night owl",
    food: "Vegetarian",
    smoking: "No",
    pets: "No pets",
    social: "Balanced",
    bio: "A working professional who enjoys a clean and peaceful home.",
    lat: 26.8500,
    lng: 81.0000,
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600",
    photos: []
  },
  {
    id: 2,
    name: "Riya Verma",
    age: 22,
    occupation: "Student",
    city: "Lucknow",
    area: "Hazratganj",
    rent: 7500,
    budget: 10000,
    room: "Shared",
    cleanliness: "Very clean",
    sleep: "Early bird",
    food: "Vegetarian",
    smoking: "No",
    pets: "Pet friendly",
    social: "Quiet",
    bio: "Student looking for a friendly and comfortable shared living space.",
    lat: 26.8505,
    lng: 80.9460,
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600",
    photos: []
  },
  {
    id: 3,
    name: "Kabir Singh",
    age: 24,
    occupation: "Freelancer",
    city: "Lucknow",
    area: "Indira Nagar",
    rent: 11000,
    budget: 15000,
    room: "Private",
    cleanliness: "Moderate",
    sleep: "Flexible",
    food: "Flexible",
    smoking: "Occasionally",
    pets: "No pets",
    social: "Social",
    bio: "Creative freelancer who likes music, movies and meeting new people.",
    lat: 26.8900,
    lng: 80.9900,
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600",
    photos: []
  }
];

let profiles = JSON.parse(localStorage.getItem("roomieProfiles")) || defaultProfiles;
let savedLikes = JSON.parse(localStorage.getItem("roomieLikes")) || [];
let conversations = JSON.parse(localStorage.getItem("roomieChats")) || {};
let activeChat = null;
let cardIndex = 0;
const demoLikesYou = [1, 2]; // demo: these profiles have liked you
const fallbackImage = "https://placehold.co/600x750/0A0A0A/D6D6D8?text=ROOMIE";
let map = null;
let markers = [];
let userLocation = [26.8467, 80.9462];

const weights = {
  budget: 25,
  location: 20,
  cleanliness: 15,
  sleep: 10,
  food: 10,
  smoking: 10,
  social: 10
};

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  document.getElementById(pageId).classList.add("active");

  document.querySelectorAll("nav button").forEach(button => {
    button.classList.toggle("current",
      button.getAttribute("onclick").includes(pageId));
  });

  renderExtras();
  if (pageId === "discover") renderProfiles();
  if (pageId === "nearby") {
    setTimeout(initMap, 100);
  }
  if (pageId === "messages") renderConversations();
  window.scrollTo(0, 0);
}

// COMPATIBILITY

function getMyProfile() {
  return JSON.parse(localStorage.getItem("myRoomieProfile")) || {
    budget: 12000,
    desiredLocation: "Lucknow",
    cleanliness: "Very clean",
    sleep: "Flexible",
    food: "Vegetarian",
    smoking: "No",
    social: "Balanced"
  };
}

function compatibility(profile) {
  const me = getMyProfile();
  const results = {};

  const budget = Number(me.budget) || 12000;
  const rent = Number(profile.rent) || 0;

  results.budget = rent <= budget
    ? 100
    : Math.max(0, Math.round((budget / rent) * 100));

  results.location = !me.desiredLocation ||
    profile.city.toLowerCase().includes(me.desiredLocation.toLowerCase()) ||
    profile.area.toLowerCase().includes(me.desiredLocation.toLowerCase())
    ? 100 : 40;

  results.cleanliness = me.cleanliness === profile.cleanliness ? 100 : 55;
  results.sleep = me.sleep === profile.sleep || me.sleep === "Flexible" || profile.sleep === "Flexible" ? 100 : 50;
  results.food = me.food === profile.food || me.food === "Flexible" || profile.food === "Flexible" ? 100 : 50;
  results.smoking = me.smoking === profile.smoking ? 100 : 40;
  results.social = me.social === profile.social || me.social === "Balanced" || profile.social === "Balanced" ? 100 : 60;

  let score = 0;

  Object.keys(weights).forEach(key => {
    score += results[key] * weights[key] / 100;
  });

  return {
    score: Math.round(score),
    results
  };
}

// DISCOVER PROFILES

function renderProfiles() {
  const grid = document.getElementById("profileGrid");
  if (!grid) return;

  const search = document.getElementById("searchInput").value.toLowerCase();
  const budget = Number(document.getElementById("budgetFilter").value);
  const room = document.getElementById("roomFilter").value;

  const filtered = profiles.filter(profile => {
    const matchesSearch =
      profile.name.toLowerCase().includes(search) ||
      profile.city.toLowerCase().includes(search) ||
      profile.area.toLowerCase().includes(search);

    return matchesSearch &&
      (!budget || Number(profile.rent) <= budget) &&
      (!room || profile.room === room);
  });

  document.getElementById("resultCount").textContent =
    `${filtered.length} profiles`;

  if (!filtered.length) {
    grid.innerHTML = '<p class="muted">No matches. Try a different search or filter.</p>';
    return;
  }

  // Hinge style: one profile at a time
  const profile = filtered[cardIndex % filtered.length];
  const liked = savedLikes.includes(profile.id);
  const name = escapeHTML(profile.name);

  grid.innerHTML = `
    <article class="profile-card">
      <div class="card-name">
        <h2>${name}, ${escapeHTML(profile.age)}</h2>
        <span class="match-tag">${compatibility(profile).score}% match</span>
      </div>
      <div class="card-image">
        <img src="${safeURL(profile.image)}" alt="${name}"
          onerror="this.onerror=null;this.src='${fallbackImage}'">
        <button class="like-btn ${liked ? "liked" : ""}" aria-label="Save profile"
          aria-pressed="${liked}" onclick="toggleLike(${profile.id})">♥</button>
      </div>
      <div class="prompt"><small>About me</small>
        <p>${escapeHTML(profile.bio || "Ask me anything.")}</p></div>
      <div class="vitals">
        <span>📍 ${escapeHTML(profile.area)}, ${escapeHTML(profile.city)}</span>
        <span>₹${Number(profile.rent).toLocaleString("en-IN")}/month</span>
        <span>${escapeHTML(profile.room)} room</span>
        <span>${escapeHTML(profile.sleep)}</span>
        <span>${escapeHTML(profile.food)}</span>
        <span>${escapeHTML(profile.cleanliness)}</span>
      </div>
      <div class="card-actions">
        <button class="round-btn" aria-label="Next profile" onclick="nextProfile()">✕</button>
        <button class="primary-btn" onclick="openProfile(${profile.id})">View full profile</button>
      </div>
    </article>`;
}

function nextProfile() {
  cardIndex++;
  renderProfiles();
  document.querySelector(".section-heading").scrollIntoView({ behavior: "smooth" });
}

function toggleLike(id) {
  if (savedLikes.includes(id)) {
    savedLikes = savedLikes.filter(item => item !== id);
  } else {
    savedLikes.push(id);
    if (demoLikesYou.includes(id)) showMatch(id);
  }

  localStorage.setItem("roomieLikes", JSON.stringify(savedLikes));
  renderProfiles();
  renderExtras();
}

// PERFECT MATCHES, LIKES AND MATCHES

function profileTile(profile, isMatch) {
  const liked = savedLikes.includes(profile.id);
  const action = isMatch
    ? `<button class="primary-btn" onclick="startChat(${profile.id})">Message</button>`
    : `<button class="primary-btn" onclick="toggleLike(${profile.id})">${liked ? "♥ Liked" : "♡ Like"}</button>`;

  return `
    <article class="tile">
      <img src="${safeURL(profile.image)}" alt="${escapeHTML(profile.name)}"
        onerror="this.onerror=null;this.src='${fallbackImage}'">
      <h3>${escapeHTML(profile.name)}, ${escapeHTML(profile.age)}</h3>
      <p>${compatibility(profile).score}% match · ${escapeHTML(profile.area)}</p>
      <div class="tile-actions">
        <button class="secondary-btn" onclick="openProfile(${profile.id})">View</button>
        ${action}
      </div>
    </article>`;
}

function fillList(elementId, list, emptyText, isMatch) {
  document.getElementById(elementId).innerHTML = list.length
    ? list.map(profile => profileTile(profile, isMatch)).join("")
    : `<p class="muted">${emptyText}</p>`;
}

function renderExtras() {
  const myId = getMyProfile().id;
  const others = profiles.filter(p => p.id !== myId);

  const perfect = [...others]
    .sort((a, b) => compatibility(b).score - compatibility(a).score)
    .slice(0, 3);

  fillList("perfectList", perfect, "No profiles yet.");
  fillList("likedYouList", others.filter(p => demoLikesYou.includes(p.id)), "No likes yet.");
  fillList("youLikedList", others.filter(p => savedLikes.includes(p.id)), "Tap the heart on a profile to like it.");
  fillList("matchList",
    others.filter(p => savedLikes.includes(p.id) && demoLikesYou.includes(p.id)),
    "No matches yet. Like someone to get started.", true);
}

function showMatch(id) {
  const profile = profiles.find(item => item.id === id);
  if (!profile) return;

  document.getElementById("modalContent").innerHTML = `
    <h2>It’s a match! ♥</h2>
    <p>You and ${escapeHTML(profile.name)} liked each other.</p>
    <br>
    <button class="primary-btn" onclick="startChat(${profile.id})">Send a message</button>
  `;
  document.getElementById("profileModal").classList.add("open");
}

function openProfile(id) {
  const profile = profiles.find(item => item.id === id);
  if (!profile) return;

  const result = compatibility(profile);

  const labels = {
    budget: "Budget",
    location: "Location",
    cleanliness: "Cleanliness",
    sleep: "Sleeping schedule",
    food: "Food habits",
    smoking: "Smoking preference",
    social: "Social lifestyle"
  };

  const bars = Object.entries(result.results).map(([key, value]) => `
    <div class="compat-row">
      <div class="compat-info">
        <span>${labels[key]}</span>
        <strong>${value}%</strong>
      </div>
      <div class="progress">
        <span style="width:${value}%"></span>
      </div>
    </div>
  `).join("");

  const media = (profile.photos || []).map(url =>
    `<img src="${safeURL(url)}" alt="Room tour photo">`
  ).join("");

  document.getElementById("modalContent").innerHTML = `
    <p class="eyebrow">ROOMIE PROFILE</p>
    <h2>${escapeHTML(profile.name)}, ${escapeHTML(profile.age)}</h2>
    <p class="muted">${escapeHTML(profile.occupation || "")} · ${escapeHTML(profile.area)}, ${escapeHTML(profile.city)}</p>

    <h3 style="margin-top:20px">About</h3>
    <p>${escapeHTML(profile.bio || "No bio added yet.")}</p>

    <h3 style="margin-top:20px">Room details</h3>
    <p>Rent: ₹${Number(profile.rent).toLocaleString("en-IN")} / month</p>
    <p>Room type: ${escapeHTML(profile.room)}</p>
    <p>Food: ${escapeHTML(profile.food)}</p>
    <p>Cleanliness: ${escapeHTML(profile.cleanliness)}</p>
    <p>Sleep: ${escapeHTML(profile.sleep)}</p>
    <p>Smoking: ${escapeHTML(profile.smoking)}</p>
    <p>Pets: ${escapeHTML(profile.pets || "Not specified")}</p>

    <div class="compatibility">
      <h3>${result.score}% Compatibility</h3>
      <p class="muted small">Based on your saved preferences and this profile.</p>
      ${bars}
    </div>

    <div class="modal-media">${(profile.gallery || []).map(u => `<img src="${safeURL(u)}" alt="Profile photo">`).join("")}</div>

    <h3>Room tour</h3>
    <div class="modal-media">${media || '<p class="muted">No room photos uploaded.</p>'}</div>

    <button class="primary-btn" onclick="startChat(${profile.id})">Message ${escapeHTML(profile.name)} →</button>
  `;

  document.getElementById("profileModal").classList.add("open");
}

function closeModal() {
  document.getElementById("profileModal").classList.remove("open");
}

// PROFILE CREATION AND MEDIA PREVIEWS

let selectedPhotos = [];
let myPhotos = Array(6).fill(null); // { url, hasFace }
let selectedVideo = "";

function previewFiles(input, target, type) {
  const files = [...input.files];
  const maxSize = type === "video" ? 50 : 8;

  if (type === "photo") selectedPhotos = [];
  if (type === "video") selectedVideo = "";

  const preview = document.getElementById(target);
  preview.innerHTML = "";

  files.forEach(file => {
    if (file.size > maxSize * 1024 * 1024) {
      alert(`${file.name} is too large. Maximum size: ${maxSize} MB.`);
      return;
    }

    if (type === "photo" && !file.type.startsWith("image/")) return;
    if (type === "video" && !file.type.startsWith("video/")) return;

    const url = URL.createObjectURL(file);

    if (type === "photo") selectedPhotos.push(url);
    if (type === "video") selectedVideo = url;

    const media = document.createElement(type === "video" ? "video" : "img");
    media.src = url;
    media.controls = type === "video";
    preview.appendChild(media);
  });
}

document.getElementById("roomPhotos").addEventListener("change", e => {
  previewFiles(e.target, "photoPreview", "photo");
});

document.getElementById("roomVideo").addEventListener("change", e => {
  previewFiles(e.target, "videoPreview", "video");
});

const photoSlots = document.getElementById("photoSlots");
const photoMessage = document.getElementById("photoMessage");
let modelReady;

for (let i = 0; i < 6; i++) {
  photoSlots.insertAdjacentHTML("beforeend", `
    <label>Photo ${i + 1} ${i < 4 ? "*" : "(optional)"}
      <input type="file" accept="image/*" data-slot="${i}" ${i < 4 ? "required" : ""}>
      <img alt="" hidden>
    </label>`);
}

async function hasClearFace(url) {
  modelReady ||= faceapi.nets.tinyFaceDetector.loadFromUri(
    "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/");
  await modelReady;

  const img = new Image();
  img.src = url;
  await img.decode();

  const faces = await faceapi.detectAllFaces(
    img, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.6 }));

  // exactly one face, and not tiny
  return faces.length === 1 && faces[0].box.width >= img.width * 0.15;
}

photoSlots.addEventListener("change", async e => {
  const input = e.target;
  const i = Number(input.dataset.slot);
  const preview = input.nextElementSibling;
  const file = input.files[0];

  myPhotos[i] = null;
  preview.hidden = true;
  if (!file) return;

  if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
    input.value = "";
    photoMessage.textContent = "Choose an image smaller than 8 MB.";
    return;
  }

  const url = URL.createObjectURL(file);
  preview.src = url;
  preview.hidden = false;
  photoMessage.textContent = "Checking photo...";

  try {
    const hasFace = await hasClearFace(url);
    if (input.files[0] !== file) return; // photo was changed meanwhile
    myPhotos[i] = { url, hasFace };
    photoMessage.textContent = hasFace
      ? `Photo ${i + 1}: face detected ✓`
      : `Photo ${i + 1}: added, but no clear single face found.`;
  } catch {
    modelReady = null;
    input.value = "";
    preview.hidden = true;
    photoMessage.textContent = "Couldn't check the photo. Check your internet and try again.";
  }
});

document.getElementById("profileForm").addEventListener("submit", e => {
  e.preventDefault();

  const uploaded = myPhotos.filter(Boolean);
  if (myPhotos.slice(0, 4).some(p => !p) ||
      uploaded.filter(p => p.hasFace).length < 2) {
    photoMessage.textContent = "Add photos 1–4, with your face clear in at least 2.";
    photoMessage.scrollIntoView({ block: "center" });
    return;
  }

  const form = new FormData(e.target);
  const data = Object.fromEntries(form.entries());

  data.id = Date.now();
  data.age = Number(data.age);
  data.rent = Number(data.rent) || 0;
  data.budget = Number(data.budget) || 0;
  data.lat = userLocation[0];
  data.lng = userLocation[1];
  data.image = uploaded.find(p => p.hasFace).url;
  data.gallery = uploaded.map(p => p.url);
  data.photos = [...selectedPhotos];
  data.video = selectedVideo;

  profiles.unshift(data);

  localStorage.setItem("roomieProfiles", JSON.stringify(profiles));
  localStorage.setItem("myRoomieProfile", JSON.stringify(data));

  document.getElementById("profileStatus").textContent =
    "Your profile has been saved in this browser!";

  e.target.reset();
  document.getElementById("photoPreview").innerHTML = "";
  document.getElementById("videoPreview").innerHTML = "";

  selectedPhotos = [];
  myPhotos = Array(6).fill(null);
  photoSlots.querySelectorAll("img").forEach(img => img.hidden = true);
  photoMessage.textContent = "";
  selectedVideo = "";

  renderProfiles();
});

// NEARBY MAP

function initMap() {
  if (typeof L === "undefined") {
    document.getElementById("map").innerHTML =
      "Map library unavailable. Please check your internet connection.";
    return;
  }

  if (!map) {
    map = L.map("map").setView(userLocation, 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);
  }

  updateMapRadius();
}

function distanceKm(a, b) {
  const rad = x => x * Math.PI / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);

  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) *
    Math.sin(dLng / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function updateMapRadius() {
  if (!map) return;

  markers.forEach(marker => map.removeLayer(marker));
  markers = [];

  const radius = Number(document.getElementById("radiusFilter").value);
  const nearby = profiles.filter(profile =>
    distanceKm(userLocation, [profile.lat, profile.lng]) <= radius
  );

  nearby.forEach(profile => {
    const marker = L.circleMarker([profile.lat, profile.lng], {
      radius: 11, color: "#0A0A0A", fillColor: "#B80F2E", fillOpacity: 1
    }).addTo(map);

    marker.bindPopup(`
      <strong>${escapeHTML(profile.name)}</strong><br>
      ${escapeHTML(profile.area)}<br>
      ₹${Number(profile.rent).toLocaleString("en-IN")} / month
    `);

    markers.push(marker);
  });

  document.getElementById("nearbyList").innerHTML = nearby.length
    ? nearby.map(profile => `
      <div class="nearby-item">
        <h3>${escapeHTML(profile.name)}</h3>
        <p>${escapeHTML(profile.area)}</p>
        <p>₹${Number(profile.rent).toLocaleString("en-IN")} / month</p>
        <p class="muted">${distanceKm(userLocation, [profile.lat, profile.lng]).toFixed(1)} km away</p>
        <button class="secondary-btn" onclick="openProfile(${profile.id})">View profile</button>
      </div>
    `).join("")
    : '<p class="muted">No demo profiles found within this radius.</p>';
}

function useMyLocation() {
  if (!navigator.geolocation) {
    alert("Location is not supported by this browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(position => {
    userLocation = [
      position.coords.latitude,
      position.coords.longitude
    ];

    if (map) {
      map.setView(userLocation, 13);
      updateMapRadius();
    }
  }, () => {
    alert("Location permission was not granted. Showing the demo location.");
  });
}

// CHAT SYSTEM

function startChat(id) {
  const profile = profiles.find(item => item.id === id);
  if (!profile) return;

  activeChat = String(id);

  if (!conversations[activeChat]) {
    conversations[activeChat] = {
      name: profile.name,
      messages: [
        {
          text: `Hi! I'm interested in knowing more about your room.`,
          mine: true,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        }
      ]
    };
  }

  saveChats();
  closeModal();
  showPage("messages");
  openChat(activeChat);
}

function saveChats() {
  localStorage.setItem("roomieChats", JSON.stringify(conversations));
}

function renderConversations() {
  const list = document.getElementById("conversationList");

  const entries = Object.entries(conversations);

  list.innerHTML = entries.length
    ? entries.map(([id, chat]) => `
      <div class="conversation ${activeChat === id ? "selected" : ""}"
        onclick="openChat('${id}')">
        <strong>${escapeHTML(chat.name)}</strong>
        <small>${escapeHTML(chat.messages.at(-1)?.text || "Start chatting")}</small>
      </div>
    `).join("")
    : '<p class="muted">No conversations yet. Visit a profile to start chatting.</p>';
}

function openChat(id) {
  activeChat = id;
  const chat = conversations[id];
  if (!chat) return;

  document.getElementById("chatHeader").textContent = chat.name;

  document.getElementById("chatMessages").innerHTML =
    chat.messages.map(message => `
      <div class="message ${message.mine ? "mine" : ""}">
        ${escapeHTML(message.text)}
        <time>${escapeHTML(message.time)}</time>
      </div>
    `).join("");

  document.getElementById("chatMessages").scrollTop =
    document.getElementById("chatMessages").scrollHeight;

  renderConversations();
}

document.getElementById("chatForm").addEventListener("submit", e => {
  e.preventDefault();

  const input = document.getElementById("messageInput");
  const message = input.value.trim();

  if (!message || !activeChat || !conversations[activeChat]) return;

  conversations[activeChat].messages.push({
    text: message,
    mine: true,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })
  });

  input.value = "";
  saveChats();
  openChat(activeChat);
});

// BASIC SAFETY FOR USER-GENERATED TEXT

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeURL(value) {
  try {
    const url = new URL(value, location.href);
    return ["http:", "https:", "blob:"].includes(url.protocol)
      ? url.href : "";
  } catch {
    return "";
  }
}

// INITIALIZE

renderProfiles();
renderExtras();