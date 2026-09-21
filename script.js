/* ==========================================================
   FLORES AMARILLAS — PÁGINA ROMÁNTICA
   script.js — Lógica principal
   ========================================================== */

// ═══════════════════════════════════════════════════════════
// 1. CONFIGURACIÓN GLOBAL
// ═══════════════════════════════════════════════════════════
const CONFIG = {
    // --- Cantidades iniciales en el ramo ---
    INITIAL_GERBERAS: 18,
    INITIAL_TULIPS:   20,
    INITIAL_LEAVES:   24,

    // --- Cantidad de flores que agrega cada botón ---
    ADD_SINGLE_GERBERA: 1,
    ADD_SINGLE_TULIP:   1,
    ADD_MIXED_COUNT:    4,    // Botón "+ Flores"
    ADD_BULK_COUNT:     12,   // Botón "Agregar muchas"

    // --- Duración de construcción progresiva (ms) ---
    BUILD_DURATION: 5500,

    // --- Partículas / pétalos flotantes ---
    PARTICLE_COUNT: 24,

    // --- Viento ---
    WIND_SPEED: 1.0,
    WIND_VARIANTS: 5,

    // --- Debug (cambiar a true para ver botón de reinicio manual) ---
    DEBUG: false,

    // --- Clave de localStorage ---
    SAVE_KEY: 'flores_amarillas_state_v2',

    // --- Rutas de imágenes ---
    REJECTION_IMAGE: 'images/rejection.jpg',
    PHOTOS: [
        'images/photo1.jpg',
        'images/photo2.jpg',
        'images/photo3.jpg',
        'images/photo4.jpg',
        'images/photo5.jpg',
    ],

    // --- Archivo de audio opcional ---
    AUDIO_FILE: 'audio/BAD BUNNY x DUKI x PABLO CHILL-E - HABLAMOS MAÑANA YHLQMDLG (VHS Version).mp3',

    // --- Textos de las notas ---
    TEXTS: {
        introTitle:    'Para ti 🌼',
        introSubtitle: 'Hay cosas que quisiera poder darte en persona...',
        introButton:   'Hay algo que quiero mostrarte →',

        note1: 'Aunque la distancia sea un impedimento para que pueda darte lo que quiero, ¿crees que puedas aceptar este pequeño obsequio?',
        note1Yes: 'Sí 💛',
        note1No:  'No',

        note2: 'Una vez comentaste cuáles son las flores que te gustan y creo que pensaste que lo olvidaría, pero me importas mucho para olvidarlo.\n\n¿Quieres ver si recuerdo tus preferidas?',
        note2Yes: 'Sí 💛',
        note2No:  'No',

        note3: 'Espero que las siguientes flores sean en persona y no así.\n\nPero de momento espero que te guste el detalle...',
        note3Button: 'Siguiente 🌼',
    },
};

// ═══════════════════════════════════════════════════════════
// 2. ESTADOS DE LA EXPERIENCIA
// ═══════════════════════════════════════════════════════════
const STATES = {
    INTRO:           'INTRO',
    FIRST_NOTE:      'FIRST_NOTE',
    FIRST_REJECTED:  'FIRST_REJECTED',
    SECOND_NOTE:     'SECOND_NOTE',
    SECOND_REJECTED: 'SECOND_REJECTED',
    FINAL_NOTE:      'FINAL_NOTE',
    BOUQUET:         'BOUQUET',
};

// ═══════════════════════════════════════════════════════════
// 3. STATE MANAGER
// ═══════════════════════════════════════════════════════════
const StateManager = {
    _data: null,

    _defaults() {
        return {
            state:        STATES.INTRO,
            gerberas:     CONFIG.INITIAL_GERBERAS,
            tulips:       CONFIG.INITIAL_TULIPS,
            leaves:       CONFIG.INITIAL_LEAVES,
            windOn:       false,
        };
    },

    load() {
        try {
            const raw = localStorage.getItem(CONFIG.SAVE_KEY);
            if (raw) {
                this._data = JSON.parse(raw);
            } else {
                this._data = this._defaults();
            }
        } catch (e) {
            console.warn('Error loading state:', e);
            this._data = this._defaults();
        }
        return this._data;
    },

    save() {
        try {
            localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(this._data));
        } catch (e) {
            console.warn('Error saving state:', e);
        }
    },

    get(key) {
        if (!this._data) this.load();
        return this._data[key];
    },

    set(key, value) {
        if (!this._data) this.load();
        this._data[key] = value;
        this.save();
    },

    getState() {
        return this.get('state');
    },

    setState(state) {
        this.set('state', state);
    },

    reset() {
        this._data = this._defaults();
        localStorage.removeItem(CONFIG.SAVE_KEY);
    },
};

// ═══════════════════════════════════════════════════════════
// 4. PARTICLE SYSTEM — Pétalos de flor flotantes
// ═══════════════════════════════════════════════════════════
const ParticleSystem = {
    container: null,

    init() {
        this.container = document.getElementById('particles-layer');
        if (!this.container) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        this.spawn(CONFIG.PARTICLE_COUNT);
    },

    spawn(count) {
        if (!this.container) return;
        for (let i = 0; i < count; i++) {
            const petal = document.createElement('div');
            petal.classList.add('petal-particle');

            const sizeRoll = Math.random();
            if (sizeRoll < 0.3) petal.classList.add('small');
            else if (sizeRoll > 0.8) petal.classList.add('large');

            petal.style.left = `${Math.random() * 100}%`;

            const driftX = (Math.random() - 0.5) * 140;
            const driftRot = Math.random() * 720 - 360;
            petal.style.setProperty('--drift-x', `${driftX}px`);
            petal.style.setProperty('--drift-rot', `${driftRot}deg`);

            const duration = 7 + Math.random() * 9;
            const delay = Math.random() * 12;
            petal.style.animationDuration = `${duration}s`;
            petal.style.animationDelay = `${delay}s`;

            const hue = Math.random() * 16 - 8;
            petal.style.filter = `blur(0.5px) hue-rotate(${hue}deg)`;

            this.container.appendChild(petal);
        }
    },

    clear() {
        if (this.container) this.container.innerHTML = '';
    },
};

// ═══════════════════════════════════════════════════════════
// 5. NOTE SYSTEM — Caída de cartas románticas
// ═══════════════════════════════════════════════════════════
const NoteSystem = {
    overlay: null,
    currentNote: null,

    init() {
        this.overlay = document.getElementById('notes-overlay');
    },

    show(noteHTML, callback) {
        if (!this.overlay) return;
        this.overlay.innerHTML = '';

        const note = document.createElement('div');
        note.classList.add('note-card');
        note.innerHTML = noteHTML;
        this.overlay.appendChild(note);
        this.currentNote = note;

        this.overlay.classList.add('active');
        this.overlay.classList.remove('hidden');

        requestAnimationFrame(() => {
            note.classList.add('falling');
        });

        if (callback) {
            setTimeout(callback, 1100);
        }
    },

    exitUp(onComplete) {
        if (!this.currentNote) return;
        this.currentNote.classList.remove('falling');
        this.currentNote.classList.add('exit-up');

        setTimeout(() => {
            if (this.overlay) {
                this.overlay.classList.remove('active');
                this.overlay.classList.add('hidden');
                this.overlay.innerHTML = '';
            }
            this.currentNote = null;
            if (onComplete) onComplete();
        }, 700);
    },

    exitFade(onComplete) {
        if (!this.currentNote) return;
        this.currentNote.classList.remove('falling');
        this.currentNote.classList.add('exit-fade');

        setTimeout(() => {
            if (this.overlay) {
                this.overlay.classList.remove('active');
                this.overlay.classList.add('hidden');
                this.overlay.innerHTML = '';
            }
            this.currentNote = null;
            if (onComplete) onComplete();
        }, 600);
    },

    hide() {
        if (!this.overlay) return;
        this.overlay.classList.remove('active');
        this.overlay.classList.add('hidden');
        this.overlay.innerHTML = '';
        this.currentNote = null;
    },
};

// ═══════════════════════════════════════════════════════════
// 6. FLOWER FACTORY — Generación de Gerberas, Tulipanes y Hojas
// ═══════════════════════════════════════════════════════════
const FlowerFactory = {
    /**
     * Crea una Gerbera amarilla de alta fidelidad
     */
    createGerbera(opts = {}) {
        const size       = opts.size     || (58 + Math.random() * 18);
        const rotation   = opts.rotation || (Math.random() * 360);
        const hue        = opts.hue      || (Math.random() * 16 - 8);
        const petalCount = opts.petals   || (22 + Math.floor(Math.random() * 6));

        const flower = document.createElement('div');
        flower.classList.add('flower', 'gerbera');
        flower.style.setProperty('--size', `${size}px`);
        flower.style.setProperty('--rotation', `${rotation}deg`);
        flower.style.setProperty('--hue', `${hue}deg`);

        const head = document.createElement('div');
        head.classList.add('flower-head');

        // Anillo exterior de pétalos
        const outerRing = document.createElement('div');
        outerRing.classList.add('petal-ring', 'outer');
        for (let i = 0; i < petalCount; i++) {
            const petal = document.createElement('div');
            petal.classList.add('petal');
            const angle = (360 / petalCount) * i;
            petal.style.transform = `rotate(${angle}deg) translateX(3px)`;
            outerRing.appendChild(petal);
        }
        head.appendChild(outerRing);

        // Anillo interior de pétalos
        const innerCount = Math.floor(petalCount * 0.75);
        const innerRing = document.createElement('div');
        innerRing.classList.add('petal-ring', 'inner');
        for (let i = 0; i < innerCount; i++) {
            const petal = document.createElement('div');
            petal.classList.add('petal');
            const angle = (360 / innerCount) * i + (360 / innerCount / 2);
            petal.style.transform = `rotate(${angle}deg) translateX(2px)`;
            innerRing.appendChild(petal);
        }
        head.appendChild(innerRing);

        // Centro aterciopelado
        const center = document.createElement('div');
        center.classList.add('flower-center');
        head.appendChild(center);

        flower.appendChild(head);
        return flower;
    },

    /**
     * Crea un Tulipán amarillo en copa
     */
    createTulip(opts = {}) {
        const size     = opts.size     || (44 + Math.random() * 14);
        const rotation = opts.rotation || 0;
        const hue      = opts.hue      || (Math.random() * 14 - 7);
        const isOpen   = opts.open !== undefined ? opts.open : (Math.random() > 0.4);

        const flower = document.createElement('div');
        flower.classList.add('flower', 'tulip');
        if (isOpen) flower.classList.add('open');
        flower.style.setProperty('--size', `${size}px`);
        flower.style.setProperty('--rotation', `${rotation}deg`);
        flower.style.setProperty('--hue', `${hue}deg`);

        const head = document.createElement('div');
        head.classList.add('flower-head');

        // Pétalos del tulipán: trasero, izquierdo, derecho, frontal
        ['back', 'left', 'right', 'center'].forEach(pos => {
            const petal = document.createElement('div');
            petal.classList.add('tulip-petal', pos);
            head.appendChild(petal);
        });

        flower.appendChild(head);
        return flower;
    },

    /**
     * Crea una hoja alargada de follaje
     */
    createLeaf(opts = {}) {
        const rotation = opts.rotation || (Math.random() * 70 - 35);
        const sizeClass = opts.size || ['small', '', 'large'][Math.floor(Math.random() * 3)];

        const leaf = document.createElement('div');
        leaf.classList.add('leaf');
        leaf.style.setProperty('--leaf-rot', `${rotation}deg`);

        const shape = document.createElement('div');
        shape.classList.add('leaf-shape');
        if (sizeClass) shape.classList.add(sizeClass);

        leaf.appendChild(shape);
        return leaf;
    },
};

// ═══════════════════════════════════════════════════════════
// 7. BOUQUET BUILDER — Construcción y posicionamiento del Ramo
// ═══════════════════════════════════════════════════════════
const BouquetBuilder = {
    container: null,
    stemGroup: null,
    ribbon: null,
    counts: { gerberas: 0, tulips: 0, leaves: 0 },

    // Geometría del Ramo (espacio coordinado 480 × 560)
    TIE_POINT: { x: 240, y: 380 },      // Punto del lazo
    DOME_CENTER: { x: 240, y: 220 },    // Centro de la corona de flores
    RADIUS_X: 185,                      // Radio horizontal del domo
    RADIUS_Y: 145,                      // Radio vertical del domo

    init() {
        this.container = document.querySelector('.bouquet-container');
        this.stemGroup = document.querySelector('.stems-group');
        this.ribbon    = document.querySelector('.ribbon');
    },

    /**
     * Posiciona una flor orgánicamente en el domo
     */
    _positionFlower(el, index, total, type) {
        const cx = this.DOME_CENTER.x;
        const cy = this.DOME_CENTER.y;

        // Distribución en espiral áurea para un arreglo balanceado tipo cúpula
        const goldenAngle = 137.508 * (Math.PI / 180);
        const angle = index * goldenAngle + (Math.random() * 0.25 - 0.12);

        // Radio proporcional
        const norm = Math.min(1, Math.max(0, index / Math.max(total, 1)));
        const rFactor = Math.sqrt(norm) * (0.88 + Math.random() * 0.24);

        const rx = this.RADIUS_X * rFactor;
        const ry = this.RADIUS_Y * rFactor;

        let posX = cx + Math.cos(angle) * rx;
        let posY = cy + Math.sin(angle) * ry * 0.95;

        // Ajuste en cúpula: flores en la parte superior se redondean hacia arriba
        if (posY < cy) {
            posY -= (1 - Math.abs(posX - cx) / this.RADIUS_X) * 20;
        }

        const size = parseFloat(el.style.getPropertyValue('--size')) || 55;
        const left = posX - size / 2;
        const top  = posY - size / 2;

        el.style.left = `${left}px`;
        el.style.top  = `${top}px`;

        // Orientación natural: los tulipanes y gerberas laterales se inclinan hacia afuera
        const dx = posX - cx;
        const tiltAngle = (dx / this.RADIUS_X) * 32 + (Math.random() * 8 - 4);

        if (type === 'tulip') {
            el.style.setProperty('--rotation', `${tiltAngle}deg`);
        }

        // Capas de profundidad (z-index)
        const distFromCenter = Math.sqrt(Math.pow((posX - cx)/this.RADIUS_X, 2) + Math.pow((posY - cy)/this.RADIUS_Y, 2));
        if (distFromCenter < 0.4) {
            el.classList.add('depth-front');
            el.style.zIndex = 14 + Math.floor(Math.random() * 4);
        } else if (distFromCenter < 0.75) {
            el.classList.add('depth-mid');
            el.style.zIndex = 9 + Math.floor(Math.random() * 4);
        } else {
            el.classList.add('depth-back');
            el.style.zIndex = 5 + Math.floor(Math.random() * 3);
        }

        // Animación de viento asignada
        const windVariant = Math.ceil(Math.random() * CONFIG.WIND_VARIANTS);
        el.classList.add(`wind-sway-${windVariant}`);
        el.style.animationDelay = `${(index * 0.12) % 3}s`;
    },

    /**
     * Posiciona una hoja (perimetral o de relleno)
     */
    _positionLeaf(el, index, total, isPerimeter = false) {
        const cx = this.DOME_CENTER.x;
        const cy = this.DOME_CENTER.y;

        let posX, posY, leafAngle;

        if (isPerimeter) {
            // Hojas del contorno que enmarcan el ramo (de -160deg a -20deg arriba, y en los costados)
            const angleProgress = index / Math.max(total, 1);
            // Cubre desde la izquierda (-170deg) pasando por arriba (-90deg) hasta la derecha (-10deg)
            const angle = -Math.PI * 0.95 + angleProgress * Math.PI * 0.9;

            const rx = this.RADIUS_X * (1.05 + Math.random() * 0.18);
            const ry = this.RADIUS_Y * (1.05 + Math.random() * 0.18);

            posX = cx + Math.cos(angle) * rx;
            posY = cy + Math.sin(angle) * ry;

            // Apunta hacia afuera del ramo
            leafAngle = (angle * 180 / Math.PI) + 90 + (Math.random() * 20 - 10);
            el.style.zIndex = 3;
        } else {
            // Hojas intermedias entre las flores
            const goldenAngle = 137.508 * (Math.PI / 180);
            const angle = index * goldenAngle + Math.PI * 0.4;
            const rFactor = Math.sqrt(index / Math.max(total, 1)) * 0.75;

            posX = cx + Math.cos(angle) * this.RADIUS_X * rFactor;
            posY = cy + Math.sin(angle) * this.RADIUS_Y * rFactor;

            leafAngle = (Math.random() - 0.5) * 80;
            el.style.zIndex = 7;
        }

        el.style.left = `${posX - 25}px`;
        el.style.top  = `${posY - 12}px`;
        el.style.setProperty('--leaf-rot', `${leafAngle}deg`);

        const leafWind = Math.random() > 0.5 ? 'wind-leaf-1' : 'wind-leaf-2';
        el.classList.add(leafWind);
        el.style.animationDelay = `${Math.random() * 2.5}s`;
    },

    /**
     * Agrega los tallos inferiores y superiores del ramo
     */
    _addStems(count = 20) {
        if (!this.stemGroup) return;
        this.stemGroup.innerHTML = '';

        const tieX = this.TIE_POINT.x;
        const tieY = this.TIE_POINT.y;

        for (let i = 0; i < count; i++) {
            const norm = (i / (count - 1)) - 0.5; // -0.5 a 0.5

            // Tallos inferiores (abanico hacia abajo)
            const lowerStem = document.createElement('div');
            lowerStem.classList.add('stem-lower');
            const lowerRot = norm * 34 + (Math.random() * 4 - 2);
            const lowerH = 140 + Math.random() * 35;
            lowerStem.style.setProperty('--stem-h', `${lowerH}px`);
            lowerStem.style.transform = `translateX(-50%) rotate(${lowerRot}deg)`;
            lowerStem.style.left = `${tieX + norm * 24}px`;
            this.stemGroup.appendChild(lowerStem);

            // Tallos superiores (abanico hacia arriba en la base del domo)
            const upperStem = document.createElement('div');
            upperStem.classList.add('stem-upper');
            const upperRot = -norm * 65 + (Math.random() * 6 - 3);
            const upperH = 130 + Math.random() * 45;
            upperStem.style.setProperty('--stem-h', `${upperH}px`);
            upperStem.style.transform = `translateX(-50%) rotate(${upperRot}deg)`;
            upperStem.style.left = `${tieX + norm * 28}px`;
            this.stemGroup.appendChild(upperStem);

            setTimeout(() => {
                lowerStem.classList.add('visible');
                upperStem.classList.add('visible');
            }, i * 35);
        }
    },

    /**
     * Muestra el lazo con animación
     */
    _showRibbon() {
        if (this.ribbon) {
            this.ribbon.classList.add('visible');
        }
    },

    /**
     * Agrega una flor individual al ramo
     */
    addFlower(type, animated = true) {
        let el;
        if (type === 'gerbera') {
            el = FlowerFactory.createGerbera();
            this.counts.gerberas++;
        } else {
            el = FlowerFactory.createTulip();
            this.counts.tulips++;
        }

        const total = this.counts.gerberas + this.counts.tulips;
        this._positionFlower(el, total - 1, Math.max(total, 25), type);

        this.container.appendChild(el);

        if (animated) {
            requestAnimationFrame(() => el.classList.add('visible'));
        } else {
            el.classList.add('visible');
            el.style.animation = 'none';
            el.style.opacity = '1';
        }

        if (StateManager.get('windOn')) {
            el.style.animationPlayState = 'running';
        }

        this._updateCounts();
        return el;
    },

    /**
     * Agrega una hoja
     */
    addLeaf(isPerimeter = false, animated = true) {
        const el = FlowerFactory.createLeaf();
        this.counts.leaves++;
        this._positionLeaf(el, this.counts.leaves - 1, Math.max(this.counts.leaves, 16), isPerimeter);

        this.container.appendChild(el);

        if (animated) {
            requestAnimationFrame(() => el.classList.add('visible'));
        } else {
            el.classList.add('visible');
            el.style.animation = 'none';
            el.style.opacity = '1';
        }

        return el;
    },

    _updateCounts() {
        StateManager.set('gerberas', this.counts.gerberas);
        StateManager.set('tulips', this.counts.tulips);
        StateManager.set('leaves', this.counts.leaves);
    },

    /**
     * Construye el ramo de forma progresiva intercalando armónicamente
     */
    buildProgressively(gerberaCount, tulipCount, leafCount, onComplete) {
        this.clear();

        // 1. Crear tallos
        this._addStems(22);

        // 2. Crear hojas perimetrales (enmarcan la silueta exterior)
        const perimeterLeaves = Math.floor(leafCount * 0.6);
        const innerLeaves = leafCount - perimeterLeaves;

        for (let i = 0; i < perimeterLeaves; i++) {
            setTimeout(() => this.addLeaf(true, true), 400 + i * 80);
        }

        // 3. Crear secuencia mixta de Gerberas y Tulipanes (intercaladas naturalmente)
        const flowerList = [];
        let g = 0, t = 0;
        while (g < gerberaCount || t < tulipCount) {
            if (g < gerberaCount && (t >= tulipCount || Math.random() > 0.5)) {
                flowerList.push('gerbera');
                g++;
            } else if (t < tulipCount) {
                flowerList.push('tulip');
                t++;
            }
        }

        const flowerStart = 900;
        const stepDelay = Math.max(90, (CONFIG.BUILD_DURATION - flowerStart - 600) / flowerList.length);

        flowerList.forEach((type, idx) => {
            setTimeout(() => {
                this.addFlower(type, true);
                // Intercalar hojas internas
                if (idx % 3 === 0 && innerLeaves > 0) {
                    this.addLeaf(false, true);
                }
            }, flowerStart + idx * stepDelay);
        });

        // 4. Mostrar el lazo al final
        const ribbonTime = flowerStart + flowerList.length * stepDelay + 200;
        setTimeout(() => this._showRibbon(), ribbonTime);

        // 5. Callback de finalización
        const totalTime = ribbonTime + 600;
        if (onComplete) {
            setTimeout(onComplete, totalTime);
        }
    },

    /**
     * Reconstruye el ramo instantáneamente al recargar
     */
    buildInstant(gerberaCount, tulipCount, leafCount) {
        this.clear();
        this._addStems(22);

        const perimeterLeaves = Math.floor(leafCount * 0.6);
        const innerLeaves = leafCount - perimeterLeaves;

        for (let i = 0; i < perimeterLeaves; i++) {
            this.addLeaf(true, false);
        }

        const flowerList = [];
        let g = 0, t = 0;
        while (g < gerberaCount || t < tulipCount) {
            if (g < gerberaCount && (t >= tulipCount || Math.random() > 0.5)) {
                flowerList.push('gerbera');
                g++;
            } else if (t < tulipCount) {
                flowerList.push('tulip');
                t++;
            }
        }

        flowerList.forEach((type, idx) => {
            this.addFlower(type, false);
            if (idx % 3 === 0 && innerLeaves > 0) {
                this.addLeaf(false, false);
            }
        });

        this._showRibbon();
    },

    clear() {
        if (this.container) {
            const flowers = this.container.querySelectorAll('.flower, .leaf');
            flowers.forEach(f => f.remove());
        }
        if (this.stemGroup) this.stemGroup.innerHTML = '';
        if (this.ribbon) this.ribbon.classList.remove('visible');
        this.counts = { gerberas: 0, tulips: 0, leaves: 0 };
    },
};

// ═══════════════════════════════════════════════════════════
// 8. WIND CONTROLLER — Activa y desactiva la brisa
// ═══════════════════════════════════════════════════════════
const WindController = {
    btn: null,
    isOn: false,

    init() {
        this.btn = document.getElementById('wind-btn');
        if (!this.btn) return;
        this.btn.addEventListener('click', () => this.toggle());
    },

    toggle() {
        if (this.isOn) this.turnOff();
        else this.turnOn(true);
    },

    turnOn(save = true) {
        this.isOn = true;
        this.btn.textContent = 'Viento: ON 🌬️';
        this.btn.classList.add('active');

        const scene = document.getElementById('bouquet-scene');
        if (scene) {
            scene.classList.remove('wind-stopping');
            scene.classList.add('wind-active');
        }

        if (save) StateManager.set('windOn', true);
    },

    turnOff() {
        this.isOn = false;
        this.btn.textContent = 'Viento: OFF';
        this.btn.classList.remove('active');

        const scene = document.getElementById('bouquet-scene');
        if (scene) {
            scene.classList.add('wind-stopping');
            scene.classList.remove('wind-active');

            setTimeout(() => {
                scene.classList.remove('wind-stopping');
            }, 1300);
        }

        StateManager.set('windOn', false);
    },

    show() {
        if (this.btn) this.btn.classList.add('visible');
    },
};

// ═══════════════════════════════════════════════════════════
// 9. PHOTO GALLERY — Polaroids
// ═══════════════════════════════════════════════════════════
const PhotoGallery = {
    layer: null,

    init() {
        this.layer = document.querySelector('.photos-layer');
    },

    show() {
        if (!this.layer) return;
        this.layer.innerHTML = '';

        CONFIG.PHOTOS.forEach((src, i) => {
            const polaroid = document.createElement('div');
            polaroid.classList.add('polaroid');

            const img = document.createElement('img');
            img.src = src;
            img.alt = `Foto ${i + 1}`;
            img.loading = 'lazy';

            img.onerror = () => {
                polaroid.style.display = 'none';
            };

            polaroid.appendChild(img);
            this.layer.appendChild(polaroid);

            setTimeout(() => polaroid.classList.add('visible'), 400 + i * 300);
        });
    },
};

// ═══════════════════════════════════════════════════════════
// 10. AUDIO CONTROLLER — Música o sintetizador Web Audio
// ═══════════════════════════════════════════════════════════
const AudioController = {
    audio: null,
    btn: null,
    isPlaying: false,
    synthTimer: null,
    audioCtx: null,

    init() {
        this.btn = document.getElementById('music-btn');
        if (!this.btn) return;

        this.audio = new Audio(CONFIG.AUDIO_FILE);
        this.audio.loop = true;
        this.audio.volume = 0.45;

        this.btn.addEventListener('click', () => this.toggle());

        // Si el archivo falla, activar sintetizador romántico suave
        this.audio.addEventListener('error', () => {
            this.audio = null; // fallback a Web Audio API
        });
    },

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    },

    play() {
        this.isPlaying = true;
        this.btn.textContent = '♪ Pausar';
        this.btn.classList.add('active');

        if (this.audio) {
            this.audio.play().catch(() => {
                this._playSynthMusic();
            });
        } else {
            this._playSynthMusic();
        }
    },

    pause() {
        this.isPlaying = false;
        this.btn.textContent = '♪ Música';
        this.btn.classList.remove('active');

        if (this.audio) {
            this.audio.pause();
        }
        if (this.synthTimer) {
            clearInterval(this.synthTimer);
            this.synthTimer = null;
        }
    },

    _playSynthMusic() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!this.audioCtx) this.audioCtx = new AudioContext();
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

            // Melodía romántica en pentatónica mayor (cálida, suave como caja de música)
            const notes = [261.63, 329.63, 392.00, 440.00, 523.25, 659.25, 783.99, 880.00];
            const melody = [0, 2, 4, 3, 2, 4, 6, 5, 4, 2, 1, 0];
            let step = 0;

            const playNote = (freq) => {
                if (!this.isPlaying) return;
                const osc = this.audioCtx.createOscillator();
                const gain = this.audioCtx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

                gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + 1.8);

                osc.connect(gain);
                gain.connect(this.audioCtx.destination);

                osc.start();
                osc.stop(this.audioCtx.currentTime + 1.9);
            };

            playNote(notes[melody[0]]);
            this.synthTimer = setInterval(() => {
                if (!this.isPlaying) return;
                step = (step + 1) % melody.length;
                playNote(notes[melody[step]]);
            }, 600);

        } catch (e) {
            console.warn('Web Audio playback error:', e);
        }
    },

    show() {
        if (this.btn) this.btn.classList.add('visible');
    },
};

// ═══════════════════════════════════════════════════════════
// 11. APP CONTROLLER
// ═══════════════════════════════════════════════════════════
const App = {
    introScreen:     null,
    bouquetScene:    null,
    rejectionScreen: null,
    controls:        null,

    init() {
        this.introScreen     = document.getElementById('intro-screen');
        this.bouquetScene    = document.getElementById('bouquet-scene');
        this.rejectionScreen = document.getElementById('rejection-screen');
        this.controls        = document.getElementById('controls');

        StateManager.load();
        ParticleSystem.init();
        NoteSystem.init();
        BouquetBuilder.init();
        WindController.init();
        PhotoGallery.init();
        AudioController.init();

        const debugBtn = document.getElementById('debug-btn');
        if (debugBtn) {
            if (CONFIG.DEBUG) debugBtn.classList.add('show');
            debugBtn.addEventListener('click', () => resetExperience());
        }

        // Clic en pantalla de rechazo reinicia
        if (this.rejectionScreen) {
            this.rejectionScreen.addEventListener('click', () => resetExperience());
        }

        this._bindControls();
        this._restoreState();
    },

    _bindControls() {
        // Botón intro
        document.getElementById('intro-btn')?.addEventListener('click', () => this._onIntroClick());

        // Botones de agregar flores
        document.getElementById('add-gerbera-btn')?.addEventListener('click', () => {
            BouquetBuilder.addFlower('gerbera', true);
        });

        document.getElementById('add-tulip-btn')?.addEventListener('click', () => {
            BouquetBuilder.addFlower('tulip', true);
        });

        document.getElementById('add-mixed-btn')?.addEventListener('click', () => {
            for (let i = 0; i < CONFIG.ADD_MIXED_COUNT; i++) {
                const type = Math.random() > 0.5 ? 'gerbera' : 'tulip';
                setTimeout(() => BouquetBuilder.addFlower(type, true), i * 160);
            }
        });

        document.getElementById('add-bulk-btn')?.addEventListener('click', () => {
            for (let i = 0; i < CONFIG.ADD_BULK_COUNT; i++) {
                const type = Math.random() > 0.45 ? 'gerbera' : 'tulip';
                setTimeout(() => BouquetBuilder.addFlower(type, true), i * 110);
            }
            for (let i = 0; i < 4; i++) {
                setTimeout(() => BouquetBuilder.addLeaf(false, true), i * 180 + 200);
            }
        });
    },

    _restoreState() {
        const state = StateManager.getState();

        switch (state) {
            case STATES.FIRST_REJECTED:
            case STATES.SECOND_REJECTED:
                this._showRejection();
                break;

            case STATES.BOUQUET:
                this._skipToBouquet();
                break;

            default:
                this._showIntro();
                break;
        }
    },

    _showIntro() {
        if (this.introScreen) {
            this.introScreen.classList.remove('hidden');
        }
    },

    _onIntroClick() {
        if (this.introScreen) {
            this.introScreen.classList.add('hidden');
        }
        setTimeout(() => {
            if (this.introScreen) this.introScreen.style.display = 'none';
            this._showNote1();
        }, 750);
    },

    // --- NOTA 1 ---
    _showNote1() {
        StateManager.setState(STATES.FIRST_NOTE);

        const html = `
            <p class="note-text">${this._nl2br(CONFIG.TEXTS.note1)}</p>
            <div class="note-buttons">
                <button class="btn-yes" id="note1-yes" aria-label="Aceptar obsequio">${CONFIG.TEXTS.note1Yes}</button>
                <button class="btn-no" id="note1-no" aria-label="Rechazar obsequio">${CONFIG.TEXTS.note1No}</button>
            </div>
        `;

        NoteSystem.show(html, () => {
            document.getElementById('note1-yes')?.addEventListener('click', () => {
                NoteSystem.exitUp(() => this._showNote2());
            });
            document.getElementById('note1-no')?.addEventListener('click', () => {
                StateManager.setState(STATES.FIRST_REJECTED);
                NoteSystem.exitFade(() => this._showRejection());
            });
        });
    },

    // --- NOTA 2 ---
    _showNote2() {
        StateManager.setState(STATES.SECOND_NOTE);

        const html = `
            <p class="note-text">${this._nl2br(CONFIG.TEXTS.note2)}</p>
            <div class="note-buttons">
                <button class="btn-yes" id="note2-yes" aria-label="Ver flores">${CONFIG.TEXTS.note2Yes}</button>
                <button class="btn-no" id="note2-no" aria-label="Rechazar">${CONFIG.TEXTS.note2No}</button>
            </div>
        `;

        setTimeout(() => {
            NoteSystem.show(html, () => {
                document.getElementById('note2-yes')?.addEventListener('click', () => {
                    NoteSystem.exitUp(() => this._showNote3());
                });
                document.getElementById('note2-no')?.addEventListener('click', () => {
                    StateManager.setState(STATES.SECOND_REJECTED);
                    NoteSystem.exitFade(() => this._showRejection());
                });
            });
        }, 250);
    },

    // --- NOTA 3 ---
    _showNote3() {
        StateManager.setState(STATES.FINAL_NOTE);

        const html = `
            <p class="note-text">${this._nl2br(CONFIG.TEXTS.note3)}</p>
            <div class="note-buttons">
                <button class="btn-next" id="note3-next" aria-label="Ver ramo">${CONFIG.TEXTS.note3Button}</button>
            </div>
        `;

        setTimeout(() => {
            NoteSystem.show(html, () => {
                document.getElementById('note3-next')?.addEventListener('click', () => {
                    NoteSystem.exitFade(() => this._startBouquet());
                });
            });
        }, 250);
    },

    // --- RECHAZO (SOLO IMAGEN) ---
    _showRejection() {
        if (this.introScreen) this.introScreen.style.display = 'none';
        NoteSystem.hide();
        ParticleSystem.clear();

        if (this.rejectionScreen) {
            this.rejectionScreen.classList.add('active');
        }
    },

    // --- CONSTRUCCIÓN DEL RAMO ---
    _startBouquet() {
        StateManager.setState(STATES.BOUQUET);

        if (this.bouquetScene) {
            this.bouquetScene.classList.add('active');
        }

        BouquetBuilder.buildProgressively(
            CONFIG.INITIAL_GERBERAS,
            CONFIG.INITIAL_TULIPS,
            CONFIG.INITIAL_LEAVES,
            () => {
                this._showBouquetUI();
            }
        );
    },

    _skipToBouquet() {
        if (this.introScreen) this.introScreen.style.display = 'none';

        if (this.bouquetScene) {
            this.bouquetScene.classList.add('active');
        }

        const gerberas = StateManager.get('gerberas') || CONFIG.INITIAL_GERBERAS;
        const tulips   = StateManager.get('tulips')    || CONFIG.INITIAL_TULIPS;
        const leaves   = StateManager.get('leaves')    || CONFIG.INITIAL_LEAVES;

        BouquetBuilder.buildInstant(gerberas, tulips, leaves);
        this._showBouquetUI();

        if (StateManager.get('windOn')) {
            WindController.turnOn(false);
        }
    },

    _showBouquetUI() {
        if (this.controls) this.controls.classList.add('visible');
        WindController.show();
        AudioController.show();
        PhotoGallery.show();
    },

    _nl2br(str) {
        return str.replace(/\n/g, '<br>');
    },
};

// ═══════════════════════════════════════════════════════════
// 12. REINICIO DE EXPERIENCIA
// ═══════════════════════════════════════════════════════════
function resetExperience() {
    StateManager.reset();
    window.location.reload();
}
window.resetExperience = resetExperience;

// ═══════════════════════════════════════════════════════════
// 13. SERVICE WORKER
// ═══════════════════════════════════════════════════════════
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW registered:', reg.scope))
            .catch(err => console.warn('SW registration failed:', err));
    });
}

// ═══════════════════════════════════════════════════════════
// 14. INICIALIZACIÓN
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
