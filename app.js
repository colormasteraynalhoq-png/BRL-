document.addEventListener('DOMContentLoaded', () => {
  const adminModal = document.getElementById('adminModal');
  const openAdminBtn = document.getElementById('openAdminBtn');
  const closeAdminBtn = document.getElementById('closeAdminBtn');
  const adminLoginSubmit = document.getElementById('adminLoginSubmit');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const adminLoginBox = document.getElementById('adminLoginBox');
  const adminDashboardBox = document.getElementById('adminDashboardBox');
  const trainSelect = document.getElementById('trainSelect');
  const upBtn = document.getElementById('upBtn');
  const downBtn = document.getElementById('downBtn');
  const navBtns = document.querySelectorAll('.nav-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const shareLocationBtn = document.getElementById('shareLocationBtn');
  const sendChatBtn = document.getElementById('sendChatBtn');
  const addStopBtn = document.getElementById('addStopBtn');
  const saveTrainInfoBtn = document.getElementById('saveTrainInfoBtn');

  let map = null;
  let trainMarker = null;
  let watchId = null;
  let currentDirection = 'UP';
  let currentUserRole = 'USER'; // 'ADMIN' or 'USER'

  const sampleTrains = [
    { name: 'কুরিগ্রাম এক্সপ্রেস', upNum: '797', downNum: '798', offDay: 'বুধবার', route: 'ঢাকা - কুড়িগ্রাম', locoCoach: 'Class 3200 + LHB Rake' },
    { name: 'সুন্দরবন এক্সপ্রেস', upNum: '725', downNum: '726', offDay: 'মঙ্গলবার', route: 'ঢাকা - খুলনা', locoCoach: 'Class 3000 + PT INKA' },
    { name: 'চিত্রা এক্সপ্রেস', upNum: '763', downNum: '764', offDay: 'সোমবার', route: 'ঢাকা - বেনাপোল', locoCoach: 'Class 2900 + LHB Rake' }
  ];

  const sampleSchedules = {
    '797_UP': [
      { station: 'ঢাকা', arr: '--:--', dep: '06:20 AM', halt: '0', dist: '0' },
      { station: 'জয়দেবপুর', arr: '07:05 AM', dep: '07:10 AM', halt: '5', dist: '40' },
      { station: 'রংপুর', arr: '01:30 PM', dep: '01:35 PM', halt: '5', dist: '350' },
      { station: 'কুড়িগ্রাম', arr: '02:45 PM', dep: '--:--', halt: '0', dist: '410' }
    ],
    '798_DOWN': [
      { station: 'কুড়িগ্রাম', arr: '--:--', dep: '06:40 AM', halt: '0', dist: '0' },
      { station: 'রংপুর', arr: '07:50 AM', dep: '07:55 AM', halt: '5', dist: '60' },
      { station: 'জয়দেবপুর', arr: '02:10 PM', dep: '02:15 PM', halt: '5', dist: '370' },
      { station: 'ঢাকা', arr: '03:10 PM', dep: '--:--', halt: '0', dist: '410' }
    ]
  };

  const sampleChats = {
    '797_UP': [
      { user: 'Rahim', text: 'ট্রেন এখন টাঙ্গাইল পার হচ্ছে, অন টাইম আছে।', time: '09:15 AM' },
      { user: 'Karim', text: 'আজকে বগিগুলো বেশ পরিষ্কার।', time: '08:30 AM' }
    ],
    '798_DOWN': [
      { user: 'Sabbir', text: 'যমুনার সেতু এলাকায় সিগনালে দাঁড়িয়ে আছে।', time: '11:00 AM' }
    ]
  };

  function initApp() {
    initMap();
    populateTrainSelector();
    setupEventListeners();
    renderSchedule();
    renderTrainInfo();
    renderChat();
  }

  function initMap() {
    map = L.map('map').setView([24.3636, 88.6241], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    trainMarker = L.marker([24.3636, 88.6241]).addTo(map)
      .bindPopup('ট্রেনের আনুমানিক অবস্থান')
      .openPopup();
  }

  function populateTrainSelector() {
    trainSelect.innerHTML = '';
    sampleTrains.forEach(train => {
      const option = document.createElement('option');
      option.value = train.upNum;
      option.textContent = `${train.name} (${train.upNum}/${train.downNum})`;
      trainSelect.appendChild(option);
    });
  }

  function setupEventListeners() {
    openAdminBtn.addEventListener('click', () => adminModal.classList.remove('hidden'));
    closeAdminBtn.addEventListener('click', () => adminModal.classList.add('hidden'));

    adminLoginSubmit.addEventListener('click', (e) => {
      e.preventDefault();
      const email = document.getElementById('adminEmail').value;
      const pass = document.getElementById('adminPass').value;
      if (email && pass) {
        currentUserRole = 'ADMIN';
        adminLoginBox.classList.add('hidden');
        adminDashboardBox.classList.remove('hidden');
        openAdminBtn.textContent = 'Admin (Active)';
        openAdminBtn.style.background = '#e74c3c';
        alert('অ্যাডমিন প্যানেলে সফলভাবে প্রবেশ করেছেন!');
      } else {
        alert('অনুগ্রহ করে সঠিক ইমেইল ও পাসওয়ার্ড দিন।');
      }
    });

    adminLogoutBtn.addEventListener('click', () => {
      currentUserRole = 'USER';
      adminLoginBox.classList.remove('hidden');
      adminDashboardBox.classList.add('hidden');
      openAdminBtn.textContent = 'Admin';
      openAdminBtn.style.background = '#27ae60';
      adminModal.classList.add('hidden');
    });

    upBtn.addEventListener('click', () => switchDirection('UP'));
    downBtn.addEventListener('click', () => switchDirection('DOWN'));

    trainSelect.addEventListener('change', () => {
      renderSchedule();
      renderTrainInfo();
      renderChat();
    });

    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        navBtns.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const targetTab = btn.getAttribute('data-tab');
        document.getElementById(targetTab).classList.add('active');
        if (targetTab === 'tab-map') {
          map.invalidateSize();
        }
      });
    });

    shareLocationBtn.addEventListener('click', toggleLocationSharing);

    sendChatBtn.addEventListener('click', sendChatMessage);

    saveTrainInfoBtn.addEventListener('click', saveTrainInfo);
    addStopBtn.addEventListener('click', addStationSchedule);

    document.getElementById('stationSearchInput').addEventListener('input', searchStations);
  }

  function switchDirection(dir) {
    currentDirection = dir;
    upBtn.classList.toggle('active', dir === 'UP');
    downBtn.classList.toggle('active', dir === 'DOWN');
    renderSchedule();
    renderChat();
  }

  function renderSchedule() {
    const list = document.getElementById('scheduleList');
    list.innerHTML = '';
    const trainId = `${trainSelect.value}_${currentDirection}`;
    const stops = sampleSchedules[trainId] || [];

    if (stops.length === 0) {
      list.innerHTML = '<div class="schedule-item">কোনো স্টেশনের সময়সূচী পাওয়া যায়নি।</div>';
      return;
    }

    stops.forEach(stop => {
      const item = document.createElement('div');
      item.className = 'schedule-item';
      item.innerHTML = `
        <div style="font-weight:bold; font-size:1.1rem;">${stop.station}</div>
        <div style="font-size:0.9rem; color:#555; margin-top:5px;">
          পৌঁছাবে: <span style="color:var(--primary-color);">${stop.arr}</span> | 
          ছাড়বে: <span style="color:var(--primary-color);">${stop.dep}</span>
        </div>
        <div style="font-size:0.8rem; color:#888; margin-top:3px;">হাল্ট: ${stop.halt} মিনিট | শুরুর স্টেশন থেকে দূরত্ব: ${stop.dist} কিমি</div>
      `;
      list.appendChild(item);
    });
  }

  function renderTrainInfo() {
    const box = document.getElementById('trainInfoBox');
    const selectedTrainObj = sampleTrains.find(t => t.upNum === trainSelect.value);
    if (!selectedTrainObj) return;

    box.innerHTML = `
      <div style="font-size:1.2rem; font-weight:bold; margin-bottom:10px;">${selectedTrainObj.name}</div>
      <p><strong>UP নম্বর:</strong> ${selectedTrainObj.upNum} | <strong>DOWN নম্বর:</strong> ${selectedTrainObj.downNum}</p>
      <p style="margin-top:8px;"><strong>সাপ্তাহিক বন্ধ:</strong> ${selectedTrainObj.offDay}</p>
      <p style="margin-top:8px;"><strong>রুট:</strong> ${selectedTrainObj.route}</p>
      <p style="margin-top:8px;"><strong>ইঞ্জিন ও কোচ:</strong> ${selectedTrainObj.locoCoach}</p>
    `;
  }

  function renderChat() {
    const chatBox = document.getElementById('chatMessages');
    const chatTitle = document.getElementById('chatRoomTitle');
    chatBox.innerHTML = '';
    const trainId = `${trainSelect.value}_${currentDirection}`;
    chatTitle.textContent = `লাইভ চ্যাট রুম (${trainSelect.value} ${currentDirection})`;

    const messages = sampleChats[trainId] || [];

    messages.forEach(msg => {
      const msgDiv = document.createElement('div');
      msgDiv.className = 'chat-msg';
      msgDiv.innerHTML = `
        <div style="font-size:0.8rem; color:var(--primary-color); font-weight:bold;">${msg.user} <span style="color:#777; font-weight:normal;">(${msg.time})</span></div>
        <div style="margin-top:3px;">${msg.text}</div>
      `;
      chatBox.appendChild(msgDiv);
    });
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function sendChatMessage() {
    const userInput = document.getElementById('chatUserInput');
    const msgInput = document.getElementById('chatMsgInput');
    const chatBox = document.getElementById('chatMessages');

    if (!userInput.value.trim() || !msgInput.value.trim()) {
      alert('অনুগ্রহ করে আপনার নাম এবং মেসেজ লিখুন।');
      return;
    }

    const trainId = `${trainSelect.value}_${currentDirection}`;
    if (!sampleChats[trainId]) sampleChats[trainId] = [];

    const newMsg = {
      user: userInput.value.trim(),
      text: msgInput.value.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    sampleChats[trainId].push(newMsg);
    renderChat();
    msgInput.value = '';
  }

  function toggleLocationSharing() {
    const statusText = document.getElementById('liveStatusText');
    const speedText = document.getElementById('liveSpeedText');

    if (navigator.geolocation) {
      if (watchId === null) {
        shareLocationBtn.textContent = 'লোকেশন শেয়ারিং বন্ধ করুন';
        shareLocationBtn.style.background = '#e74c3c';
        statusText.textContent = 'লাইভ লোকেশন সম্প্রচার হচ্ছে...';

        watchId = navigator.geolocation.watchPosition((position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const speed = (position.coords.speed * 3.6).toFixed(1) || 0;

          trainMarker.setLatLng([lat, lng]);
          map.setView([lat, lng], 14);
          speedText.textContent = `${speed} km/h`;

          console.log(`Broadcasting GPS: Lat ${lat}, Lng ${lng}, Speed ${speed} km/h`);
        }, (error) => {
          console.error("Geolocation error:", error);
          statusText.textContent = 'জিপিএস সংযোগ ত্রুটি!';
        }, { enableHighAccuracy: true });

      } else {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
        shareLocationBtn.textContent = 'আমার লাইভ লোকেশন শেয়ার করুন';
        shareLocationBtn.style.background = 'var(--primary-color)';
        statusText.textContent = 'লোকেশন শেয়ারিং বন্ধ আছে';
        speedText.textContent = '0 km/h';
      }
    } else {
      alert('আপনার ব্রাউজার বা ডিভাইসে জিপিএস সমর্থন করে না।');
    }
  }

  function searchStations() {
    const query = document.getElementById('stationSearchInput').value.toLowerCase();
    const resultsBox = document.getElementById('stationResults');
    resultsBox.innerHTML = '';

    if (!query) return;

    let foundAny = false;
    Object.keys(sampleSchedules).forEach(key => {
      sampleSchedules[key].forEach(stop => {
        if (stop.station.toLowerCase().includes(query)) {
          foundAny = true;
          const item = document.createElement('div');
          item.className = 'schedule-item';
          item.innerHTML = `
            <div style="font-weight:bold; color:var(--primary-color);">${stop.station}</div>
            <div style="font-size:0.9rem; margin-top:5px;">ট্রেন আইডি: ${key} | পৌঁছাবে: ${stop.arr} | ছাড়বে: ${stop.dep}</div>
          `;
          resultsBox.appendChild(item);
        }
      });
    });

    if (!foundAny) {
      resultsBox.innerHTML = '<div class="schedule-item">কোনো ট্রেন পাওয়া যায়নি।</div>';
    }
  }

  function saveTrainInfo() {
    if (currentUserRole !== 'ADMIN') {
      alert('অননুমোদিত অ্যাক্সেস! শুধুমাত্র অ্যাডমিন এটি করতে পারবেন।');
      return;
    }
    alert('নতুন ট্রেনের তথ্য সফলভাবে সেভ হয়েছে!');
  }

  function addStationSchedule() {
    if (currentUserRole !== 'ADMIN') {
      alert('অননুমোদিত অ্যাক্সেস! শুধুমাত্র অ্যাডমিন এটি করতে পারবেন।');
      return;
    }
    alert('স্টেশনের সময়সূচী সফলভাবে যুক্ত হয়েছে!');
  }

  initApp();
});
