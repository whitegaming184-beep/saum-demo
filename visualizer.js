/* ==========================================================================
   SAUN 3D VISUALIZER ENGINE (THREE.JS)
   Immersive, Animated, Glossy Procedural Architecture
   ========================================================================== */

let scene, camera, renderer, controls;
let animationId;
let activeFormMode = 'blueprint'; // 'blueprint' | 'exterior' | 'interior'

// Group containers
let houseGroup, terrainGroup, floraGroup, waterGroup, lightsGroup, customGroup;

// Configurations
let configData = null;
let rotationSpeed = 0.002;
let isRegening = false;

// Camera targets for smooth transitions
let targetCameraPos = new THREE.Vector3(15, 12, 20);
let targetLookAt = new THREE.Vector3(0, 2, 0);
let currentLookAt = new THREE.Vector3(0, 2, 0);

// Initialize visualizer
function initVisualizer(config) {
    configData = config;
    
    // 1. Setup Scene & Canvas
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#030712');
    
    // Add fog for atmospheric depth
    scene.fog = new THREE.FogExp2('#030712', 0.015);

    const container = document.getElementById('canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    // 2. Setup Camera
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(18, 14, 22);
    
    // 3. Setup WebGL Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    
    // Clear previous canvas
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Setup Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // Prevents camera going underground
    controls.minDistance = 3;
    controls.maxDistance = 60;
    controls.target.set(0, 2, 0);

    // 5. Initialize Groups
    terrainGroup = new THREE.Group();
    houseGroup = new THREE.Group();
    floraGroup = new THREE.Group();
    waterGroup = new THREE.Group();
    lightsGroup = new THREE.Group();
    customGroup = new THREE.Group();
    
    scene.add(terrainGroup);
    scene.add(houseGroup);
    scene.add(floraGroup);
    scene.add(waterGroup);
    scene.add(lightsGroup);
    scene.add(customGroup);

    // 6. Build the Scene
    buildEnvironment();
    buildLights();
    buildStructure();
    buildBiophilicElements();
    buildCustomElements();

    // Default to Blueprint Form (UI active button sets this)
    setVisualizerFormMode('blueprint');
    
    // 7. Event Listeners
    window.addEventListener('resize', onWindowResize);

    // 8. Start Render Loop
    animate();
    
    // Trigger entry scale-up animation
    triggerRegenAnimation();
}

// Stop and clean up visualizer
function stopVisualizer() {
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    window.removeEventListener('resize', onWindowResize);
    
    // Dispose of scene contents
    scene.traverse(object => {
        if (!object.isMesh) return;
        
        object.geometry.dispose();
        
        if (Array.isArray(object.material)) {
            object.material.forEach(mat => mat.dispose());
        } else {
            object.material.dispose();
        }
    });
    
    const container = document.getElementById('canvas-container');
    if (container) {
        container.innerHTML = '';
    }
    
    scene = null;
    camera = null;
    renderer = null;
    controls = null;
}

/* ==========================================================================
   PROCEDURAL SCENE BUILDERS
   ========================================================================== */

// --- 1. Build Environment / Geography Terrain ---
function buildEnvironment() {
    // Clear existing
    while(terrainGroup.children.length > 0) { 
        terrainGroup.remove(terrainGroup.children[0]); 
    }
    
    const geo = configData.geography;
    
    // Base Ground Geometry
    const groundGeo = new THREE.PlaneGeometry(100, 100, 32, 32);
    // Displace vertices to create geographic canvas
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        
        // Exclude central footprint from hills
        const distFromCenter = Math.sqrt(vx*vx + vy*vy);
        if (distFromCenter > 10) {
            let height = 0;
            if (geo === 'Coastal Cliffside') {
                // Ocean drop-off
                if (vx > 5) {
                    height = -8 + Math.sin(vy * 0.2) * 1.5;
                } else if (vx < -5) {
                    height = 3 + Math.cos(vy * 0.1) * 2;
                } else {
                    height = THREE.MathUtils.lerp(3, -8, (vx + 5) / 10);
                }
            } else if (geo === 'Deep Forest Canopy') {
                height = (Math.sin(vx * 0.15) * Math.cos(vy * 0.15)) * 3;
            } else if (geo === 'Arid Desert Oasis') {
                height = (Math.sin(vx * 0.08) + Math.cos(vy * 0.08)) * 1.8;
            } else if (geo === 'Urban Horizon') {
                // Flat concrete rooftop deck
                height = 0;
            }
            pos.setZ(i, height);
        }
    }
    groundGeo.computeVertexNormals();

    // Material Styling depending on Geography
    let groundMat;
    
    if (geo === 'Urban Horizon') {
        // High-tech skyscraper rooftop
        groundMat = new THREE.MeshStandardMaterial({
            color: '#111827',
            roughness: 0.8,
            metalness: 0.2
        });
        
        // Add roof details (parapets/borders)
        const borderGeo = new THREE.BoxGeometry(24, 0.4, 24);
        const borderMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.7 });
        const border = new THREE.Mesh(borderGeo, borderMat);
        border.position.y = -0.1;
        terrainGroup.add(border);

        // Render mini background glowing skyscrapers
        for (let i = 0; i < 25; i++) {
            const sizeX = 4 + Math.random() * 6;
            const sizeY = 20 + Math.random() * 50;
            const sizeZ = 4 + Math.random() * 6;
            const bGeo = new THREE.BoxGeometry(sizeX, sizeY, sizeZ);
            const bMat = new THREE.MeshStandardMaterial({
                color: '#0f172a',
                roughness: 0.9,
                metalness: 0.1
            });
            const building = new THREE.Mesh(bGeo, bMat);
            
            // Circular scattering at distance
            const angle = Math.random() * Math.PI * 2;
            const radius = 45 + Math.random() * 30;
            building.position.set(Math.cos(angle) * radius, sizeY / 2 - 15, Math.sin(angle) * radius);
            terrainGroup.add(building);

            // Add windows/emissive lights on buildings
            const winCount = 8;
            const winGroup = new THREE.Group();
            const wGeo = new THREE.PlaneGeometry(0.5, 0.5);
            const wMat = new THREE.MeshBasicMaterial({
                color: Math.random() > 0.5 ? '#00f5d4' : '#f59e0b',
                transparent: true,
                opacity: 0.4
            });
            for(let j=0; j<winCount; j++){
                const w = new THREE.Mesh(wGeo, wMat);
                w.position.set(0.1, (Math.random()-0.5)*sizeY*0.6, (j-winCount/2)*1.5);
                w.rotation.y = Math.PI/2;
                winGroup.add(w);
            }
            winGroup.position.copy(building.position);
            winGroup.position.x += sizeX/2 + 0.05;
            terrainGroup.add(winGroup);
        }
    } 
    else if (geo === 'Coastal Cliffside') {
        groundMat = new THREE.MeshStandardMaterial({
            color: '#2b2d2f', // Slate dark rock
            roughness: 0.9,
            flatShading: true
        });

        // Add Water Plane below
        const waterPlaneGeo = new THREE.PlaneGeometry(100, 100);
        const waterPlaneMat = new THREE.MeshStandardMaterial({
            color: '#0077b6',
            roughness: 0.15,
            metalness: 0.8,
            transparent: true,
            opacity: 0.75
        });
        const ocean = new THREE.Mesh(waterPlaneGeo, waterPlaneMat);
        ocean.rotation.x = -Math.PI / 2;
        ocean.position.y = -7.5;
        terrainGroup.add(ocean);
    } 
    else if (geo === 'Deep Forest Canopy') {
        groundMat = new THREE.MeshStandardMaterial({
            color: '#0f2a1d', // Forest moss green
            roughness: 0.95
        });

        // Add modular trees surrounding
        for (let i = 0; i < 30; i++) {
            const tree = createForestTree();
            const angle = Math.random() * Math.PI * 2;
            const radius = 13 + Math.random() * 20;
            const tx = Math.cos(angle) * radius;
            const tz = Math.sin(angle) * radius;
            
            // Get height from plane elevation logic
            let ty = (Math.sin(tx * 0.15) * Math.cos(tz * 0.15)) * 3 - 0.2;
            tree.position.set(tx, ty, tz);
            terrainGroup.add(tree);
        }
    } 
    else if (geo === 'Arid Desert Oasis') {
        groundMat = new THREE.MeshStandardMaterial({
            color: '#b58a52', // Warm Sand
            roughness: 0.85
        });

        // Add oasis water pool
        const poolGeo = new THREE.RingGeometry(0.1, 7, 32);
        const poolMat = new THREE.MeshStandardMaterial({
            color: '#00b4d8',
            roughness: 0.1,
            metalness: 0.9,
            transparent: true,
            opacity: 0.8
        });
        const oasis = new THREE.Mesh(poolGeo, poolMat);
        oasis.rotation.x = -Math.PI / 2;
        oasis.position.set(-8, 0.05, 8);
        terrainGroup.add(oasis);
        
        // Add desert rocks
        for(let i=0; i<8; i++){
            const rSize = 1 + Math.random()*2;
            const rGeo = new THREE.DodecahedronGeometry(rSize);
            const rMat = new THREE.MeshStandardMaterial({ color: '#7f5539', roughness: 0.9 });
            const rock = new THREE.Mesh(rGeo, rMat);
            const rAngle = Math.random()*Math.PI*2;
            const rRadius = 9 + Math.random()*6;
            rock.position.set(Math.cos(rAngle)*rRadius, rSize/2 - 0.2, Math.sin(rAngle)*rRadius);
            terrainGroup.add(rock);
        }
    }

    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    terrainGroup.add(ground);
}

// Tree helper function
function createForestTree() {
    const treeGroup = new THREE.Group();
    
    // Trunk
    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.25, 4, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3d2e', roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 2;
    treeGroup.add(trunk);

    // Leaves (Cones)
    const leavesMat = new THREE.MeshStandardMaterial({ color: '#133b26', roughness: 0.8 });
    for (let i = 0; i < 3; i++) {
        const cGeo = new THREE.ConeGeometry(1.2 - i*0.3, 2.5 - i*0.4, 8);
        const cone = new THREE.Mesh(cGeo, leavesMat);
        cone.position.y = 3.5 + i*1.2;
        treeGroup.add(cone);
    }
    
    // Scale randomization
    const s = 0.7 + Math.random() * 0.6;
    treeGroup.scale.set(s, s, s);
    return treeGroup;
}

// --- 2. Build Lighting Setup ---
function buildLights() {
    while(lightsGroup.children.length > 0) { 
        lightsGroup.remove(lightsGroup.children[0]); 
    }
    
    // Ambient Light
    const ambient = new THREE.AmbientLight(0xffffff, 0.2);
    lightsGroup.add(ambient);

    // Dynamic Main Directional Light (Sun/Moon)
    const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sunLight.position.set(15, 30, 15);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.bias = -0.001;
    lightsGroup.add(sunLight);
    
    // Accent Point Lights for Smart / Night Lights
    const lightConfig = configData.lighting;
    
    if (lightConfig === 'Circadian Rhythm') {
        // Soft warm overhead sun mimicking light
        sunLight.color.setHex(0xfff1e0);
        ambient.color.setHex(0xe0f2fe);
        ambient.intensity = 0.45;
    } 
    else if (lightConfig === 'Monochromatic Spotlight') {
        sunLight.intensity = 0.4;
        ambient.intensity = 0.15;
        
        // Add strong targeted architectural white spot lights
        for (let i = 0; i < 4; i++) {
            const spot = new THREE.SpotLight(0xffffff, 3.5, 20, Math.PI/6, 0.5, 1);
            const x = (i % 2 === 0 ? 1 : -1) * 8;
            const z = (i < 2 ? 1 : -1) * 8;
            spot.position.set(x, 12, z);
            spot.target.position.set(0, 1, 0);
            spot.castShadow = true;
            lightsGroup.add(spot);
            lightsGroup.add(spot.target);
        }
    } 
    else if (lightConfig === 'Cyberpunk Accents') {
        // Highly aesthetic magenta & cyan neon vibes
        scene.fog.color.set('#050010');
        renderer.setClearColor('#050010');
        
        ambient.color.set('#110825');
        ambient.intensity = 0.35;
        
        sunLight.intensity = 0.1; // Moon outline only
        sunLight.color.set('#3a0ca3');

        // Cyan accent light
        const p1 = new THREE.PointLight('#00f5d4', 3, 15);
        p1.position.set(-6, 3, -6);
        lightsGroup.add(p1);
        
        // Magenta accent light
        const p2 = new THREE.PointLight('#d946ef', 3, 15);
        p2.position.set(6, 3, 6);
        lightsGroup.add(p2);
    }
}

// --- 3. Build Architectural House Structure ---
function buildStructure() {
    while(houseGroup.children.length > 0) { 
        houseGroup.remove(houseGroup.children[0]); 
    }

    // Determine scale size multiplier
    let scaleMult = 1.0;
    if (configData.scale === 'Boutique Pod') scaleMult = 0.75;
    if (configData.scale === 'Landmark Mega-Structure') scaleMult = 1.4;

    const baseWidth = 8 * scaleMult;
    const baseHeight = 4.5 * scaleMult;
    const baseLength = 8 * scaleMult;

    // A. Geological Base Platform anchor
    const geoMatType = configData.geology;
    let baseMat;
    
    if (geoMatType === 'Volcanic Rock') {
        baseMat = new THREE.MeshStandardMaterial({
            color: '#1f2937',
            roughness: 0.9,
            metalness: 0.1
        });
    } else if (geoMatType === 'Polished Marble') {
        baseMat = new THREE.MeshStandardMaterial({
            color: '#ffffff',
            roughness: 0.1,
            metalness: 0.1
        });
    } else { // Organic Timber
        baseMat = new THREE.MeshStandardMaterial({
            color: '#854d0e',
            roughness: 0.6,
            metalness: 0.0
        });
    }

    // Platform Mesh
    const platformGeo = new THREE.BoxGeometry(baseWidth + 2, 0.6, baseLength + 2);
    const platform = new THREE.Mesh(platformGeo, baseMat);
    platform.position.y = 0.3; // Half height
    platform.receiveShadow = true;
    platform.castShadow = true;
    houseGroup.add(platform);

    // Columns/Posts
    const colMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8, roughness: 0.2 });
    const colGeo = new THREE.CylinderGeometry(0.12, 0.12, baseHeight);
    const columnsPos = [
        [-baseWidth/2, baseHeight/2 + 0.6, -baseLength/2],
        [baseWidth/2, baseHeight/2 + 0.6, -baseLength/2],
        [-baseWidth/2, baseHeight/2 + 0.6, baseLength/2],
        [baseWidth/2, baseHeight/2 + 0.6, baseLength/2]
    ];
    columnsPos.forEach(pos => {
        const col = new THREE.Mesh(colGeo, colMat);
        col.position.set(pos[0], pos[1], pos[2]);
        col.castShadow = true;
        houseGroup.add(col);
    });

    // B. Glass Geometry & Photonic Glass Material
    const glassType = configData.glassGeometry;
    const photConfig = configData.photonicControl;
    
    let glassMat;
    
    // Photonic control styles
    if (photConfig === 'Dynamic Smart-Glass') {
        glassMat = new THREE.MeshPhysicalMaterial({
            color: '#1e3a8a', // Ocean blue tinted
            transparent: true,
            opacity: 0.65,
            roughness: 0.1,
            metalness: 0.1,
            transmission: 0.6,
            ior: 1.5,
            side: THREE.DoubleSide
        });
    } else if (photConfig === 'Mirror Coating') {
        glassMat = new THREE.MeshStandardMaterial({
            color: '#94a3b8',
            roughness: 0.02,
            metalness: 0.95,
            side: THREE.DoubleSide
        });
    } else { // Maximum Optical Transparency
        glassMat = new THREE.MeshPhysicalMaterial({
            color: '#ffffff',
            transparent: true,
            opacity: 0.25,
            roughness: 0.01,
            transmission: 0.95,
            ior: 1.52,
            side: THREE.DoubleSide
        });
    }

    // Swappable glass geometry
    if (glassType === 'Floor-to-Ceiling') {
        // Monolithic flat glass cubes
        const wallGeoH = new THREE.PlaneGeometry(baseWidth, baseHeight);
        const wallGeoV = new THREE.PlaneGeometry(baseLength, baseHeight);

        // Front Wall
        const frontWall = new THREE.Mesh(wallGeoH, glassMat);
        frontWall.position.set(0, baseHeight/2 + 0.6, baseLength/2);
        houseGroup.add(frontWall);

        // Back Wall
        const backWall = new THREE.Mesh(wallGeoH, glassMat);
        backWall.position.set(0, baseHeight/2 + 0.6, -baseLength/2);
        houseGroup.add(backWall);

        // Left Wall
        const leftWall = new THREE.Mesh(wallGeoV, glassMat);
        leftWall.rotation.y = Math.PI/2;
        leftWall.position.set(-baseWidth/2, baseHeight/2 + 0.6, 0);
        houseGroup.add(leftWall);

        // Right Wall
        const rightWall = new THREE.Mesh(wallGeoV, glassMat);
        rightWall.rotation.y = Math.PI/2;
        rightWall.position.set(baseWidth/2, baseHeight/2 + 0.6, 0);
        houseGroup.add(rightWall);
    } 
    else if (glassType === 'Curved Shells') {
        // Curved dome/capsule shell
        const domeGeo = new THREE.SphereGeometry(baseWidth*0.7, 32, 16, 0, Math.PI*2, 0, Math.PI/2);
        const dome = new THREE.Mesh(domeGeo, glassMat);
        dome.position.y = 0.6;
        houseGroup.add(dome);
    } 
    else if (glassType === 'Angular Facets') {
        // Diamond crystalline intersections
        const cryGeo = new THREE.OctahedronGeometry(baseWidth*0.7, 1);
        cryGeo.scale(1.2, 0.8, 1.2);
        const crystal = new THREE.Mesh(cryGeo, glassMat);
        crystal.position.y = baseHeight/2 + 0.6;
        houseGroup.add(crystal);
    }

    // C. Roof Setup
    if (glassType !== 'Curved Shells') {
        const roofMat = new THREE.MeshStandardMaterial({
            color: '#0f172a',
            roughness: 0.5,
            metalness: 0.3
        });
        const roofGeo = new THREE.BoxGeometry(baseWidth + 1.2, 0.3, baseLength + 1.2);
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.position.y = baseHeight + 0.75;
        roof.castShadow = true;
        houseGroup.add(roof);

        // PV Solar Panel grid (Energy Harvesting)
        if (configData.energyHarvesting === 'Transparent Solar') {
            const solarGridGeo = new THREE.PlaneGeometry(baseWidth + 0.8, baseLength + 0.8);
            const solarGridMat = new THREE.MeshBasicMaterial({
                color: '#0284c7',
                wireframe: true,
                transparent: true,
                opacity: 0.4
            });
            const solar = new THREE.Mesh(solarGridGeo, solarGridMat);
            solar.rotation.x = -Math.PI/2;
            solar.position.y = baseHeight + 0.91;
            houseGroup.add(solar);
        }
    }
}

// --- 4. Build Biophilic Features ---
function buildBiophilicElements() {
    while(floraGroup.children.length > 0) { floraGroup.remove(floraGroup.children[0]); }
    while(waterGroup.children.length > 0) { waterGroup.remove(waterGroup.children[0]); }

    // A. Flora Setup
    const floraConfig = configData.floraDensity;
    let plantScale = 1.0;
    if (configData.scale === 'Boutique Pod') plantScale = 0.7;

    if (floraConfig === 'Minimalist Accents') {
        // Place two sleek potted planters
        const potGeo = new THREE.CylinderGeometry(0.4, 0.3, 0.8, 12);
        const potMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
        
        const pot1 = new THREE.Mesh(potGeo, potMat);
        pot1.position.set(-2, 1, 2);
        
        // Green leafy sphere
        const leafGeo = new THREE.SphereGeometry(0.55, 8, 8);
        const leafMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.9 });
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.y = 0.6;
        pot1.add(leaf);
        
        const pot2 = pot1.clone();
        pot2.position.set(2, 1, -2);
        
        floraGroup.add(pot1);
        floraGroup.add(pot2);
    } 
    else if (floraConfig === 'Vertical Integration') {
        // Living walls on internal panel
        const wallGeo = new THREE.BoxGeometry(0.2, 3.5, 4);
        const wallMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 });
        const greenWall = new THREE.Mesh(wallGeo, wallMat);
        greenWall.position.set(0, 2.3, 0);
        
        // Add random green foliage blobs on the wall
        for (let i = 0; i < 40; i++) {
            const blobGeo = new THREE.SphereGeometry(0.2 + Math.random()*0.15, 6, 6);
            const blobMat = new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? '#15803d' : '#166534', roughness: 0.95 });
            const blob = new THREE.Mesh(blobGeo, blobMat);
            blob.position.set(
                (Math.random()-0.5)*0.15,
                (Math.random()-0.5)*3.2,
                (Math.random()-0.5)*3.8
            );
            greenWall.add(blob);
        }
        floraGroup.add(greenWall);
    } 
    else if (floraConfig === 'Total Immersion') {
        // Atriums/Micro forest inside base
        // Center planter bed
        const bedGeo = new THREE.BoxGeometry(3.5, 0.2, 3.5);
        const bedMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.7 });
        const bed = new THREE.Mesh(bedGeo, bedMat);
        bed.position.set(0, 0.65, 0);
        floraGroup.add(bed);

        // Procedural trees in center
        for(let i=0; i<3; i++){
            const miniTree = new THREE.Group();
            const trunkGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.8, 8);
            const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3d2e' });
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.y = 1.4;
            miniTree.add(trunk);

            // Foliage sphere cluster
            const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 });
            for(let j=0; j<4; j++){
                const fGeo = new THREE.SphereGeometry(0.5, 8, 8);
                const f = new THREE.Mesh(fGeo, leafMat);
                f.position.set((Math.random()-0.5)*0.4, 2.6 + (Math.random()*0.4), (Math.random()-0.5)*0.4);
                miniTree.add(f);
            }
            miniTree.position.set((Math.random()-0.5)*1.8, 0.6, (Math.random()-0.5)*1.8);
            miniTree.scale.set(plantScale, plantScale, plantScale);
            floraGroup.add(miniTree);
        }
    }

    // B. Hydrology Setup
    const hydroConfig = configData.hydrological;
    
    if (hydroConfig === 'Rain Curtains') {
        // Fine lines hanging down
        const curtainGeo = new THREE.BufferGeometry();
        const positions = [];
        
        for (let i = 0; i < 40; i++) {
            const x = (Math.random() - 0.5) * 6;
            const z = 3.6; // In front facade
            positions.push(x, 4.2, z);
            positions.push(x, 0.65, z);
        }
        
        curtainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        const curtainMat = new THREE.LineBasicMaterial({
            color: '#a5f3fc',
            transparent: true,
            opacity: 0.4
        });
        const curtain = new THREE.LineSegments(curtainGeo, curtainMat);
        waterGroup.add(curtain);
    } 
    else if (hydroConfig === 'Reflection Pools') {
        // Flat glossy rectangle reflecting scene
        const poolGeo = new THREE.PlaneGeometry(6, 4);
        const poolMat = new THREE.MeshStandardMaterial({
            color: '#030712',
            roughness: 0.01,
            metalness: 0.9,
            transparent: true,
            opacity: 0.85
        });
        const pool = new THREE.Mesh(poolGeo, poolMat);
        pool.rotation.x = -Math.PI/2;
        pool.position.set(0, 0.62, 0); // Flat on deck
        waterGroup.add(pool);
    } 
    else if (hydroConfig === 'Cascading Waterfalls') {
        // Vertical blue glass panel flowing down
        const fallGeo = new THREE.PlaneGeometry(3, 3.6);
        const fallMat = new THREE.MeshStandardMaterial({
            color: '#67e8f9',
            roughness: 0.1,
            metalness: 0.1,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });
        const waterfall = new THREE.Mesh(fallGeo, fallMat);
        waterfall.position.set(0, 2.4, -3.8); // Behind wall
        waterGroup.add(waterfall);
    }
}

// --- 5. Build Custom User Elements (Based on custom detail search bar input) ---
function buildCustomElements() {
    while(customGroup.children.length > 0) { 
        customGroup.remove(customGroup.children[0]); 
    }

    const customList = configData.customSpecs || [];

    customList.forEach(specRaw => {
        const spec = specRaw.toLowerCase();
        
        // 1. Helipad custom element
        if (spec.includes('helipad') || spec.includes('heli')) {
            const padGroup = new THREE.Group();
            
            // Round flat deck on roof
            const deckGeo = new THREE.CylinderGeometry(2, 2.1, 0.1, 24);
            const deckMat = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.7 });
            const deck = new THREE.Mesh(deckGeo, deckMat);
            deck.receiveShadow = true;
            padGroup.add(deck);

            // Helipad lines ('H' indicator)
            const ringGeo = new THREE.RingGeometry(1.6, 1.8, 32);
            const ringMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI/2;
            ring.position.y = 0.06;
            padGroup.add(ring);
            
            // Generate simple 'H' letters
            const hLine1Geo = new THREE.BoxGeometry(0.3, 0.01, 1.6);
            const hLine1 = new THREE.Mesh(hLine1Geo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            hLine1.position.set(-0.5, 0.06, 0);
            padGroup.add(hLine1);

            const hLine2 = hLine1.clone();
            hLine2.position.set(0.5, 0.06, 0);
            padGroup.add(hLine2);

            const hCrossGeo = new THREE.BoxGeometry(1.0, 0.01, 0.3);
            const hCross = new THREE.Mesh(hCrossGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            hCross.position.set(0, 0.06, 0);
            padGroup.add(hCross);

            // Position atop roof (if roof exists, otherwise floating)
            let mult = configData.scale === 'Landmark Mega-Structure' ? 1.4 : (configData.scale === 'Boutique Pod' ? 0.75 : 1.0);
            let height = 4.5 * mult + 0.95;
            if (configData.glassGeometry === 'Curved Shells') {
                height = 8 * 0.7 * mult + 0.65;
            }

            padGroup.position.set(0, height, 0);
            customGroup.add(padGroup);
        }
        
        // 2. Submerged / Fireplace custom element
        if (spec.includes('fireplace') || spec.includes('fire')) {
            const fireGroup = new THREE.Group();
            
            // Stone chimney box
            const chimneyGeo = new THREE.BoxGeometry(1.2, 3, 1.2);
            const chimneyMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.9 });
            const chimney = new THREE.Mesh(chimneyGeo, chimneyMat);
            chimney.position.y = 1.5;
            fireGroup.add(chimney);

            // Glowing fire sphere
            const sphereGeo = new THREE.SphereGeometry(0.35, 12, 12);
            const fire = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: '#ff5a00' }));
            fire.position.set(0, 0.4, 0.61);
            fireGroup.add(fire);

            // Cozy light source
            const fireLight = new THREE.PointLight('#ff6a00', 3, 8);
            fireLight.position.set(0, 0.4, 0.7);
            fireGroup.add(fireLight);

            // Place inside house offset
            fireGroup.position.set(-2, 0.6, -1);
            customGroup.add(fireGroup);
        }
        
        // 3. Zen Garden custom element
        if (spec.includes('zen') || spec.includes('garden')) {
            const zenGroup = new THREE.Group();
            
            // Sand patch base
            const sandGeo = new THREE.BoxGeometry(3, 0.1, 3);
            const sandMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.95 });
            const sand = new THREE.Mesh(sandGeo, sandMat);
            sand.position.y = 0.65;
            zenGroup.add(sand);

            // Central stones
            const stoneGeo1 = new THREE.DodecahedronGeometry(0.3);
            const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 });
            const stone1 = new THREE.Mesh(stoneGeo1, stoneMat);
            stone1.position.set(-0.4, 0.8, 0.3);
            zenGroup.add(stone1);

            const stoneGeo2 = new THREE.DodecahedronGeometry(0.2);
            const stone2 = new THREE.Mesh(stoneGeo2, stoneMat);
            stone2.position.set(0.5, 0.75, -0.4);
            zenGroup.add(stone2);

            // Place inside deck layout
            zenGroup.position.set(2, 0, 2);
            customGroup.add(zenGroup);
        }
    });
}

/* ==========================================================================
   RENDER SWITCH & CAMERA CONTROLS
   ========================================================================== */

function setVisualizerFormMode(mode) {
    activeFormMode = mode;
    
    // Switch HUD overlay in DOM
    const bpOverlay = document.getElementById('blueprint-data-overlay');
    if (activeFormMode === 'blueprint') {
        bpOverlay.classList.add('active');
    } else {
        bpOverlay.classList.remove('active');
    }
    
    // Adjust camera targets based on viewing form
    let scaleMult = 1.0;
    if (configData) {
        if (configData.scale === 'Boutique Pod') scaleMult = 0.75;
        if (configData.scale === 'Landmark Mega-Structure') scaleMult = 1.4;
    }
    
    if (activeFormMode === 'blueprint') {
        // High, architectural flat blueprint view
        targetCameraPos.set(0, 22 * scaleMult, 12 * scaleMult);
        targetLookAt.set(0, 0, 0);
        rotationSpeed = 0.0; // Frozen rotation
    } 
    else if (activeFormMode === 'exterior') {
        // Cinematic angular exterior
        targetCameraPos.set(16 * scaleMult, 11 * scaleMult, 20 * scaleMult);
        targetLookAt.set(0, 2, 0);
        rotationSpeed = 0.0025; // Slow rotation
    } 
    else if (activeFormMode === 'interior') {
        // Macro view zoomed directly inside house bounds
        targetCameraPos.set(0.1, 1.8 * scaleMult, 1.2 * scaleMult);
        targetLookAt.set(0, 1.8 * scaleMult, -6 * scaleMult);
        rotationSpeed = 0.0;
    }

    // Traverse and apply materials according to view mode
    applyMaterialsForForm();
}

function applyMaterialsForForm() {
    scene.traverse(obj => {
        if (!obj.isMesh) return;
        
        // Cache original material
        if (!obj.userData.origMaterial) {
            obj.userData.origMaterial = obj.material;
        }
        
        // Exclude specific helper elements or background terrain windows from wireframing
        const isHelper = obj.parent && (obj.parent === terrainGroup && obj !== terrainGroup.children[0]);
        
        if (activeFormMode === 'blueprint') {
            if (isHelper) {
                obj.visible = false;
            } else {
                obj.visible = true;
                obj.material = new THREE.MeshBasicMaterial({
                    color: obj.parent === houseGroup ? '#00f5d4' : '#0369a1',
                    wireframe: true,
                    transparent: true,
                    opacity: obj.parent === houseGroup ? 0.7 : 0.25
                });
            }
        } 
        else {
            obj.visible = true;
            // Restore original solid/glossy material
            obj.material = obj.userData.origMaterial;
        }
    });
}

/* ==========================================================================
   ANIMATION & CONTROLS LOOP
   ========================================================================== */

function animate() {
    animationId = requestAnimationFrame(animate);
    
    // Smooth Camera Transition (Lerping)
    camera.position.lerp(targetCameraPos, 0.05);
    currentLookAt.lerp(targetLookAt, 0.05);
    controls.target.copy(currentLookAt);
    
    controls.update();

    // Auto rotate only on exterior mode
    if (activeFormMode === 'exterior') {
        scene.rotation.y += rotationSpeed;
    } else {
        scene.rotation.y = 0; // Lock rotation in blueprint/interior
    }

    // Rain drop / Hydrological animations
    waterGroup.children.forEach(waterMesh => {
        if (waterMesh instanceof THREE.LineSegments) {
            // Animate tension droplets (vibrate/glide)
            const posAttr = waterMesh.geometry.attributes.position;
            for (let i = 1; i < posAttr.count; i += 2) {
                let y = posAttr.getY(i);
                y -= 0.06; // Fall
                if (y < 0.65) y = 4.2; // Loop
                posAttr.setY(i, y);
            }
            posAttr.needsUpdate = true;
        }
    });

    // Animate custom fire light flutters
    customGroup.traverse(child => {
        if (child.isPointLight) {
            child.intensity = 2.5 + Math.sin(Date.now() * 0.015) * 0.6;
        }
    });

    // Technical Blueprint HUD updates
    if (activeFormMode === 'blueprint' && controls.target) {
        const bpX = document.getElementById('bp-x');
        const bpY = document.getElementById('bp-y');
        if (bpX && bpY) {
            bpX.textContent = controls.target.x.toFixed(2);
            bpY.textContent = controls.target.z.toFixed(2);
        }
        const bpGlass = document.getElementById('bp-glass');
        if (bpGlass && configData) {
            bpGlass.textContent = configData.glassGeometry.toUpperCase();
        }
    }

    renderer.render(scene, camera);
}

// Window resizing
function onWindowResize() {
    const container = document.getElementById('canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

// Trigger smooth construction regen animation (scaling parts)
function triggerRegenAnimation() {
    isRegening = true;
    
    // Scale down to zero initially
    houseGroup.scale.set(0.01, 0.01, 0.01);
    floraGroup.scale.set(0.01, 0.01, 0.01);
    waterGroup.scale.set(0.01, 0.01, 0.01);
    customGroup.scale.set(0.01, 0.01, 0.01);
    
    let scaleVal = 0.01;
    const interval = setInterval(() => {
        scaleVal += 0.05;
        if (scaleVal >= 1.0) {
            scaleVal = 1.0;
            clearInterval(interval);
            isRegening = false;
        }
        houseGroup.scale.set(scaleVal, scaleVal, scaleVal);
        floraGroup.scale.set(scaleVal, scaleVal, scaleVal);
        waterGroup.scale.set(scaleVal, scaleVal, scaleVal);
        customGroup.scale.set(scaleVal, scaleVal, scaleVal);
    }, 15);
}

// Capture WebGL screenshot & trigger download
function captureCanvasScreenshot() {
    if (!renderer || !scene || !camera) return;
    
    // Make sure we render right before capture
    renderer.render(scene, camera);
    
    const dataURL = renderer.domElement.toDataURL('image/png');
    
    const link = document.createElement('a');
    link.download = `saun-architecture-${configData ? configData.scale.replace(/\s+/g, '-').toLowerCase() : 'model'}.png`;
    link.href = dataURL;
    link.click();
}
