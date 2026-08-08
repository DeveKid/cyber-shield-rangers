/* ==========================================================================
   CYBER SHIELD RANGERS - GAME ENGINE
   ========================================================================== */

// --- Audio & Sound FX Synth ---
const SoundFX = {
    ctx: null,
    muted: false,

    init() {
        if (this.ctx) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn("Web Audio API not supported", e);
        }
    },

    toggleMute() {
        this.muted = !this.muted;
        const btn = document.getElementById('sound-toggle');
        if (this.muted) {
            btn.classList.add('muted');
        } else {
            btn.classList.remove('muted');
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }
    },

    playTone(frequency, type, duration, slideTo = 0) {
        if (this.muted || !this.ctx) return;
        
        // Resume context if suspended (browser security)
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        if (slideTo > 0) {
            osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
        }

        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    },

    playClick() {
        this.playTone(880, 'sine', 0.08);
    },

    playSuccess() {
        const now = this.ctx ? this.ctx.currentTime : 0;
        const playArpeggio = () => {
            this.playTone(523.25, 'sine', 0.1); // C5
            setTimeout(() => this.playTone(659.25, 'sine', 0.1), 80); // E5
            setTimeout(() => this.playTone(783.99, 'sine', 0.1), 160); // G5
            setTimeout(() => this.playTone(1046.50, 'sine', 0.25), 240); // C6
        };
        
        if (this.ctx) {
            playArpeggio();
        }
    },

    playWarning() {
        this.playTone(400, 'triangle', 0.25, 150);
    },

    playIncorrect() {
        this.playTone(180, 'sawtooth', 0.35, 100);
    },

    playComplete() {
        // Grand fanfare
        const tones = [523, 659, 783, 1046, 1318];
        tones.forEach((tone, i) => {
            setTimeout(() => {
                this.playTone(tone, 'sine', 0.4);
            }, i * 150);
        });
    }
};

// --- Background Interactive Grid Particles ---
const BgCanvas = {
    canvas: null,
    ctx: null,
    points: [],
    numPoints: 45,
    maxDist: 150,

    init() {
        this.canvas = document.getElementById('bg-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Generate points
        for (let i = 0; i < this.numPoints; i++) {
            this.points.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                radius: Math.random() * 2.5 + 1
            });
        }
        this.animate();
    },

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    },

    animate() {
        requestAnimationFrame(() => this.animate());
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Update & Draw points
        this.points.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;

            // Bounce bounds
            if (p.x < 0 || p.x > this.canvas.width) p.vx *= -1;
            if (p.y < 0 || p.y > this.canvas.height) p.vy *= -1;

            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(0, 242, 254, 0.2)';
            this.ctx.fill();
        });

        // Draw connections
        for (let i = 0; i < this.points.length; i++) {
            for (let j = i + 1; j < this.points.length; j++) {
                const p1 = this.points[i];
                const p2 = this.points[j];
                const dx = p1.x - p2.x;
                const dy = p1.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < this.maxDist) {
                    const alpha = (1 - dist / this.maxDist) * 0.15;
                    this.ctx.beginPath();
                    this.ctx.moveTo(p1.x, p1.y);
                    this.ctx.lineTo(p2.x, p2.y);
                    this.ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
                    this.ctx.lineWidth = 1;
                    this.ctx.stroke();
                }
            }
        }
    }
};

// --- Victory Confetti Particles ---
const Confetti = {
    canvas: null,
    ctx: null,
    particles: [],
    active: false,

    init() {
        this.canvas = document.getElementById('confetti-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
    },

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    },

    start() {
        this.particles = [];
        this.active = true;
        const colors = ['#00f2fe', '#4facfe', '#a855f7', '#00ffcc', '#ffd700', '#ff007f'];
        
        for (let i = 0; i < 150; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * -this.canvas.height, // start above screen
                r: Math.random() * 6 + 4,
                d: Math.random() * this.canvas.height,
                color: colors[Math.floor(Math.random() * colors.length)],
                tilt: Math.random() * 10 - 5,
                tiltAngleIncremental: Math.random() * 0.07 + 0.02,
                tiltAngle: 0,
                speed: Math.random() * 3 + 2
            });
        }
        this.draw();
    },

    draw() {
        if (!this.active) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        let remaining = false;

        this.particles.forEach(p => {
            p.tiltAngle += p.tiltAngleIncremental;
            p.y += p.speed;
            p.x += Math.sin(p.tiltAngle) * 0.5;
            p.tilt = Math.sin(p.tiltAngle - p.r/2) * 5;

            if (p.y < this.canvas.height) {
                remaining = true;
            }

            this.ctx.beginPath();
            this.ctx.lineWidth = p.r;
            this.ctx.strokeStyle = p.color;
            this.ctx.moveTo(p.x + p.tilt + p.r/2, p.y);
            this.ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r/2);
            this.ctx.stroke();
        });

        if (remaining) {
            requestAnimationFrame(() => this.draw());
        } else {
            this.active = false;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
};

// --- CORE GAME DATA & STATE ---
const GameState = {
    cadetName: 'Cadet Sparky',
    avatar: 'robo',
    score: 0,
    missions: {
        1: { status: 'available', score: 0 }, // Social Media
        2: { status: 'locked', score: 0 },    // Lost Device
        3: { status: 'locked', score: 0 },    // Scam Call
        4: { status: 'locked', score: 0 }     // Fake Mall
    },
    
    // Check if cadet completed all training
    isAllComplete() {
        return Object.values(this.missions).every(m => m.status === 'completed');
    },

    getRank() {
        if (this.score >= 1500) return 'Cyber Legend';
        if (this.score >= 1200) return 'Master Shield';
        if (this.score >= 800) return 'Cyber Guardian';
        if (this.score >= 400) return 'Active Defender';
        return 'Apprentice';
    }
};

// --- MISSION 1 DATA (Social Media Jungle) ---
const Mission1 = {
    currentStep: 0,
    score: 0,
    attempts: 0,
    questions: [
        {
            sender: "Mia_Adventurer",
            avatarColor: "#ec4899",
            content: "Off to Hawaii for two whole weeks with the family! ✈️ Here is a photo of our boarding passes and hotel address. Can't wait for our house to sit empty while we swim! 🏖️",
            imageText: "🎫 BOARDING PASS & GPS LOCATION",
            correctAnswer: "overshare",
            explanation: "Oversharing! Posting boarding passes displays private booking codes/barcodes. Announcing that your home is empty is a burglary risk. Share vacation photos AFTER returning home instead."
        },
        {
            sender: "Unknown_Cadet_99",
            avatarColor: "#64748b",
            content: "Hey, saw you playing RetroQuest! You are super skilled. I can send you the secret Level 10 unlock code if you tell me your school name and home address. Dm me!",
            imageText: "💬 PRIVACY REQUEST ALERT",
            correctAnswer: "report",
            explanation: "Block & Report! This is a stranger safety hazard. Scammers try to build trust to find out where kids live or go to school. Never share coordinates or school details."
        },
        {
            sender: "Pixel_Artist",
            avatarColor: "#10b981",
            content: "Spent 4 hours drawing this cyber robotic dragon! 🐉 Check it out, I used metallic neon shaders! What do you guys think?",
            imageText: "🎨 DIGITAL ARTWORK SHOWCASE",
            correctAnswer: "safe",
            explanation: "Safe to Share! Sharing your art, hobbies, stories, or cute pets without sharing personal information is safe, creative, and exactly what social media should be used for."
        },
        {
            sender: "RoboxCoin_Giveaways",
            avatarColor: "#e11d48",
            content: "⚡ FREE ROBUX & FORTNITE COINS! ⚡ Limited holiday event. Clear 10,000 coins instantly. Click link: robux-claim-free.org and enter your account password.",
            imageText: "🎁 FREE COIN PORTAL LINK",
            correctAnswer: "report",
            explanation: "Block & Report! This is a Phishing Scam. Free virtual currencies do not exist. Scammers use fake claim links to steal your gaming login credentials and compromise accounts."
        }
    ],

    init() {
        this.currentStep = 0;
        this.score = 0;
        this.attempts = 0;
        document.getElementById('m1-score').textContent = this.score;
        this.renderQuestion();
    },

    renderQuestion() {
        const q = this.questions[this.currentStep];
        
        // Update Progress UI
        document.getElementById('m1-progress-text').textContent = `${this.currentStep + 1}/${this.questions.length}`;
        const pct = ((this.currentStep + 1) / this.questions.length) * 100;
        document.getElementById('m1-progress-fill').style.width = `${pct}%`;

        // Render feed post
        const feed = document.getElementById('m1-feed-container');
        feed.innerHTML = `
            <div class="mock-post">
                <div class="post-header">
                    <div class="poster-avatar" style="background-color: ${q.avatarColor};">${q.sender.substring(0,2).toUpperCase()}</div>
                    <div class="poster-info">
                        <span class="poster-name">@${q.sender}</span>
                        <span class="post-time">10 mins ago • Public 🌐</span>
                    </div>
                </div>
                <div class="post-content">${q.content}</div>
                <div class="post-image-placeholder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="placeholder-icon">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                        <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                    <span>${q.imageText}</span>
                </div>
                <div class="post-footer">
                    <span>❤️ 12 Likes</span>
                    <span>💬 4 Comments</span>
                </div>
            </div>
        `;
        this.attempts = 0;
    },

    handleAnswer(action) {
        SoundFX.playClick();
        const q = this.questions[this.currentStep];
        this.attempts++;

        const isCorrect = (action === q.correctAnswer);

        if (isCorrect) {
            // Calculate score
            const addedScore = this.attempts === 1 ? 100 : 50;
            this.score += addedScore;
            document.getElementById('m1-score').textContent = this.score;

            // Render success modal
            document.getElementById('m1-modal-icon').innerHTML = "🎉";
            document.getElementById('m1-modal-title').textContent = "Correct Decision!";
            document.getElementById('m1-modal-desc').textContent = q.explanation;
            
            // Success audio chime
            SoundFX.playSuccess();
        } else {
            // Shake phone
            const phone = document.querySelector('.phone-frame');
            phone.classList.add('shake-element');
            setTimeout(() => phone.classList.remove('shake-element'), 500);

            // Incorrect buzz
            SoundFX.playIncorrect();

            document.getElementById('m1-modal-icon').innerHTML = "⚠️";
            document.getElementById('m1-modal-title').textContent = "Unsafe Action Alert!";
            
            let tipText = "That's not the safest action. Let's look closer: ";
            if (q.correctAnswer === 'overshare') {
                tipText += "This post shares sensitive information that should remain private.";
            } else if (q.correctAnswer === 'report') {
                tipText += "This is a trap or malicious link targeting your security/safety.";
            } else {
                tipText += "This post is harmless and does not share any sensitive personal files.";
            }
            document.getElementById('m1-modal-desc').textContent = tipText;
        }

        // Show modal
        document.getElementById('m1-feedback-modal').classList.remove('hide');
    },

    next() {
        document.getElementById('m1-feedback-modal').classList.add('hide');
        
        // If last answer was correct, progress
        const q = this.questions[this.currentStep];
        const feed = document.getElementById('m1-feed-container').querySelector('.mock-post');
        
        // We only move forward if they got it right
        const modalTitle = document.getElementById('m1-modal-title').textContent;
        if (modalTitle === "Correct Decision!") {
            this.currentStep++;
            if (this.currentStep >= this.questions.length) {
                // Mission cleared!
                this.completeMission();
            } else {
                this.renderQuestion();
            }
        }
    },

    completeMission() {
        GameState.missions[1].status = 'completed';
        GameState.missions[1].score = this.score;
        GameState.score += this.score;
        
        // Unlock Mission 2
        GameState.missions[2].status = 'available';

        SoundFX.playComplete();
        
        // Show Headquarters lobby
        showScreen('screen-lobby');
        updateLobbyUI();
    }
};

// --- MISSION 2 DATA (Lost Device Locator) ---
const Mission2 = {
    shuffledCards: [],
    selectedTimelineSlot: null,
    score: 400, // Starts at 400, reduces on incorrect tries
    timelineCards: [
        {
            id: "tell-adult",
            title: "Report & Search",
            desc: "Tell parents or trusted teachers immediately so they can help find it and alert staff.",
            icon: "🗣️",
            step: 1
        },
        {
            id: "locate-device",
            title: "Locate App",
            desc: "Use a Find My Device app from a parent's device to track the tablet's location via GPS.",
            icon: "📍",
            step: 2
        },
        {
            id: "lock-device",
            title: "Lock & Message",
            desc: "Remotely lock the screen and display a contact phone number: 'Found my tablet? Please call...'",
            icon: "🔒",
            step: 3
        },
        {
            id: "wipe-device",
            title: "Erase Data",
            desc: "If it is gone for good, trigger a Remote Wipe to delete all accounts and personal documents.",
            icon: "🧼",
            step: 4
        }
    ],

    init() {
        this.score = 400;
        document.getElementById('m2-score').textContent = this.score;
        this.resetBoard();
    },

    resetBoard() {
        // Clear slots
        const slots = document.querySelectorAll('#screen-mission-2 .timeline-slot');
        slots.forEach(slot => {
            const content = slot.querySelector('.slot-content');
            content.classList.remove('has-card');
            content.removeAttribute('data-card-id');
            content.textContent = content.getAttribute('placeholder') || 'Empty Slot';
            slot.classList.remove('filled');
        });

        // Shuffle and render pile
        this.shuffledCards = [...this.timelineCards].sort(() => Math.random() - 0.5);
        this.renderPile();
    },

    renderPile() {
        const pile = document.getElementById('m2-cards-pile');
        pile.innerHTML = '';
        
        this.shuffledCards.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'seq-card';
            cardEl.setAttribute('data-card-id', card.id);
            cardEl.innerHTML = `
                <div class="seq-card-icon">${card.icon}</div>
                <div class="seq-card-details">
                    <h4>${card.title}</h4>
                    <p>${card.desc}</p>
                </div>
            `;
            
            cardEl.addEventListener('click', () => this.placeCard(card));
            pile.appendChild(cardEl);
        });
    },

    placeCard(card) {
        SoundFX.playClick();
        
        // Find first empty timeline slot
        const slots = document.querySelectorAll('#screen-mission-2 .timeline-slot');
        let emptySlot = null;
        for (let slot of slots) {
            const content = slot.querySelector('.slot-content');
            if (!content.classList.contains('has-card')) {
                emptySlot = slot;
                break;
            }
        }

        if (emptySlot) {
            const content = emptySlot.querySelector('.slot-content');
            content.classList.add('has-card');
            content.setAttribute('data-card-id', card.id);
            content.innerHTML = `
                <div class="seq-card">
                    <div class="seq-card-icon">${card.icon}</div>
                    <div class="seq-card-details">
                        <h4>${card.title}</h4>
                        <p>${card.desc}</p>
                    </div>
                </div>
            `;
            emptySlot.classList.add('filled');

            // Remove card from pile data & UI
            this.shuffledCards = this.shuffledCards.filter(c => c.id !== card.id);
            this.renderPile();
        }
    },

    verifySequence() {
        const slots = document.querySelectorAll('#screen-mission-2 .timeline-slot');
        let correctCount = 0;
        let isComplete = true;

        slots.forEach((slot, index) => {
            const content = slot.querySelector('.slot-content');
            const cardId = content.getAttribute('data-card-id');
            
            if (!cardId) {
                isComplete = false;
                return;
            }

            const expectedCard = this.timelineCards[index];
            if (cardId === expectedCard.id) {
                correctCount++;
            }
        });

        if (!isComplete) {
            SoundFX.playWarning();
            alert("Please fill all 4 timeline slots before verifying!");
            return;
        }

        if (correctCount === 4) {
            // Sequence correct, trigger Quiz Modal
            SoundFX.playSuccess();
            document.getElementById('m2-quiz-modal').classList.remove('hide');
        } else {
            // Shake slots
            SoundFX.playIncorrect();
            slots.forEach(slot => {
                slot.classList.add('shake-element');
                setTimeout(() => slot.classList.remove('shake-element'), 500);
            });
            
            this.score = Math.max(100, this.score - 50);
            document.getElementById('m2-score').textContent = this.score;

            alert(`Sequence incorrect! You got ${correctCount} of 4 steps placed correctly. Resetting board...`);
            this.resetBoard();
        }
    },

    handleQuizAnswer(choice) {
        SoundFX.playClick();
        document.getElementById('m2-quiz-modal').classList.add('hide');

        if (choice === "3") {
            // Correct choice
            this.score += 100;
            document.getElementById('m2-score').textContent = this.score;

            document.getElementById('m2-modal-icon').innerHTML = "🎉";
            document.getElementById('m2-modal-title').textContent = "Excellent Ranger Judgement!";
            document.getElementById('m2-modal-desc').textContent = "Correct! Never confront strangers to retrieve a lost device. Always take a parent or adult with you, and ask for assistance if the coordinates lead to locked properties or suspicious areas.";
            
            SoundFX.playSuccess();
        } else {
            this.score = Math.max(100, this.score - 50);
            document.getElementById('m2-score').textContent = this.score;

            document.getElementById('m2-modal-icon').innerHTML = "⚠️";
            document.getElementById('m2-modal-title').textContent = "Incorrect Choice!";
            document.getElementById('m2-modal-desc').textContent = "Danger! Sneaking out alone or confronting strangers is highly unsafe. Devices are replaceable, your physical safety is not. Always retrieve it with an adult.";

            SoundFX.playWarning();
        }

        document.getElementById('m2-feedback-modal').classList.remove('hide');
    },

    completeMission() {
        document.getElementById('m2-feedback-modal').classList.add('hide');
        
        GameState.missions[2].status = 'completed';
        GameState.missions[2].score = this.score;
        GameState.score += this.score;
        
        // Unlock Mission 3
        GameState.missions[3].status = 'available';

        SoundFX.playComplete();
        showScreen('screen-lobby');
        updateLobbyUI();
    }
};

// --- MISSION 3 DATA (Scam Phone Patrol) ---
const Mission3 = {
    currentCall: 0,
    score: 0,
    activeCaller: null,
    callActive: false,
    dialogIndex: 0,
    attempts: 0,

    scenarios: [
        {
            callerId: "GAME GIFTS ADMIN 🎁",
            name: "Robox Prize Unit",
            conversation: [
                {
                    speaker: "caller",
                    text: "Hello! Congratulations! You have won our special grand prize: a free Cyber-Robo V2 companion toy and 5,000 game coins!"
                },
                {
                    speaker: "caller",
                    text: "I just sent a verification code to your phone. Can you read that 6-digit number to me so I can ship your prize?"
                }
            ],
            choices: [
                {
                    text: "Wow! Yes! Let me check... The code is 591-820! Send it now!",
                    correct: false,
                    feedback: "Danger! Verification codes/OTPs are credentials used to unlock your accounts or confirm major changes. Sharing codes lets scammers compromise your profiles."
                },
                {
                    text: "Wait. Why do you need an OTP code? Can I just give you my secondary email password instead?",
                    correct: false,
                    feedback: "Danger! Never share passwords or code credentials on phone request. Real institutions will never ask for them."
                },
                {
                    text: "No way. OTP codes are private. I am going to hang up and report this call.",
                    correct: true,
                    feedback: "Superb! Guarding One-Time Passwords (OTPs) is vital. Scammers call posing as administrators to trick kids into bypassing account security."
                }
            ]
        },
        {
            callerId: "MICROSOFT SYSTEM SECURE 🛡️",
            name: "Computer Security Agent",
            conversation: [
                {
                    speaker: "caller",
                    text: "Hello, this is Computer Tech Support. We detected a malicious trojan files attack on your home network."
                },
                {
                    speaker: "caller",
                    text: "To clean your computer and stop it from breaking down, please download the 'AnyDesk Remote Support' app right now."
                }
            ],
            choices: [
                {
                    text: "Oh no! Let me search and download the program right away.",
                    correct: false,
                    feedback: "Danger! Downloading remote access apps allows hackers to hijack your system files, view your webcam, and steal login files."
                },
                {
                    text: "I'll let my parents handle the computer. I am going to hang up.",
                    correct: true,
                    feedback: "Correct! Never download apps, click software update tools, or grant remote controls on request from phone callers."
                },
                {
                    text: "Can you email me the file instead? I'll open it later.",
                    correct: false,
                    feedback: "Danger! Opening unknown software setup files sent via email attachment will infect your system with spyware malware."
                }
            ]
        }
    ],

    init() {
        this.currentCall = 0;
        this.score = 0;
        this.callActive = false;
        document.getElementById('m3-score').textContent = this.score;
        this.renderIncomingScreen();
    },

    renderIncomingScreen() {
        this.callActive = false;
        
        // Progress UI update
        document.getElementById('m3-progress-text').textContent = `${this.currentCall}/2`;
        const pct = (this.currentCall / 2) * 100;
        document.getElementById('m3-progress-fill').style.width = `${pct}%`;

        const s = this.scenarios[this.currentCall];
        document.getElementById('m3-caller-id').textContent = s.callerId;
        
        // Show incoming view, hide active
        document.getElementById('m3-incoming-view').classList.remove('hide');
        document.getElementById('m3-active-view').classList.add('hide');
        document.getElementById('m3-choices-panel').classList.add('hide');

        // Play phone ring tone in loop until clicked
        this.ringInterval = setInterval(() => {
            SoundFX.playTone(440, 'triangle', 0.2, 550);
            const ringer = document.querySelector('.caller-avatar-circle');
            ringer.classList.add('shake-element');
            setTimeout(() => ringer.classList.remove('shake-element'), 300);
        }, 1200);
    },

    answerCall() {
        clearInterval(this.ringInterval);
        SoundFX.playClick();
        this.callActive = true;
        this.dialogIndex = 0;
        this.attempts = 0;

        const s = this.scenarios[this.currentCall];
        
        // Update headers
        document.getElementById('m3-active-caller-name').textContent = s.name;
        document.getElementById('m3-incoming-view').classList.add('hide');
        document.getElementById('m3-active-view').classList.remove('hide');

        // Clear bubbles
        const container = document.getElementById('m3-chat-bubble-container');
        container.innerHTML = '';

        this.renderDialogBubble();
    },

    declineCall() {
        clearInterval(this.ringInterval);
        SoundFX.playClick();
        
        // Declining call directly is a good option in real life, but for the game cadet needs to face and bust them
        alert("Cadet! We must pick up the simulator training call to understand the scammer's tactics and learn to bust them. Let's answer!");
        this.answerCall();
    },

    renderDialogBubble() {
        const s = this.scenarios[this.currentCall];
        const bubbleData = s.conversation[this.dialogIndex];
        const container = document.getElementById('m3-chat-bubble-container');

        const bubble = document.createElement('div');
        bubble.className = `bubble ${bubbleData.speaker}`;
        bubble.textContent = bubbleData.text;
        container.appendChild(bubble);

        // Scroll
        container.scrollTop = container.scrollHeight;

        // Check if caller has more lines before choices
        this.dialogIndex++;
        if (this.dialogIndex < s.conversation.length) {
            setTimeout(() => this.renderDialogBubble(), 1500);
        } else {
            setTimeout(() => this.showChoices(), 1000);
        }
    },

    showChoices() {
        const s = this.scenarios[this.currentCall];
        const panel = document.getElementById('m3-choices-panel');
        panel.innerHTML = '';
        panel.classList.remove('hide');

        s.choices.forEach((choice, index) => {
            const btn = document.createElement('button');
            btn.className = 'btn-dialogue-choice';
            btn.textContent = choice.text;
            btn.addEventListener('click', () => this.selectChoice(choice));
            panel.appendChild(btn);
        });
    },

    selectChoice(choice) {
        SoundFX.playClick();
        document.getElementById('m3-choices-panel').classList.add('hide');

        // Render cadet speech bubble
        const container = document.getElementById('m3-chat-bubble-container');
        const bubble = document.createElement('div');
        bubble.className = `bubble outgoing`;
        bubble.textContent = choice.text;
        container.appendChild(bubble);
        container.scrollTop = container.scrollHeight;

        this.attempts++;

        setTimeout(() => {
            if (choice.correct) {
                // Score calculations
                const gain = this.attempts === 1 ? 200 : 100;
                this.score += gain;
                document.getElementById('m3-score').textContent = this.score;

                document.getElementById('m3-modal-icon').innerHTML = "🎉";
                document.getElementById('m3-modal-title').textContent = "Excellent Defence!";
                document.getElementById('m3-modal-desc').textContent = choice.feedback;
                
                SoundFX.playSuccess();
            } else {
                // Incorrect choice
                // Shake screen
                const screen = document.getElementById('m3-phone-screen');
                screen.classList.add('shake-element');
                setTimeout(() => screen.classList.remove('shake-element'), 500);
                
                document.getElementById('m3-modal-icon').innerHTML = "⚠️";
                document.getElementById('m3-modal-title').textContent = "Security Compromised!";
                document.getElementById('m3-modal-desc').textContent = choice.feedback;
                
                SoundFX.playIncorrect();
            }

            document.getElementById('m3-feedback-modal').classList.remove('hide');
        }, 1200);
    },

    next() {
        document.getElementById('m3-feedback-modal').classList.add('hide');

        const title = document.getElementById('m3-modal-title').textContent;
        
        if (title === "Excellent Defence!") {
            this.currentCall++;
            if (this.currentCall >= this.scenarios.length) {
                this.completeMission();
            } else {
                this.renderIncomingScreen();
            }
        } else {
            // Restart current call
            this.renderIncomingScreen();
        }
    },

    completeMission() {
        GameState.missions[3].status = 'completed';
        GameState.missions[3].score = this.score;
        GameState.score += this.score;
        
        // Unlock Mission 4
        GameState.missions[4].status = 'available';

        SoundFX.playComplete();
        showScreen('screen-lobby');
        updateLobbyUI();
    }
};

// --- MISSION 4 DATA (The Fake Mall Raid) ---
const Mission4 = {
    flagsSpotted: {
        url: false,
        price: false,
        urgency: false,
        payment: false
    },
    score: 500,
    timerInterval: null,

    init() {
        this.flagsSpotted = {
            url: false,
            price: false,
            urgency: false,
            payment: false
        };
        this.score = 500;
        document.getElementById('m4-score').textContent = this.score;

        // Reset elements
        const items = ['flag-url', 'flag-price', 'flag-urgency', 'flag-payment'];
        items.forEach(id => {
            const el = document.getElementById(id);
            el.classList.remove('spotted');
        });

        const checks = ['chk-url', 'chk-price', 'chk-urgency', 'chk-payment'];
        checks.forEach(id => {
            const el = document.getElementById(id);
            el.classList.remove('spotted-item');
            el.querySelector('.chk-box').textContent = '☐';
        });

        const reportBtn = document.getElementById('m4-btn-report');
        reportBtn.classList.add('disabled');
        reportBtn.setAttribute('disabled', 'true');

        this.startTimer();
    },

    startTimer() {
        let left = 59;
        const display = document.getElementById('scam-timer');
        display.textContent = left;

        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            left--;
            if (left <= 0) left = 59; // Loop it for mockup
            display.textContent = left;
        }, 1000);
    },

    spotFlag(type) {
        if (this.flagsSpotted[type]) return; // Already spotted

        SoundFX.playTone(660, 'sine', 0.15); // Alert tone
        this.flagsSpotted[type] = true;

        // Highlight HTML Element
        const el = document.getElementById(`flag-${type}`);
        el.classList.add('spotted');

        // Check checklist
        const chk = document.getElementById(`chk-${type}`);
        chk.classList.add('spotted-item');
        chk.querySelector('.chk-box').textContent = '☑';

        // Check if all spotted
        const allSpotted = Object.values(this.flagsSpotted).every(v => v === true);
        if (allSpotted) {
            const reportBtn = document.getElementById('m4-btn-report');
            reportBtn.classList.remove('disabled');
            reportBtn.removeAttribute('disabled');
            
            // Visual success indicator
            SoundFX.playSuccess();
        }
    },

    verifyReport() {
        clearInterval(this.timerInterval);
        SoundFX.playClick();

        document.getElementById('m4-modal-icon').innerHTML = "🛡️";
        document.getElementById('m4-modal-title').textContent = "Scam Portal Disabled!";
        document.getElementById('m4-modal-desc').innerHTML = `
            <strong>Awesome work! You spotted all 4 major scam flags:</strong><br>
            1. 🔓 <strong>HTTP Protocol:</strong> No Padlock. Safe portals require secure HTTPS.<br>
            2. 💸 <strong>Extreme Discounts:</strong> A $50 toy for $4.99 is a fake trap.<br>
            3. ⏰ <strong>Fake Urgency:</strong> Threatening timers pressure kids into rushing payment.<br>
            4. 💳 <strong>Gift Cards Payments:</strong> Real shops never ask for Roblox or Amazon gift cards instead of credit processing.
        `;
        
        SoundFX.playSuccess();
        document.getElementById('m4-feedback-modal').classList.remove('hide');
    },

    completeMission() {
        document.getElementById('m4-feedback-modal').classList.add('hide');

        GameState.missions[4].status = 'completed';
        GameState.missions[4].score = this.score;
        GameState.score += this.score;

        SoundFX.playComplete();
        showScreen('screen-lobby');
        updateLobbyUI();
    }
};

// --- CERTIFICATE GENERATOR DRAW ENGINE ---
const CertificateDraw = {
    draw(cadetName, score, rank, avatar) {
        const canvas = document.getElementById('certificate-canvas');
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        // 1. Dark futuristic background
        ctx.fillStyle = '#0b0f19';
        ctx.fillRect(0, 0, W, H);

        // Draw network grid lines (Matrix-like decor)
        ctx.strokeStyle = 'rgba(0, 242, 254, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < W; i += 40) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke();
        }
        for (let i = 0; i < H; i += 40) {
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke();
        }

        // 2. Neon Gradient outer border
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#00f2fe');
        grad.addColorStop(1, '#a855f7');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 8;
        ctx.strokeRect(15, 15, W - 30, H - 30);

        // Accent corner decos
        ctx.fillStyle = '#00ffcc';
        ctx.fillRect(10, 10, 30, 8); ctx.fillRect(10, 10, 8, 30);
        ctx.fillRect(W - 40, 10, 30, 8); ctx.fillRect(W - 18, 10, 8, 30);
        ctx.fillRect(10, H - 18, 30, 8); ctx.fillRect(10, H - 38, 8, 30);
        ctx.fillRect(W - 40, H - 18, 30, 8); ctx.fillRect(W - 18, H - 38, 8, 30);

        // 3. Inner border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(30, 30, W - 60, H - 60);

        // 4. Header title
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.fillStyle = '#a855f7';
        ctx.font = 'bold 15px "Space Grotesk", sans-serif';
        ctx.fillText('CYBER DEFENCE ACADEMY', W / 2, 80);

        ctx.fillStyle = '#00f2fe';
        ctx.font = 'bold 36px "Space Grotesk", sans-serif';
        ctx.fillText('CERTIFICATE OF GRADUATION', W / 2, 130);

        // 5. Body Text
        ctx.fillStyle = '#94a3b8';
        ctx.font = '16px "Outfit", sans-serif';
        ctx.fillText('This certifies that Cyber Cadet', W / 2, 195);

        // Dynamic Cadet Name (Glowing)
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 38px "Space Grotesk", sans-serif';
        ctx.shadowColor = '#00f2fe';
        ctx.shadowBlur = 15;
        ctx.fillText(cadetName.toUpperCase(), W / 2, 250);
        ctx.shadowBlur = 0; // Reset shadow

        ctx.fillStyle = '#94a3b8';
        ctx.font = '16px "Outfit", sans-serif';
        ctx.fillText('has successfully mastered the training modules of cyber security defence', W / 2, 305);
        ctx.fillText('and is officially decorated with the rank of:', W / 2, 330);

        // Decoration Rank (Gold/Purple)
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 28px "Space Grotesk", sans-serif';
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 10;
        ctx.fillText(rank.toUpperCase(), W / 2, 385);
        ctx.shadowBlur = 0;

        // 6. Stats Section (Score)
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(W / 2 - 120, 420, 240, 48);
        ctx.strokeStyle = 'rgba(0, 242, 254, 0.2)';
        ctx.strokeRect(W / 2 - 120, 420, 240, 48);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px "Space Grotesk", sans-serif';
        ctx.fillText('ACADEMIC SCORE RECORD', W / 2, 435);
        
        ctx.fillStyle = '#00f2fe';
        ctx.font = 'bold 18px "Space Grotesk", sans-serif';
        ctx.fillText(`${score} PTS`, W / 2, 455);

        // 7. Date & Signatures
        const today = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        // Date (Left)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b';
        ctx.font = '12px "Outfit", sans-serif';
        ctx.fillText('DATE OF GRADUATION', 60, 490);
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px "Space Grotesk", sans-serif';
        ctx.fillText(today, 60, 510);

        // Sign (Right)
        ctx.textAlign = 'right';
        ctx.fillStyle = '#64748b';
        ctx.font = '12px "Outfit", sans-serif';
        ctx.fillText('ACADEMY COMMANDER', W - 60, 490);
        
        // Fancy digital signature script
        ctx.fillStyle = '#00ffcc';
        ctx.font = 'italic bold 18px "Space Grotesk", sans-serif';
        ctx.fillText('CyberShield Admin', W - 60, 510);
    }
};

// --- ROUTING / SCREEN SYSTEM ---
function showScreen(screenId) {
    const screens = document.querySelectorAll('.screen');
    screens.forEach(s => s.classList.remove('active'));

    const activeScreen = document.getElementById(screenId);
    activeScreen.classList.add('active');

    // Run custom initialization codes based on destination
    if (screenId === 'screen-lobby') {
        updateLobbyUI();
    } else if (screenId === 'screen-mission-1') {
        Mission1.init();
    } else if (screenId === 'screen-mission-2') {
        Mission2.init();
    } else if (screenId === 'screen-mission-3') {
        Mission3.init();
    } else if (screenId === 'screen-mission-4') {
        Mission4.init();
    } else if (screenId === 'screen-certificate') {
        Confetti.start();
        CertificateDraw.draw(GameState.cadetName, GameState.score, GameState.getRank(), GameState.avatar);
    }
}

// --- UPDATE LOBBY UI COMPONENT ---
function updateLobbyUI() {
    // Fill Profile Header details
    document.getElementById('lobby-cadet-name').textContent = GameState.cadetName;
    document.getElementById('lobby-score').textContent = GameState.score.toString().padStart(4, '0');
    document.getElementById('lobby-rank').textContent = GameState.getRank();

    // Set avatar companion
    const container = document.getElementById('lobby-avatar');
    // Get SVG markup from the selected avatar-card inside welcome screen
    const selectedAvatarCard = document.querySelector(`.avatar-card[data-avatar="${GameState.avatar}"]`);
    if (selectedAvatarCard) {
        const svg = selectedAvatarCard.querySelector('svg').cloneNode(true);
        container.innerHTML = '';
        container.appendChild(svg);
    }

    // Update Portal cards based on state
    for (let id = 1; id <= 4; id++) {
        const m = GameState.missions[id];
        const portal = document.getElementById(`portal-mission-${id}`);
        const statusLabel = document.getElementById(`status-m${id}`);

        if (m.status === 'completed') {
            portal.classList.remove('locked-portal');
            statusLabel.textContent = 'CLEARED';
            statusLabel.style.borderColor = 'var(--neon-green)';
            statusLabel.style.color = 'var(--neon-green)';
            statusLabel.style.background = 'rgba(0, 255, 128, 0.1)';

            // Unlock badge
            let badgeId = '';
            if (id === 1) badgeId = 'badge-social';
            else if (id === 2) badgeId = 'badge-device';
            else if (id === 3) badgeId = 'badge-call';
            else if (id === 4) badgeId = 'badge-transaction';
            
            const badge = document.getElementById(badgeId);
            badge.classList.remove('locked');
            badge.classList.add('unlocked');
        } else if (m.status === 'available') {
            portal.classList.remove('locked-portal');
            statusLabel.textContent = 'AVAILABLE';
            statusLabel.style.borderColor = 'var(--neon-cyan)';
            statusLabel.style.color = 'var(--neon-cyan)';
            statusLabel.style.background = 'rgba(0, 242, 254, 0.1)';
        } else {
            // Locked
            portal.classList.add('locked-portal');
            statusLabel.textContent = 'LOCKED';
            statusLabel.style.borderColor = 'rgba(255,255,255,0.05)';
            statusLabel.style.color = 'var(--text-muted)';
            statusLabel.style.background = 'rgba(255,255,255,0.03)';
        }
    }

    // Check if graduation is available
    if (GameState.isAllComplete()) {
        document.getElementById('graduation-box').classList.remove('hide');
    }
}

// --- INIT FUNCTION ---
function initGame() {
    // 1. Start canvas backgrounds
    BgCanvas.init();
    Confetti.init();

    // 2. Audio Control listeners
    const soundBtn = document.getElementById('sound-toggle');
    if (soundBtn) {
        soundBtn.addEventListener('click', () => {
            SoundFX.init();
            SoundFX.toggleMute();
        });
    }

    // 3. Avatar click selection listeners
    const avatarCards = document.querySelectorAll('.avatar-card');
    avatarCards.forEach(card => {
        card.addEventListener('click', () => {
            SoundFX.init(); // Init audio context on first click
            SoundFX.playClick();
            
            avatarCards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            GameState.avatar = card.getAttribute('data-avatar');
        });
    });

    // 4. Welcome screen Start button listener
    const btnStart = document.getElementById('btn-start');
    if (btnStart) {
        btnStart.addEventListener('click', () => {
            SoundFX.init();
            
            const input = document.getElementById('cadet-name');
            const nameVal = input.value.trim();
            const error = document.getElementById('name-error');

            if (nameVal.length < 3) {
                SoundFX.playWarning();
                error.style.display = 'block';
                input.focus();
                return;
            }

            error.style.display = 'none';
            SoundFX.playSuccess();

            GameState.cadetName = nameVal;
            showScreen('screen-lobby');
        });
    }

    // 5. Lobby/HQ portal cards click listeners
    const portals = document.querySelectorAll('.portal-card');
    portals.forEach(portal => {
        portal.addEventListener('click', () => {
            const missionId = portal.getAttribute('data-mission');
            const state = GameState.missions[missionId];

            if (state.status === 'locked') {
                SoundFX.playWarning();
                alert(`Training simulator locked! Complete preceding training simulator portals first.`);
                return;
            }

            SoundFX.playClick();
            showScreen(`screen-mission-${missionId}`);
        });
    });

    // 6. HQ Lobby returns
    const lobbyBackBtns = document.querySelectorAll('.btn-back-lobby');
    lobbyBackBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            SoundFX.playClick();
            // If calling intervals exist, cancel them
            if (Mission3.ringInterval) clearInterval(Mission3.ringInterval);
            if (Mission4.timerInterval) clearInterval(Mission4.timerInterval);
            showScreen('screen-lobby');
        });
    });

    // ================== MISSION 1 ACTIONS ==================
    const m1ActionBtns = document.querySelectorAll('#screen-mission-1 .btn-action');
    m1ActionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.getAttribute('data-action');
            Mission1.handleAnswer(action);
        });
    });

    const m1BtnNext = document.getElementById('m1-btn-next');
    if (m1BtnNext) {
        m1BtnNext.addEventListener('click', () => {
            Mission1.next();
        });
    }

    // ================== MISSION 2 ACTIONS ==================
    const m2BtnReset = document.getElementById('m2-btn-reset');
    if (m2BtnReset) {
        m2BtnReset.addEventListener('click', () => {
            SoundFX.playClick();
            Mission2.resetBoard();
        });
    }

    const m2BtnVerify = document.getElementById('m2-btn-verify');
    if (m2BtnVerify) {
        m2BtnVerify.addEventListener('click', () => {
            Mission2.verifySequence();
        });
    }

    // Option selections in quiz modal
    const quizOptions = document.querySelectorAll('#m2-quiz-modal .btn-option');
    quizOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            const choice = opt.getAttribute('data-option');
            Mission2.handleQuizAnswer(choice);
        });
    });

    const m2BtnNext = document.getElementById('m2-btn-next');
    if (m2BtnNext) {
        m2BtnNext.addEventListener('click', () => {
            Mission2.completeMission();
        });
    }

    // ================== MISSION 3 ACTIONS ==================
    const m3BtnAnswer = document.getElementById('m3-btn-answer');
    if (m3BtnAnswer) {
        m3BtnAnswer.addEventListener('click', () => {
            Mission3.answerCall();
        });
    }

    const m3BtnDecline = document.getElementById('m3-btn-decline');
    if (m3BtnDecline) {
        m3BtnDecline.addEventListener('click', () => {
            Mission3.declineCall();
        });
    }

    const m3BtnNext = document.getElementById('m3-btn-next');
    if (m3BtnNext) {
        m3BtnNext.addEventListener('click', () => {
            Mission3.next();
        });
    }

    // ================== MISSION 4 ACTIONS ==================
    const flagUrl = document.getElementById('flag-url');
    if (flagUrl) {
        flagUrl.addEventListener('click', () => {
            Mission4.spotFlag('url');
        });
    }
    const flagPrice = document.getElementById('flag-price');
    if (flagPrice) {
        flagPrice.addEventListener('click', () => {
            Mission4.spotFlag('price');
        });
    }
    const flagUrgency = document.getElementById('flag-urgency');
    if (flagUrgency) {
        flagUrgency.addEventListener('click', () => {
            Mission4.spotFlag('urgency');
        });
    }
    const flagPayment = document.getElementById('flag-payment');
    if (flagPayment) {
        flagPayment.addEventListener('click', () => {
            Mission4.spotFlag('payment');
        });
    }

    const m4BtnReport = document.getElementById('m4-btn-report');
    if (m4BtnReport) {
        m4BtnReport.addEventListener('click', () => {
            Mission4.verifyReport();
        });
    }

    const m4BtnNext = document.getElementById('m4-btn-next');
    if (m4BtnNext) {
        m4BtnNext.addEventListener('click', () => {
            Mission4.completeMission();
        });
    }

    // ================== GRADUATION & CERTIFICATE ACTIONS ==================
    const btnGoGraduation = document.getElementById('btn-go-graduation');
    if (btnGoGraduation) {
        btnGoGraduation.addEventListener('click', () => {
            SoundFX.playClick();
            showScreen('screen-certificate');
        });
    }

    const btnDownloadCert = document.getElementById('btn-download-cert');
    if (btnDownloadCert) {
        btnDownloadCert.addEventListener('click', () => {
            SoundFX.playClick();
            const canvas = document.getElementById('certificate-canvas');
            
            // Export canvas to link
            const link = document.createElement('a');
            link.download = `CyberShield_Ranger_${GameState.cadetName}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    }

    // Play again restart
    const btnRestartGame = document.getElementById('btn-restart-game');
    if (btnRestartGame) {
        btnRestartGame.addEventListener('click', () => {
            SoundFX.playClick();
            
            // Reset full game state
            GameState.score = 0;
            GameState.missions[1].status = 'available'; GameState.missions[1].score = 0;
            GameState.missions[2].status = 'locked'; GameState.missions[2].score = 0;
            GameState.missions[3].status = 'locked'; GameState.missions[3].score = 0;
            GameState.missions[4].status = 'locked'; GameState.missions[4].score = 0;

            // Reset badge cards locks
            const badges = ['badge-social', 'badge-device', 'badge-call', 'badge-transaction'];
            badges.forEach(b => {
                const el = document.getElementById(b);
                if (el) {
                    el.classList.add('locked');
                    el.classList.remove('unlocked');
                }
            });

            // Hide graduation box
            const gradBox = document.getElementById('graduation-box');
            if (gradBox) gradBox.classList.add('hide');

            // Reset inputs
            const cadetNameInput = document.getElementById('cadet-name');
            if (cadetNameInput) cadetNameInput.value = '';

            showScreen('screen-welcome');
        });
    }
}

// --- DOM EVENT LISTENERS INITIALIZATION ---
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    initGame();
}
