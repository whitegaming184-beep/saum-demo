/* ==========================================================================
   SAUN APPLICATION LOGIC - WIZARD & CONFIG STATE MANAGEMENT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State ---
    const configState = {
        typology: 'Private Sanctuary',
        geography: 'Urban Horizon',
        scale: 'Boutique Pod', // Will map to normalized values
        glassGeometry: 'Floor-to-Ceiling',
        photonicControl: 'Dynamic Smart-Glass',
        energyHarvesting: 'Transparent Solar',
        floraDensity: 'Minimalist Accents',
        hydrological: 'Rain Curtains',
        geology: 'Volcanic Rock',
        atmosphere: 'Micro-Climate Zones',
        lighting: 'Circadian Rhythm',
        interface: 'Invisible Gesture',
        customSpecs: []
    };

    let currentPhase = 1;
    const totalPhases = 4;

    // --- DOM Elements ---
    const configuratorScreen = document.getElementById('configurator-screen');
    const visualizerScreen = document.getElementById('visualizer-screen');
    
    const phaseGroups = document.querySelectorAll('.phase-group');
    const sidebarSteps = document.querySelectorAll('.phase-step');
    const phaseHeading = document.querySelector('.phase-heading');
    const phaseSubheading = document.querySelector('.phase-subheading');
    
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const buildBtn = document.getElementById('build-btn');
    
    // Custom spec elements
    const customSpecsInput = document.getElementById('custom-specs-input');
    const addSpecBtn = document.getElementById('add-spec-btn');
    const customSpecsTagsContainer = document.getElementById('custom-specs-tags');
    
    // Loader elements
    const buildLoader = document.getElementById('build-loader');
    const loaderStatus = buildLoader.querySelector('.loader-status');
    const loaderProgress = buildLoader.querySelector('.loader-progress');
    
    // HUD / Visualizer elements
    const configureBackBtn = document.getElementById('configure-back-btn');
    const hudSpecsList = document.getElementById('hud-specs-list');
    const hudCustomSpecsSection = document.getElementById('hud-custom-specs-section');
    const hudCustomSpecsList = document.getElementById('hud-custom-specs-list');
    const regenBtn = document.getElementById('regen-btn');
    const screenshotBtn = document.getElementById('screenshot-btn');
    
    // Three.js form toggle buttons
    const formToggleBtns = document.querySelectorAll('.form-toggle-btn');

    // Phase Title & Description mapping
    const phaseMetaData = {
        1: {
            title: "Phase 1: Environment & Scope",
            desc: "Setting the baseline geography, typology, and spatial footprint."
        },
        2: {
            title: "Phase 2: Structural Glass & Engineering",
            desc: "Configuring custom high-tech structural glazing and solar energy harvesting."
        },
        3: {
            title: "Phase 3: Biophilic Integration",
            desc: "Fleshing out the organic elements, flora, water features, and rock materials."
        },
        4: {
            title: "Phase 4: Automation & Atmosphere",
            desc: "Finishing the smart systems: climate, artificial lights, and holographic command hubs."
        }
    };

    // --- Configurator Option Buttons Handler ---
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const key = this.getAttribute('data-key');
            const value = this.getAttribute('data-value');
            
            // Update state
            configState[key] = value;
            
            // Toggle visual classes among sibling options in the same card
            const card = this.closest('.question-card');
            card.querySelectorAll('.option-btn').forEach(sib => sib.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // --- Custom Details Input Bar ---
    function addCustomSpec() {
        const text = customSpecsInput.value.trim();
        if (text === '') return;
        
        // Prevent duplicate tags
        if (configState.customSpecs.includes(text)) {
            customSpecsInput.value = '';
            return;
        }

        // Add to state
        configState.customSpecs.push(text);
        
        // Create tag DOM element
        const tag = document.createElement('div');
        tag.className = 'spec-tag';
        tag.innerHTML = `
            <span>${text}</span>
            <i class="fa-solid fa-xmark tag-close-btn"></i>
        `;
        
        // Remove tag handler
        tag.querySelector('.tag-close-btn').addEventListener('click', () => {
            configState.customSpecs = configState.customSpecs.filter(item => item !== text);
            tag.remove();
        });
        
        customSpecsTagsContainer.appendChild(tag);
        customSpecsInput.value = '';
    }

    addSpecBtn.addEventListener('click', addCustomSpec);
    customSpecsInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addCustomSpec();
        }
    });

    // --- Wizard Phase Transitions ---
    function updateWizardUI() {
        // Show/hide phase question groups
        phaseGroups.forEach(group => {
            group.classList.remove('active');
        });
        const currentGroup = document.getElementById(`phase-group-${currentPhase}`);
        currentGroup.classList.add('active');

        // Update sidebar steps indicator
        sidebarSteps.forEach(step => {
            const phaseNum = parseInt(step.getAttribute('data-phase'));
            step.classList.remove('active');
            if (phaseNum === currentPhase) {
                step.classList.add('active');
            } else if (phaseNum < currentPhase) {
                step.classList.add('completed');
            } else {
                step.classList.remove('completed');
            }
        });

        // Update headers
        phaseHeading.textContent = phaseMetaData[currentPhase].title;
        phaseSubheading.textContent = phaseMetaData[currentPhase].desc;

        // Navigation button logic
        if (currentPhase === 1) {
            prevBtn.classList.add('disabled');
            prevBtn.disabled = true;
        } else {
            prevBtn.classList.remove('disabled');
            prevBtn.disabled = false;
        }

        if (currentPhase === totalPhases) {
            nextBtn.classList.add('hide');
            buildBtn.classList.remove('hide');
        } else {
            nextBtn.classList.remove('hide');
            buildBtn.classList.add('hide');
        }
        
        // Scroll wizard-main to top
        document.querySelector('.wizard-main').scrollTop = 0;
    }

    nextBtn.addEventListener('click', () => {
        if (currentPhase < totalPhases) {
            currentPhase++;
            updateWizardUI();
        }
    });

    prevBtn.addEventListener('click', () => {
        if (currentPhase > 1) {
            currentPhase--;
            updateWizardUI();
        }
    });

    sidebarSteps.forEach(step => {
        step.addEventListener('click', function() {
            const phaseNum = parseInt(this.getAttribute('data-phase'));
            currentPhase = phaseNum;
            updateWizardUI();
        });
    });

    // --- Build Structure Trigger ---
    buildBtn.addEventListener('click', () => {
        // Trigger Loading Screen simulation
        buildLoader.classList.remove('hide');
        
        const loadingSteps = [
            { pct: 0, text: "Synthesizing Structural Blueprints..." },
            { pct: 20, text: "Analysing Geographic Topography..." },
            { pct: 40, text: "Extruding High-Tech Glass Panels..." },
            { pct: 60, text: "Injecting Biophilic Plant Ecosystems..." },
            { pct: 80, text: "Configuring Smart Atmospheric Control..." },
            { pct: 100, text: "Initialising 3D WebGL Canvas..." }
        ];
        
        let currentStep = 0;
        
        const loadInterval = setInterval(() => {
            if (currentStep < loadingSteps.length) {
                const step = loadingSteps[currentStep];
                loaderStatus.textContent = step.text;
                loaderProgress.style.width = `${step.pct}%`;
                currentStep++;
            } else {
                clearInterval(loadInterval);
                
                // Done loading! Show visualizer screen
                buildLoader.classList.add('hide');
                configuratorScreen.classList.remove('active');
                visualizerScreen.classList.add('active');
                
                // Initialize/Render the 3D visualizer
                initVisualizer(configState);
                
                // Sync options in the HUD panels
                syncHudSpecs();
            }
        }, 400);
    });

    // --- HUD Syncing ---
    function syncHudSpecs() {
        // Clear list
        hudSpecsList.innerHTML = '';
        
        // Core Specs
        const specsToRender = [
            { label: 'Typology', val: configState.typology },
            { label: 'Geography', val: configState.geography },
            { label: 'Glass Geometry', val: configState.glassGeometry },
            { label: 'Photonic Control', val: configState.photonicControl },
            { label: 'Flora Density', val: configState.floraDensity },
            { label: 'Hydrological', val: configState.hydrological },
            { label: 'Geology', val: configState.geology },
            { label: 'Lighting Mode', val: configState.lighting }
        ];
        
        specsToRender.forEach(item => {
            const el = document.createElement('div');
            el.className = 'spec-item';
            el.innerHTML = `
                <span class="spec-lbl">${item.label}</span>
                <span class="spec-val">${item.val}</span>
            `;
            hudSpecsList.appendChild(el);
        });
        
        // Custom Specs Section
        if (configState.customSpecs.length > 0) {
            hudCustomSpecsSection.style.display = 'block';
            hudCustomSpecsList.innerHTML = '';
            configState.customSpecs.forEach(spec => {
                const li = document.createElement('li');
                li.textContent = spec;
                hudCustomSpecsList.appendChild(li);
            });
        } else {
            hudCustomSpecsSection.style.display = 'none';
        }
    }

    // --- Back to Configurator ---
    configureBackBtn.addEventListener('click', () => {
        // Destroy Three.js context / stop loop
        stopVisualizer();
        
        // Transition screens
        visualizerScreen.classList.remove('active');
        configuratorScreen.classList.add('active');
    });

    // --- 3D Scene Controls HUD Connectors ---
    formToggleBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const formMode = this.getAttribute('data-form');
            
            formToggleBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Call visualizer function
            setVisualizerFormMode(formMode);
        });
    });

    regenBtn.addEventListener('click', () => {
        // Trigger regen animation
        triggerRegenAnimation();
    });

    screenshotBtn.addEventListener('click', () => {
        // Capture canvas screen
        captureCanvasScreenshot();
    });

    // Initial setup calls
    updateWizardUI();
});
