// Variables globales
let isPlaying = false;
let currentChannelIndex = 0;
let currentAudio = null;
let sidebarOpen = false;
let visualizerData = {
    temperature: 16.2,
    pressure: 1013.2,
    humidity: 78,
    windSpeed: 12.4,
    time: Date.now()
};

// Variables del sintetizador armónico
let harmonyContext = null;
let harmonyOscillators = [];
let harmonyGains = [];
let harmonyFilters = [];
let harmonyMasterGain = null;
let harmonyActive = false;

// FUNCIÓN ESPECÍFICA PARA ACTUALIZAR RELOJES
function updateClocks() {
    const homeClockElement = document.getElementById('homeClock');
    const sidebarClockElement = document.getElementById('sidebarClock');
    const liveClockElement = document.getElementById('liveClock');
    const liveTimeElement = document.getElementById('liveTime2');
    
    try {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timeString = `${hours}:${minutes}:${seconds}`;
        
        if (homeClockElement) {
            homeClockElement.textContent = timeString;
            homeClockElement.style.display = 'inline-block';
            homeClockElement.style.visibility = 'visible';
        }
        
        if (sidebarClockElement) {
            sidebarClockElement.textContent = timeString;
        }
        
        if (liveClockElement) {
            liveClockElement.textContent = timeString;
        }
        
        if (liveTimeElement) {
            liveTimeElement.textContent = timeString;
        }
        
    } catch (error) {
        console.error('Error actualizando relojes:', error);
    }
}

// FUNCIÓN AUXILIAR PARA MAPEAR VALORES
function mapValue(value, inMin, inMax, outMin, outMax) {
    const clamped = Math.max(inMin, Math.min(inMax, value));
    return (clamped - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
}

// INICIALIZAR CONTEXTO ARMÓNICO
function initHarmonyContext() {
    console.log('🎵 Inicializando contexto armónico...');
    
    if (!harmonyContext) {
        try {
            harmonyContext = new (window.AudioContext || window.webkitAudioContext)();
            
            harmonyMasterGain = harmonyContext.createGain();
            harmonyMasterGain.gain.setValueAtTime(0.3, harmonyContext.currentTime);
            harmonyMasterGain.connect(harmonyContext.destination);
            
            for (let i = 0; i < 4; i++) {
                harmonyOscillators[i] = null;
                harmonyGains[i] = harmonyContext.createGain();
                harmonyFilters[i] = harmonyContext.createBiquadFilter();
                
                harmonyGains[i].gain.setValueAtTime(0, harmonyContext.currentTime);
                harmonyFilters[i].type = 'lowpass';
                harmonyFilters[i].frequency.setValueAtTime(800, harmonyContext.currentTime);
                
                harmonyGains[i].connect(harmonyFilters[i]);
                harmonyFilters[i].connect(harmonyMasterGain);
            }
            
            console.log('✅ Contexto Armónico inicializado correctamente');
        } catch (error) {
            console.error('❌ Error inicializando Contexto Armónico:', error);
        }
    }
}

// MAPEAR DATOS A ARMONÍAS MUSICALES
function mapDataToHarmony() {
    const temp = visualizerData.temperature;
    const pressure = visualizerData.pressure;
    const humidity = visualizerData.humidity;
    const wind = visualizerData.windSpeed;
    
    // Frecuencia fundamental basada en temperatura (80-120 Hz)
    const fundamentalFreq = mapValue(temp, 5, 35, 80, 120);
    
    const frequencies = {
        fundamental: fundamentalFreq,
        fifth: fundamentalFreq * 1.5,    // Quinta perfecta
        octave: fundamentalFreq * 2.0,   // Octava
        third: fundamentalFreq * 1.26    // Tercera mayor
    };
    
    updateHarmonyDisplays(frequencies, temp, pressure, humidity, wind);
    return frequencies;
}

// ACTUALIZAR DISPLAYS VISUALES
function updateHarmonyDisplays(frequencies, temp, pressure, humidity, wind) {
    // Actualizar frecuencias
    const displays = [
        { id: 'freq0Display', value: frequencies.fundamental },
        { id: 'freq1Display', value: frequencies.fifth },
        { id: 'freq2Display', value: frequencies.octave },
        { id: 'freq3Display', value: frequencies.third }
    ];
    
    displays.forEach(item => {
        const el = document.getElementById(item.id);
        if (el) el.textContent = `${item.value.toFixed(1)} Hz`;
    });
    
    // Actualizar valores de perillas
    const valueElements = [
        { id: 'temp0Value', value: `${temp}°` },
        { id: 'pres1Value', value: `${pressure.toFixed(0)}` },
        { id: 'humi2Value', value: `${humidity}%` },
        { id: 'wind3Value', value: `${wind.toFixed(1)}` }
    ];
    
    valueElements.forEach(item => {
        const el = document.getElementById(item.id);
        if (el) el.textContent = item.value;
    });
    
    // Actualizar stream en vivo
    const streamElements = [
        { id: 'liveTemp2', value: `${temp}°C` },
        { id: 'livePres2', value: `${pressure.toFixed(1)} hPa` },
        { id: 'liveHumi2', value: `${humidity}%` },
        { id: 'liveWind2', value: `${wind.toFixed(1)} km/h` }
    ];
    
    streamElements.forEach(item => {
        const el = document.getElementById(item.id);
        if (el) el.textContent = item.value;
    });
    
    updateKnobRotations(temp, pressure, humidity, wind);
}

// ACTUALIZAR ROTACIÓN DE PERILLAS
function updateKnobRotations(temp, pressure, humidity, wind) {
    const knobData = [
        { id: 'knob0', value: temp, min: 5, max: 35 },
        { id: 'knob1', value: pressure, min: 990, max: 1030 },
        { id: 'knob2', value: humidity, min: 30, max: 100 },
        { id: 'knob3', value: wind, min: 0, max: 50 }
    ];
    
    knobData.forEach(knob => {
        const el = document.getElementById(knob.id);
        if (el) {
            const rotation = mapValue(knob.value, knob.min, knob.max, -135, 135);
            const indicator = el.querySelector('.knob-indicator');
            if (indicator) {
                indicator.style.transform = `translateX(-50%) rotate(${rotation}deg)`;
            }
        }
    });
}

// ACTUALIZAR FILL VISUAL DEL FADER
function updateFaderFill(index, value) {
    const fill = document.getElementById(`fill${index}`);
    if (fill) fill.style.height = value + '%';
}

// SET VOLUMEN DE OSCILADOR VÍA FADER
function setOscVolume(index, value) {
    updateFaderFill(index, value);
    if (!harmonyContext) initHarmonyContext();
    if (harmonyContext.state === 'suspended') harmonyContext.resume();

    const vol = (value / 100) * 0.35;
    const channel = document.getElementById(`channel${index}`);

    if (value > 0 && !harmonyOscillators[index]) {
        // Arrancar oscilador si no estaba corriendo
        const frequencies = mapDataToHarmony();
        const freqArray = [frequencies.fundamental, frequencies.fifth, frequencies.octave, frequencies.third];

        harmonyOscillators[index] = harmonyContext.createOscillator();
        harmonyOscillators[index].type = 'sine';
        harmonyOscillators[index].frequency.setValueAtTime(freqArray[index], harmonyContext.currentTime);
        harmonyOscillators[index].connect(harmonyGains[index]);
        harmonyOscillators[index].start();

        const filterFreq = mapValue(visualizerData.humidity, 30, 100, 400, 1200);
        harmonyFilters[index].frequency.setValueAtTime(filterFreq, harmonyContext.currentTime);

        const powerBtn = document.getElementById(`harm${index}Power`);
        if (powerBtn) powerBtn.classList.add('active');
        if (channel) channel.classList.add('active');
    }

    if (harmonyGains[index]) {
        if (vol > 0) {
            harmonyGains[index].gain.setTargetAtTime(vol, harmonyContext.currentTime, 0.05);
        } else {
            harmonyGains[index].gain.setTargetAtTime(0.0001, harmonyContext.currentTime, 0.1);
            setTimeout(() => {
                if (harmonyOscillators[index] && document.getElementById(`fader${index}`)?.value == 0) {
                    harmonyOscillators[index].stop();
                    harmonyOscillators[index] = null;
                    const powerBtn = document.getElementById(`harm${index}Power`);
                    if (powerBtn) powerBtn.classList.remove('active');
                    if (channel) channel.classList.remove('active');
                }
            }, 300);
        }
    }

    updateHarmonyStatus();
}

// TOGGLE OSCILADOR ARMÓNICO INDIVIDUAL
function toggleHarmonyOsc(index) {
    console.log(`🎵 Toggle oscilador ${index}`);

    if (!harmonyContext) {
        initHarmonyContext();
    }

    if (harmonyContext.state === 'suspended') {
        harmonyContext.resume();
    }

    const powerBtn = document.getElementById(`harm${index}Power`);
    const channel = document.getElementById(`channel${index}`);

    if (!powerBtn) return;

    if (harmonyOscillators[index]) {
        // Apagar oscilador
        harmonyGains[index].gain.setTargetAtTime(0.0001, harmonyContext.currentTime, 0.1);
        setTimeout(() => {
            if (harmonyOscillators[index]) {
                harmonyOscillators[index].stop();
                harmonyOscillators[index] = null;
            }
        }, 400);

        powerBtn.classList.remove('active');
        if (channel) channel.classList.remove('active');

        // Reset fader
        const fader = document.getElementById(`fader${index}`);
        if (fader) fader.value = 0;
        updateFaderFill(index, 0);

    } else {
        // Encender oscilador
        const frequencies = mapDataToHarmony();
        const freqArray = [frequencies.fundamental, frequencies.fifth, frequencies.octave, frequencies.third];

        harmonyOscillators[index] = harmonyContext.createOscillator();
        harmonyOscillators[index].type = 'sine';
        harmonyOscillators[index].frequency.setValueAtTime(freqArray[index], harmonyContext.currentTime);
        harmonyOscillators[index].connect(harmonyGains[index]);
        harmonyOscillators[index].start();

        const amplitude = mapValue(visualizerData.pressure, 990, 1030, 0.08, 0.25);
        harmonyGains[index].gain.setValueAtTime(0.0001, harmonyContext.currentTime);
        harmonyGains[index].gain.exponentialRampToValueAtTime(amplitude, harmonyContext.currentTime + 1.0);

        const filterFreq = mapValue(visualizerData.humidity, 30, 100, 400, 1200);
        harmonyFilters[index].frequency.setValueAtTime(filterFreq, harmonyContext.currentTime);

        powerBtn.classList.add('active');
        if (channel) channel.classList.add('active');

        // Sync fader
        const fader = document.getElementById(`fader${index}`);
        const faderVal = Math.round(amplitude / 0.35 * 100);
        if (fader) fader.value = faderVal;
        updateFaderFill(index, faderVal);
    }

    updateHarmonyStatus();
}

// TOGGLE MASTER ARMÓNICO
function toggleHarmonyMaster() {
    console.log('🎵 Toggle master armónico');
    
    if (!harmonyContext) {
        initHarmonyContext();
    }
    
    const masterBtn = document.getElementById('harmonyMaster');
    const statusElement = document.getElementById('synthStatus');
    const masterSection = document.querySelector('.master-section');
    
    if (!masterBtn || !statusElement) {
        console.error('❌ No se encontraron elementos del master');
        return;
    }
    
    harmonyActive = !harmonyActive;
    
    if (harmonyActive) {
        console.log('🔊 Activando master armónico');
        masterBtn.classList.add('active');
        if (masterSection) masterSection.classList.add('active');
        statusElement.innerHTML = '<span class="te-led"></span>ACTIVO';
        statusElement.classList.add('active');

        if (harmonyContext.state === 'suspended') {
            harmonyContext.resume();
        }
    } else {
        console.log('🔇 Desactivando master armónico');
        masterBtn.classList.remove('active');
        if (masterSection) masterSection.classList.remove('active');
        statusElement.innerHTML = '<span class="te-led"></span>SILENCIO';
        statusElement.classList.remove('active');
        
        for (let i = 0; i < 4; i++) {
            if (harmonyOscillators[i]) {
                toggleHarmonyOsc(i);
            }
        }
    }
}

// ACTUALIZAR STATUS ARMÓNICO
function updateHarmonyStatus() {
    const activeOscs = harmonyOscillators.filter(osc => osc !== null).length;
    const statusElement = document.getElementById('synthStatus');
    
    if (statusElement) {
        const led = '<span class="te-led"></span>';
        if (harmonyActive && activeOscs > 0) {
            statusElement.innerHTML = `${led}ACTIVO [${activeOscs}/4]`;
            statusElement.classList.add('active');
        } else if (harmonyActive) {
            statusElement.innerHTML = `${led}PREPARADO`;
            statusElement.classList.add('active');
        } else {
            statusElement.innerHTML = `${led}SILENCIO`;
            statusElement.classList.remove('active');
        }
    }
}

// FUNCIÓN TOGGLE SIDEBAR PARA MÓVIL CON ANIMACIONES
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const isMobile = window.innerWidth < 768;
    
    if (isMobile) {
        sidebarOpen = !sidebarOpen;
        if (sidebarOpen) {
            sidebar.classList.add('active');
            setTimeout(() => animateSidebarItems(true), 100);
        } else {
            animateSidebarItems(false);
            setTimeout(() => sidebar.classList.remove('active'), 300);
        }
    } else {
        animateSidebarItems(true);
    }
}

// FUNCIÓN PARA ANIMAR ELEMENTOS DEL SIDEBAR
function animateSidebarItems(show) {
    const items = document.querySelectorAll('.sidebar-item');
    const microdata = document.querySelector('.sidebar .microdata-container');
    
    if (show) {
        items.forEach(item => {
            item.classList.add('visible');
        });
        
        if (microdata) microdata.classList.add('visible');
    } else {
        items.forEach(item => item.classList.remove('visible'));
        if (microdata) microdata.classList.remove('visible');
    }
}

// FUNCIÓN PRINCIPAL DE NAVEGACIÓN
function showSection(targetSection) {
    document.body.classList.toggle('is-home', targetSection === 'home');
    console.log('🔄 Mostrando sección:', targetSection);
    
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.querySelectorAll('.sidebar-item').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const target = document.getElementById(targetSection);
    if (target) {
        target.classList.add('active');
        console.log('✅ Sección activada:', targetSection);
    } else {
        console.error('❌ No se encontró la sección:', targetSection);
    }
    
    if (targetSection !== 'home') {
        const targetButton = document.querySelector(`[onclick="showSection('${targetSection}')"]`);
        if (targetButton && targetButton.classList.contains('sidebar-item')) {
            targetButton.classList.add('active');
        }
    }
    
    const isMobile = window.innerWidth < 768;
    if (isMobile && sidebarOpen) {
        setTimeout(() => {
            toggleSidebar();
        }, 200);
    }
    
    const contentArea = document.querySelector('.content-area');
    if (contentArea) {
        contentArea.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// Función para cerrar el scroll bar
function closeScrollBar() {
    const scrollBar = document.getElementById('scrollBarFixed');
    if (scrollBar) {
        scrollBar.classList.add('hidden');
    }
}

// Datos del río
async function updateRiverData() {
    try {
        console.log('🌊 Actualizando datos del río...');
        const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-34.9&longitude=-56.2&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m&timezone=America/Montevideo');
        const data = await response.json();
        
        if (data && data.current) {
            const waterTemp = Math.max(8, data.current.temperature_2m - 2).toFixed(1);
            
            visualizerData.temperature = parseFloat(waterTemp);
            visualizerData.pressure = data.current.surface_pressure;
            visualizerData.humidity = data.current.relative_humidity_2m;
            visualizerData.windSpeed = data.current.wind_speed_10m;
            
            const elements = {
                pressure: ['pressure', 'homePressure', 'sidebarPressure'],
                wind: ['windSpeed', 'homeWindSpeed', 'sidebarWindSpeed'],
                humidity: ['humidity', 'homeHumidity', 'sidebarHumidity']
            };
            
            elements.pressure.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = id === 'pressure' ? `${data.current.surface_pressure.toFixed(1)} hpa` : `${data.current.surface_pressure.toFixed(1)}`;
            });
            
            elements.wind.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = id === 'windSpeed' ? `${data.current.wind_speed_10m.toFixed(1)} km/h` : `${data.current.wind_speed_10m.toFixed(1)}`;
            });
            
            elements.humidity.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = id === 'humidity' ? `${data.current.relative_humidity_2m}%` : `${data.current.relative_humidity_2m}`;
            });
            
            mapDataToHarmony();
            
            console.log('✅ Datos del río actualizados');
        }
    } catch (error) {
        console.error('❌ Error obteniendo datos del río:', error);
    }
}

// FUNCIÓN PARA CONVERTIR GRADOS A CARDINAL
function degreesToCardinal(deg) {
    if (deg === null || deg === undefined) return '—';
    const dirs = ['n', 'n-ne', 'ne', 'e-ne', 'e', 'e-se', 'se', 's-se', 's', 's-sw', 'sw', 'w-sw', 'w', 'w-nw', 'nw', 'n-nw'];
    return dirs[Math.round(deg / 22.5) % 16];
}

// Datos marinos (wave height, ocean current, sea surface temp)
async function updateMarineData() {
    try {
        const response = await fetch('https://marine-api.open-meteo.com/v1/marine?latitude=-34.9&longitude=-56.2&current=wave_height,wave_direction,ocean_current_velocity,ocean_current_direction,sea_surface_temperature');
        const data = await response.json();

        if (data && data.current) {
            const c = data.current;

            // Oleaje
            const waveHeight = c.wave_height !== null ? c.wave_height.toFixed(1) : '—';
            ['sidebarWaveHeight', 'homeWaveHeight'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = waveHeight;
            });

            // Corriente: dirección y velocidad reales
            const currentDir = degreesToCardinal(c.ocean_current_direction);
            const currentSpeed = c.ocean_current_velocity !== null ? c.ocean_current_velocity.toFixed(1) : '—';

            ['sidebarCurrentDir', 'homeCurrentDir', 'currentDir'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.textContent = currentDir;
                    // grados hacia donde fluye la corriente (0 = norte), para orientar la flecha
                    if (c.ocean_current_direction !== null) el.dataset.deg = c.ocean_current_direction;
                }
            });
            ['sidebarCurrentSpeed', 'homeCurrentSpeed'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = currentSpeed;
            });

            // Temperatura del agua (sea surface temp si está disponible)
            if (c.sea_surface_temperature !== null && c.sea_surface_temperature !== undefined) {
                const sst = c.sea_surface_temperature.toFixed(1);
                visualizerData.temperature = parseFloat(sst);
                ['waterTemp', 'homeWaterTemp', 'sidebarWaterTemp'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = `${sst}°c`;
                });
            }
        }
    } catch (error) {
        console.error('❌ Error obteniendo datos marinos:', error);
    }
}

// Inicialización cuando carga la página
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Ruido de la plata - Sintetizador Armónico cargado');
    
    // Inicializar relojes
    updateClocks();
    setInterval(updateClocks, 1000);
    
    // Datos del río y marinos
    updateRiverData();
    updateMarineData();
    setInterval(updateRiverData, 600000);  // Cada 10 minutos
    setInterval(updateMarineData, 600000); // Cada 10 minutos
    
    // Actualizar parámetros cada 5 segundos
    setInterval(() => {
        if (harmonyActive) {
            mapDataToHarmony();
        }
    }, 5000);
    
    // Asegurar que los microdatos de home sean visibles
    const homeMicrodata = document.querySelector('.home-microdata .microdata-container');
    if (homeMicrodata) {
        homeMicrodata.classList.add('visible');
    }
    
    // Verificar si es desktop y mostrar elementos
    const isDesktop = window.innerWidth >= 768;
    if (isDesktop) {
        setTimeout(() => {
            animateSidebarItems(true);
        }, 300);
    }
    
    // Cerrar sidebar en móvil al hacer clic fuera
    document.addEventListener('click', function(e) {
        const sidebar = document.getElementById('sidebar');
        const menuBtn = document.querySelector('.navbar-menu');
        const isMobile = window.innerWidth < 768;
        
        if (isMobile && sidebarOpen && !sidebar.contains(e.target) && !menuBtn.contains(e.target)) {
            toggleSidebar();
        }
    });
    
    // Manejar cambios de usuario para audio context
    document.addEventListener('click', function() {
        if (harmonyContext && harmonyContext.state === 'suspended') {
            harmonyContext.resume();
        }
    });
    
    // Inicializar mapeo inicial de datos
    setTimeout(() => {
        mapDataToHarmony();
    }, 1000);
    
    console.log('✅ Inicialización completa - Generador Armónico listo');
    
    // Test inicial para verificar que todo funciona
    setTimeout(() => {
        console.log('🔍 Verificando elementos del sintetizador...');
        const masterBtn = document.getElementById('harmonyMaster');
        const statusEl = document.getElementById('synthStatus');
        
        if (masterBtn) console.log('✅ Botón master encontrado');
        else console.error('❌ Botón master NO encontrado');
        
        if (statusEl) console.log('✅ Status element encontrado');
        else console.error('❌ Status element NO encontrado');
        
        // Verificar osciladores
        for (let i = 0; i < 4; i++) {
            const oscBtn = document.getElementById(`harm${i}Power`);
            if (oscBtn) console.log(`✅ Oscilador ${i} encontrado`);
            else console.error(`❌ Oscilador ${i} NO encontrado`);
        }
    }, 2000);
});

// Portada desktop limpia: pase de imágenes centrado, capa de información y capa de índice.
// Un "conjunto" es lo que se ve en el centro: el río (portada) o una performance elegida en el índice.
// Información muestra el texto del conjunto activo; el índice muestra todos los afiches de performance.
(function () {
    const home = document.getElementById('home');
    const head = document.querySelector('.clean-head');
    if (!home || !head) return;
    const stage = home.querySelector('.image-full img');
    const info = document.getElementById('cleanInfo');
    const index = document.getElementById('cleanIndex');
    const contact = document.getElementById('cleanContact');
    const pad = n => String(n).padStart(2, '0');
    const credit = img => {
        const cap = img.closest('.image-full') && img.closest('.image-full').querySelector('.photo-caption');
        return cap ? cap.textContent.replace('©', '').trim().toLowerCase() : '';
    };
    const shot = img => ({ src: img.currentSrc || img.src, srcset: img.getAttribute('srcset') || '', alt: img.alt, credit: credit(img) });

    // Conjunto del río: la foto de portada y la serie del río (assets/fotos/rio-serie-N).
    // El río siempre está cambiando: cada visita y cada regreso a la portada muestra otra foto
    const RIVER_SERIES = 6;
    const homeImg = document.querySelector('img[src*="/inicio-800"]');
    const seriesShot = n => ({
        src: `assets/fotos/rio-serie-${n}-800.webp`,
        srcset: `assets/fotos/rio-serie-${n}-800.webp 800w, assets/fotos/rio-serie-${n}-1400.webp 1400w`,
        alt: 'Río de la Plata',
        credit: 'victoria ismach'
    });
    const riverSet = {
        name: '',
        images: [...(homeImg ? [shot(homeImg)] : []), ...Array.from({ length: RIVER_SERIES }, (_, i) => seriesShot(i + 1))],
        portraits: [...document.querySelectorAll('#quienes img')]
    };

    // Enlace propio de cada performance: riodelaplata.info/#a-200-km
    // (las carpetas /a-200-km/, /el-nombre-de-los-rios/… redirigen acá, para compartir)
    const slugify = t => t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    // nombres viejos de enlace que siguen funcionando
    const SLUG_ALIAS = { 'ciclo-solar': 'antes-del-invierno' };
    const findPiece = key => {
        if (!key) return null;
        key = slugify(decodeURIComponent(key));
        key = SLUG_ALIAS[key] || key;
        return pieces.find(pc => pc.slug === key) || null;
    };

    // Performances: cada bloque de texto con las imágenes que lo preceden
    const pieces = [];
    const perf = document.getElementById('performance');
    if (perf) {
        let imgs = [];
        perf.querySelectorAll('.image-full, .text-block').forEach(el => {
            if (el.classList.contains('image-full')) { imgs.push(...el.querySelectorAll('img')); return; }
            const title = el.querySelector('.piece-title');
            if (!title) { imgs = []; return; }
            const meta = el.querySelector('.piece-meta');
            const copy = el.cloneNode(true);
            copy.querySelectorAll('.piece-title, .piece-meta, summary, .piece-sheet').forEach(n => n.remove());
            const metaText = meta ? meta.textContent : '';
            const date = (metaText.match(/\d{1,2} de [a-záéíóú]+ de \d{4}/i) || [''])[0];
            // El afiche va al índice; si la pieza tiene fotos, adentro se muestran solo las fotos
            const all = imgs.map(shot);
            const photos = all.filter(im => !/\/afiche-/.test(im.src));
            // En el índice va una foto nuestra del show (registro o cuadro del video); el afiche solo si no hay
            const sheetEl = el.querySelector('.piece-sheet');
            const docImg = sheetEl && sheetEl.querySelector('.sheet-doc:not([data-label]) img');
            const vid = sheetEl && sheetEl.querySelector('.sheet-video[data-poster]');
            // data-thumb en la ficha: recorte elegido a mano para el índice
            const showShot = sheetEl && sheetEl.dataset.thumb ? { src: sheetEl.dataset.thumb, srcset: '', alt: 'Río de la Plata dúo en vivo', credit: '' }
                : docImg ? shot(docImg)
                : vid ? { src: vid.dataset.poster.replace(/-\d+\.webp$/, '-800.webp'), srcset: `${vid.dataset.poster.replace(/-\d+\.webp$/, '-800.webp')} 800w, ${vid.dataset.poster} 1280w`, alt: 'Río de la Plata dúo en vivo', credit: '' }
                : null;
            pieces.push({
                date,
                name: title.textContent.trim(),
                slug: slugify(title.textContent),
                thumb: showShot || all[0],
                audio: el.dataset.audio || '',
                // ficha ampliada (foto, formato, registro, partitura): si está, la pieza se ve como página con scroll
                sheet: el.querySelector('.piece-sheet'),
                images: photos.length ? photos : all,
                // cada <p> es un párrafo con sangría; los saltos de línea internos se vuelven texto corrido
                text: [...copy.querySelectorAll('p:not([hidden])')].map(p => p.innerHTML.replace(/\s*<br\s*\/?>\s*/g, ' ')),
                side: [title.textContent.trim(), ...(meta ? meta.innerHTML.split('<br>') : [])]
            });
            imgs = [];
        });
    }

    let current = riverSet;
    let pos = 0;
    const lede = home.querySelector('.clean-lede');
    const caption = home.querySelector('.image-full .photo-caption');

    // Vista de performance: navegación y texto de la pieza en un solo párrafo arriba,
    // afiche centrado y debajo "número  nombre  fecha"
    function setView() {
        const isPiece = current !== riverSet;
        document.body.classList.toggle('piece-view', isPiece);
        // la dirección refleja la pieza abierta, así se puede copiar y compartir
        const hash = isPiece ? '#' + current.slug : '';
        if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
        // en una performance el botón vuelve a archivo: dice (atrás); en las capas, (cerrar)
        const closeBtn = head.querySelector('.clean-close');
        if (closeBtn) closeBtn.textContent = isPiece ? '(atrás)' : '(cerrar)';
        // al cambiar de vista el audio de la pieza anterior se detiene
        if (activeAudio) activeAudio.pause();
        if (activeVideo) { activeVideo.destroy(); activeVideo = null; }
        if (!isPiece) { document.body.classList.remove('piece-sheet'); lede.replaceChildren(); return; }
        document.body.classList.toggle('piece-sheet', !!current.sheet);
        if (current.sheet) {
            lede.replaceChildren(buildSheet(current));
            lede.scrollTop = 0;
            typesetInfo();
            if (document.fonts) document.fonts.ready.then(typesetInfo);
            return;
        }
        // Mismo armado que información: párrafos sin sangría | ficha (nombre, lugar, fecha)
        lede.replaceChildren(...columns(current));
        // el reproductor va en la columna de la derecha, debajo de la ficha
        if (current.audio) lede.querySelector('.info-side').append(audioPlayer(current.audio));
        fitLede();
        typesetInfo();
        if (document.fonts) document.fonts.ready.then(typesetInfo);
    }

    // Reproductor: línea de tiempo arriba (con el cabezal rojo y el tiempo transcurrido)
    // y debajo, centrado, el triángulo de play que pasa a cuadrado mientras suena
    let activeAudio = null;
    const hms = s => [s / 3600, (s % 3600) / 60, s % 60].map(n => pad(Math.floor(n))).join(':');
    // dibujos sin margen interno: el borde inferior del signo es la línea de base
    const PLAY = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0v14l12-7z"/></svg>';
    const STOP = '<svg viewBox="0 0 14 14" aria-hidden="true"><rect width="14" height="14"/></svg>';
    function audioPlayer(src) {
        const box = document.createElement('div');
        box.className = 'audio-player';
        // una sola fila dentro de un rectángulo: play/stop · tiempo actual · línea de tiempo · duración
        box.innerHTML = `<button type="button" class="ap-toggle" aria-label="Reproducir">${PLAY}</button><span class="ap-time">00:00</span>`
            + `<div class="ap-line" role="slider" tabindex="0" aria-label="Posición del audio" aria-valuemin="0" aria-valuenow="0"><span class="ap-head"></span></div>`
            + `<span class="ap-total">--:--</span>`;
        const audio = new Audio();
        audio.preload = 'metadata';
        audio.src = src;
        activeAudio = audio;
        const time = box.querySelector('.ap-time');
        const total = box.querySelector('.ap-total');
        // minutos:segundos; con horas solo si el audio pasa la hora
        const clock = t => {
            const d = audio.duration || 0;
            const v = hms(t || 0);
            return d >= 3600 ? v : v.slice(3);
        };
        const line = box.querySelector('.ap-line');
        const head = box.querySelector('.ap-head');
        const toggle = box.querySelector('.ap-toggle');
        const paint = () => {
            const d = audio.duration || 0;
            const p = d ? audio.currentTime / d : 0;
            head.style.left = (p * 100) + '%';
            time.textContent = clock(audio.currentTime);
            if (d) total.textContent = clock(d);
            line.setAttribute('aria-valuemax', Math.floor(d));
            line.setAttribute('aria-valuenow', Math.floor(audio.currentTime || 0));
            line.setAttribute('aria-valuetext', hms(audio.currentTime || 0) + ' de ' + hms(d));
        };
        const state = playing => {
            toggle.innerHTML = playing ? STOP : PLAY;
            toggle.setAttribute('aria-label', playing ? 'Detener' : 'Reproducir');
        };
        audio.addEventListener('timeupdate', paint);
        audio.addEventListener('loadedmetadata', paint);
        audio.addEventListener('play', () => state(true));
        audio.addEventListener('pause', () => state(false));
        audio.addEventListener('ended', () => { audio.currentTime = 0; paint(); });
        toggle.addEventListener('click', () => { if (audio.paused) audio.play(); else audio.pause(); });
        // La línea se toca o se arrastra para ir a otro momento; con el teclado, de a 10 segundos
        const seek = e => {
            const r = line.getBoundingClientRect();
            if (audio.duration) audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
            paint();
        };
        line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); seek(e); });
        line.addEventListener('pointermove', e => { if (line.hasPointerCapture(e.pointerId)) seek(e); });
        line.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault(); e.stopPropagation();
                audio.currentTime = Math.max(0, audio.currentTime + (e.key === 'ArrowRight' ? 10 : -10));
            }
        });
        return box;
    }

    // Video de YouTube con controles propios, en el mismo rectángulo que el reproductor de audio:
    // play/stop · stop al inicio · tiempo · línea · duración · volumen · pantalla completa.
    // El iframe va sin controles de YouTube, recortado arriba y abajo (ahí YouTube pone título
    // y canal) y tapado por una capa que recibe los clics: solo se ve la imagen del video.
    let activeVideo = null;
    let ytReady = null;
    const loadYT = () => ytReady || (ytReady = new Promise(resolve => {
        if (window.YT && window.YT.Player) return resolve(window.YT);
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.append(s);
    }));
    const VOL = '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M0 4h3l5-4v14l-5-4H0z"/><path d="M10.5 3.5a5 5 0 0 1 0 7M12.5 1.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
    const MUTE = '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M0 4h3l5-4v14l-5-4H0z"/><path d="M10.5 4.5l5 5M15.5 4.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
    const FULL = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M0 5V0h5M9 0h5v5M14 9v5H9M5 14H0V9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    const PAUSE = '<svg viewBox="0 0 12 14" aria-hidden="true"><rect width="4" height="14"/><rect x="8" width="4" height="14"/></svg>';

    function videoPlayer(id, poster) {
        const box = document.createElement('div');
        box.className = 'video-player';
        box.innerHTML = `<div class="vp-frame"><div class="vp-embed"></div>`
            + (poster ? `<img class="vp-poster" src="${poster}" alt="" decoding="async">` : '')
            + `<div class="vp-shield"></div></div>`
            + `<div class="audio-player vp-bar"><button type="button" class="ap-toggle" aria-label="Reproducir">${PLAY}</button>`
            + `<button type="button" class="ap-toggle vp-stop" aria-label="Detener">${STOP}</button>`
            + `<span class="ap-time">00:00</span>`
            + `<div class="ap-line" role="slider" tabindex="0" aria-label="Posición del video" aria-valuemin="0" aria-valuenow="0"><span class="ap-head"></span></div>`
            + `<span class="ap-total">--:--</span>`
            + `<button type="button" class="ap-toggle vp-mute" aria-label="Silenciar">${VOL}</button>`
            + `<div class="ap-line vp-vol" role="slider" tabindex="0" aria-label="Volumen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><span class="vp-level"></span></div>`
            + `<button type="button" class="ap-toggle vp-full" aria-label="Pantalla completa">${FULL}</button></div>`;
        const $ = s => box.querySelector(s);
        const [toggle, stop, time, line, head, total, mute, vol, level, full, shield] =
            ['.ap-toggle', '.vp-stop', '.ap-time', '.ap-line', '.ap-head', '.ap-total', '.vp-mute', '.vp-vol', '.vp-level', '.vp-full', '.vp-shield'].map($);
        let player = null, timer = null, playing = false, volume = 100, muted = false;
        const dur = () => (player && player.getDuration ? player.getDuration() : 0) || 0;
        const now = () => (player && player.getCurrentTime ? player.getCurrentTime() : 0) || 0;
        const clock = t => { const v = hms(t || 0); return dur() >= 3600 ? v : v.slice(3); };
        const paint = () => {
            const d = dur(), t = now();
            head.style.left = (d ? t / d * 100 : 0) + '%';
            time.textContent = clock(t);
            if (d) total.textContent = clock(d);
            line.setAttribute('aria-valuemax', Math.floor(d));
            line.setAttribute('aria-valuenow', Math.floor(t));
            line.setAttribute('aria-valuetext', hms(t) + ' de ' + hms(d));
        };
        const paintVol = () => {
            const v = muted ? 0 : volume;
            level.style.width = v + '%';
            vol.setAttribute('aria-valuenow', v);
            mute.innerHTML = v ? VOL : MUTE;
            mute.setAttribute('aria-label', v ? 'Silenciar' : 'Activar sonido');
        };
        const state = on => {
            playing = on;
            toggle.innerHTML = on ? PAUSE : PLAY;
            toggle.setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
            clearInterval(timer);
            if (on) { box.classList.add('is-started'); timer = setInterval(paint, 250); }
            paint();
        };
        loadYT().then(YT => {
            if (!box.isConnected) return; // se salió de la pieza antes de que cargara YouTube
            player = new YT.Player($('.vp-embed'), {
                videoId: id,
                host: 'https://www.youtube-nocookie.com',
                playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1, modestbranding: 1, cc_load_policy: 0, origin: location.origin },
                events: {
                    onReady: () => { player.setVolume(volume); paint(); },
                    onStateChange: e => {
                        if (e.data === YT.PlayerState.PLAYING) state(true);
                        else if (e.data === YT.PlayerState.PAUSED) state(false);
                        // al terminar vuelve al cuadro de portada (YouTube mostraría otros videos)
                        else if (e.data === YT.PlayerState.ENDED) { state(false); player.seekTo(0, true); player.pauseVideo(); box.classList.remove('is-started'); paint(); }
                    }
                }
            });
            activeVideo = { destroy: () => { clearInterval(timer); try { player.destroy(); } catch (err) {} } };
        });
        const play = () => { if (!player || !player.playVideo) return; if (playing) player.pauseVideo(); else player.playVideo(); };
        toggle.addEventListener('click', play);
        shield.addEventListener('click', play);
        stop.addEventListener('click', () => {
            if (!player || !player.seekTo) return;
            player.pauseVideo(); player.seekTo(0, true); state(false);
            box.classList.remove('is-started');
            setTimeout(paint, 300);
        });
        const seek = e => {
            const r = line.getBoundingClientRect(), d = dur();
            if (d && player) player.seekTo(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * d, true);
            setTimeout(paint, 100);
        };
        line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); seek(e); });
        line.addEventListener('pointermove', e => { if (line.hasPointerCapture(e.pointerId)) seek(e); });
        line.addEventListener('keydown', e => {
            if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && player) {
                e.preventDefault(); e.stopPropagation();
                player.seekTo(Math.max(0, now() + (e.key === 'ArrowRight' ? 10 : -10)), true);
                setTimeout(paint, 100);
            }
        });
        const setVol = v => {
            volume = Math.round(Math.min(100, Math.max(0, v)));
            muted = volume === 0;
            if (player && player.setVolume) { player.setVolume(volume); if (muted) player.mute(); else player.unMute(); }
            paintVol();
        };
        const volSeek = e => { const r = vol.getBoundingClientRect(); setVol((e.clientX - r.left) / r.width * 100); };
        vol.addEventListener('pointerdown', e => { vol.setPointerCapture(e.pointerId); volSeek(e); });
        vol.addEventListener('pointermove', e => { if (vol.hasPointerCapture(e.pointerId)) volSeek(e); });
        vol.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); setVol(volume + (e.key === 'ArrowRight' ? 10 : -10)); }
        });
        mute.addEventListener('click', () => {
            if (!player || !player.mute) return;
            if (muted || volume === 0) { muted = false; if (!volume) volume = 60; player.setVolume(volume); player.unMute(); }
            else { muted = true; player.mute(); }
            paintVol();
        });
        // Pantalla completa del cuadro con su barra; en iPhone (sin esa función) ocupa toda la ventana
        const isFull = () => (document.fullscreenElement || document.webkitFullscreenElement) === box || box.classList.contains('is-full');
        full.addEventListener('click', () => {
            if (isFull()) {
                if (box.classList.contains('is-full')) box.classList.remove('is-full');
                else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
                return;
            }
            const req = box.requestFullscreen || box.webkitRequestFullscreen;
            if (req) req.call(box); else box.classList.add('is-full');
        });
        // En pantalla completa la barra no se ve: aparece al mover el mouse o tocar, y se va sola
        let hideTimer = null;
        const wake = () => {
            box.classList.add('show-bar');
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => box.classList.remove('show-bar'), 2500);
        };
        box.addEventListener('pointermove', wake);
        box.addEventListener('pointerdown', wake);
        paintVol();
        return box;
    }

    // La grilla de tres columnas la da el CSS; acá solo se mide la altura del texto
    // para dejar el afiche centrado debajo
    function fitLede() {
        home.style.setProperty('--lede-h', lede.offsetHeight + 'px');
        document.body.classList.toggle('tall-lede', lede.offsetHeight > innerHeight * 0.3);
    }

    // Foto al azar de la serie del río, distinta de la que se vio la última vez
    function randomRiver() {
        const n = riverSet.images.length;
        let last = -1;
        try { last = parseInt(localStorage.getItem('rdlp-rio') || '-1', 10); } catch (e) {}
        if (current === riverSet && stage.dataset.started) last = pos;
        let next = Math.floor(Math.random() * n);
        if (n > 1 && next === last) next = (next + 1 + Math.floor(Math.random() * (n - 1))) % n;
        return next;
    }

    function show(i) {
        if (!current.images.length) return;
        setView();
        pos = (i + current.images.length) % current.images.length;
        const img = current.images[pos];
        stage.classList.add('is-changing');
        setTimeout(() => {
            const reveal = () => stage.classList.remove('is-changing');
            stage.loading = 'eager';
            stage.onload = stage.onerror = reveal;
            stage.removeAttribute('srcset');
            if (img.srcset) stage.setAttribute('srcset', img.srcset);
            stage.sizes = '62vw';
            stage.src = img.src;
            stage.alt = img.alt;
            if (stage.complete) reveal();
            setTimeout(reveal, 1500);
        }, current === riverSet && i === 0 && !stage.dataset.started ? 0 : 300);
        stage.dataset.started = '1';
        if (current === riverSet) {
            try { localStorage.setItem('rdlp-rio', String(pos)); } catch (e) {}
        }
        // crédito debajo de cada foto, en la portada y en las obras (los afiches no llevan)
        caption.innerHTML = img.credit ? `<span class="clean-muted">foto ${img.credit}</span>` : '';
    }

    // Ficha ampliada de una performance, en el orden de las diapositivas del portfolio:
    // 1. ficha (nombre, lugar y fecha, texto, formato y materiales, reproductor) | foto del río
    // 2. registro de la performance   3. partitura gráfica
    // Una sola letra; los rótulos y pies van en la letra chica de los créditos
    function buildSheet(pc) {
        const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
        const label = t => el('p', 'sheet-label', `<span>${t}</span>`);
        const src = pc.sheet;
        const sheet = el('div', 'sheet');

        const intro = el('section', 'sheet-intro');
        const ficha = el('div', 'sheet-ficha');
        const side = el('div', 'info-side');
        pc.side.forEach(t => side.append(el('p', '', t)));
        const text = el('div', 'info-text');
        pc.text.forEach(t => text.append(el('p', '', t)));
        ficha.append(side, text);
        const format = src.querySelector('.sheet-format');
        if (format) ficha.append(label('formato y materiales'), el('p', 'sheet-format', format.innerHTML));
        if (pc.audio) ficha.append(audioPlayer(pc.audio));
        intro.append(ficha);
        const hero = src.querySelector('.sheet-hero');
        if (hero) {
            const h = hero.cloneNode(true);
            h.querySelectorAll('img').forEach(im => { im.loading = 'eager'; });
            intro.append(h);
        }
        sheet.append(intro);

        [['.sheet-doc', 'registro'], ['.sheet-video', 'registro'], ['.sheet-score', 'partitura gráfica']].forEach(([sel, name]) => {
            const f = src.querySelector(sel);
            if (!f) return;
            const part = el('section', 'sheet-part ' + sel.slice(1));
            const fig = f.cloneNode(true);
            fig.dataset.count = fig.querySelectorAll('img').length;
            if (fig.dataset.youtube) fig.prepend(videoPlayer(fig.dataset.youtube, fig.dataset.poster));
            part.append(label(fig.dataset.label || name), fig);
            sheet.append(part);
        });
        return sheet;
    }

    function columns(set) {
        const p = (html, cls) => { const n = document.createElement('p'); if (cls) n.className = cls; n.innerHTML = html; return n; };
        const col = (list, cls, breakCls) => {
            const box = document.createElement('div');
            box.className = cls;
            let brk = false;
            list.forEach(t => { if (t === null) { brk = true; return; } box.append(p(t, brk ? breakCls : '')); brk = false; });
            return box;
        };
        return [col(set.text, 'info-text', 'info-break'), col(set.side, 'info-side', 'info-gap')];
    }

    // Silueta del párrafo:
    // 1. palabras de una letra (y, a, o, e, u) nunca cierran línea: van pegadas a la siguiente
    //    (con 2 letras se arman cadenas irrompibles que abren huecos en la bandera)
    // 2. sin huérfanas: las dos últimas palabras van juntas (respaldo de text-wrap: pretty)
    function bindLastWords(el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let last = null;
        while (walker.nextNode()) {
            const node = walker.currentNode;
            node.nodeValue = node.nodeValue.replace(/(?<=^|\s)([yaoeuYAOEU])\s+(?=\S)/gu, '$1 ');
            if (node.nodeValue.trim()) last = node;
        }
        if (last) last.nodeValue = last.nodeValue.replace(/\s+(\S+\s*)$/, ' $1');
    }

    // ---------- Composición de párrafos: bandera derecha pareja ----------
    // El navegador corta línea por línea; acá se elige el corte de todo el párrafo
    // a la vez (como un programa de maquetación): se minimiza la variación del largo
    // de las líneas, con división silábica en español como último recurso.

    // Silabeo español por reglas: devuelve índices donde se puede cortar
    const VOWEL = /[aeiouáéíóúü]/;
    const STRONG = /[aeoáéóíú]/; // í y ú acentuadas forman hiato
    const CLUSTER = /^(pr|br|tr|dr|cr|kr|gr|fr|pl|bl|cl|kl|gl|fl|ch|ll|rr)$/;
    function syllableBreaks(word) {
        const w = word.toLowerCase();
        const breaks = [];
        let i = 0;
        const n = w.length;
        while (i < n && !VOWEL.test(w[i])) i++;
        while (i < n) {
            // núcleo vocálico (con hiatos)
            let j = i + 1;
            while (j < n && VOWEL.test(w[j]) && !(STRONG.test(w[j - 1]) && STRONG.test(w[j]))) j++;
            if (j < n && VOWEL.test(w[j])) { breaks.push(j); i = j; continue; }
            // consonantes hasta la próxima vocal
            let k = j;
            while (k < n && !VOWEL.test(w[k])) k++;
            if (k >= n) break;
            const cons = w.slice(j, k);
            const c = cons.length;
            let cut;
            if (c === 1) cut = j;
            else if (c === 2) cut = CLUSTER.test(cons) ? j : j + 1;
            else if (c === 3) cut = CLUSTER.test(cons.slice(1)) ? j + 1 : j + 2;
            else cut = j + 2;
            breaks.push(cut);
            i = k;
        }
        return breaks;
    }

    // Puntos de corte aceptables: palabras de 7+ letras, mínimo 3 letras a cada lado,
    // nunca en nombres propios
    function hyphenPoints(token) {
        const m = token.match(/^([a-záéíóúüñ]+)([^a-záéíóúüñ]*)$/i);
        if (!m || m[1].length < 7 || /^[A-ZÁÉÍÓÚÑ]/.test(m[1])) return [];
        const len = m[1].length;
        return syllableBreaks(m[1]).filter(b => b >= 3 && len - b >= 3);
    }

    const measureCtx = document.createElement('canvas').getContext('2d');

    function typeset(p) {
        // solo texto corrido: párrafos con enlaces o marcas quedan al navegador
        if (!p.dataset.src && p.querySelector('*')) return;
        if (!p.dataset.src) p.dataset.src = p.textContent;
        const src = p.dataset.src;
        const cs = getComputedStyle(p);
        const W = p.clientWidth - 1;
        if (W <= 0) return;
        measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const ls = parseFloat(cs.letterSpacing) || 0;
        const hasLs = 'letterSpacing' in measureCtx;
        if (hasLs) measureCtx.letterSpacing = ls + 'px';
        const width = s => measureCtx.measureText(s).width + (hasLs ? 0 : ls * s.length);

        // Tokens: palabras separadas por espacio; las de una letra se pegan a la siguiente
        const raw = src.trim().split(/\s+/);
        const words = [];
        for (let t = 0; t < raw.length; t++) {
            const prev = words[words.length - 1];
            if (prev && /^[yaoeu]$/i.test(prev.text)) prev.text += ' ' + raw[t];
            else words.push({ text: raw[t] });
        }
        // Sin huérfana: las dos últimas palabras van juntas
        if (words.length > 2) words.splice(-2, 2, { text: words[words.length - 2].text + ' ' + words[words.length - 1].text });

        // Fragmentos: cada palabra puede partirse en sus puntos de silabeo
        const frags = []; // {text, w, joinNext: 'space'|'hyphen'|'none'}
        words.forEach(wd => {
            const pts = wd.text.includes(' ') ? [] : hyphenPoints(wd.text);
            let prev = 0;
            pts.forEach(b => { frags.push({ text: wd.text.slice(prev, b), next: 'hyphen' }); prev = b; });
            // Monosílaba sin puntuación (de, la, en, que, con, los, por…): no puede cerrar línea
            const tail = wd.text.split(' ').pop();
            const mono = /^[a-záéíóúüñ]+$/i.test(tail) && VOWEL.test(tail.toLowerCase()) && syllableBreaks(tail).length === 0;
            frags.push({ text: wd.text.slice(prev), next: 'space', mono });
        });
        frags.forEach(f => { f.w = width(f.text); });
        const space = width(' ');
        const hyph = width('-');
        const n = frags.length;

        // Programación dinámica sobre puntos de corte (después del fragmento i)
        const HYPHEN_COST = (W * 0.1) ** 2;
        const MONO_COST = 1e9; // en la práctica, prohibido; queda solo si no hay otra salida
        const best = new Array(n + 1).fill(null);
        best[0] = { cost: 0, prev: -1, hy: false };
        for (let a = 0; a < n; a++) {
            if (!best[a]) continue;
            let w = 0;
            for (let b = a; b < n; b++) {
                w += frags[b].w + (b > a ? (frags[b - 1].next === 'space' ? space : 0) : 0);
                const isEnd = b === n - 1;
                const hy = !isEnd && frags[b].next === 'hyphen';
                const lineW = w + (hy ? hyph : 0);
                if (lineW > W && b > a) break;
                let cost = best[a].cost;
                if (!isEnd) {
                    cost += (W - lineW) ** 2;
                    if (hy) cost += HYPHEN_COST * (best[a].hy ? 4 : 1);
                    if (frags[b].mono) cost += MONO_COST;
                }
                if (!best[b + 1] || cost < best[b + 1].cost) best[b + 1] = { cost, prev: a, hy };
            }
        }
        if (!best[n]) return;

        // Reconstruir líneas
        const lines = [];
        for (let e = n; e > 0; e = best[e].prev) {
            const a = best[e].prev;
            let s = '';
            for (let k = a; k < e; k++) s += frags[k].text + (k < e - 1 && frags[k].next === 'space' ? ' ' : '');
            lines.unshift({ text: s, hy: best[e].hy });
        }
        p.replaceChildren();
        lines.forEach((ln, idx) => {
            p.append(ln.text);
            if (ln.hy) {
                const h = document.createElement('span');
                h.setAttribute('aria-hidden', 'true');
                h.textContent = '-';
                p.append(h);
            }
            if (idx < lines.length - 1) p.append(document.createElement('br'));
        });
        p.setAttribute('aria-label', src);

        // Control: si el navegador rearmó alguna línea, volver al texto corrido
        const lh = parseFloat(cs.lineHeight);
        // (un párrafo partido entre dos columnas suma la altura de sus fragmentos)
        const h = [...p.getClientRects()].reduce((t, r) => t + r.height, 0);
        if (lh && Math.round(h / lh) !== lines.length) {
            p.textContent = src;
            bindLastWords(p);
        }
    }

    function typesetInfo() {
        if (info.classList.contains('has-bios')) info.querySelectorAll('.info-text p').forEach(typeset);
        if (document.body.classList.contains('piece-view')) {
            lede.querySelectorAll('.info-text > p').forEach(typeset);
            fitLede();
        }
    }

    let typesetTimer;
    window.addEventListener('resize', () => {
        clearTimeout(typesetTimer);
        typesetTimer = setTimeout(() => { fitLede(); typesetInfo(); }, 120);
    });

    // Información es siempre la misma página, sin importar desde dónde se abra
    function fillInfo() {
        info.classList.add('has-bios');

        const sections = Array.from(document.querySelectorAll('#informacion .text-block'), block => {
            const column = document.createElement('div');
            column.className = 'info-text';
            block.querySelectorAll(':scope > h2, :scope > p').forEach(node => {
                const copy = node.cloneNode(true);
                // títulos (secciones y nombres de las bios) como rótulo chico: el renglón mide como
                // el texto y la letra chica se apoya en su línea de base
                if (copy.tagName === 'H2') {
                    copy.className = 'info-heading clean-label';
                    copy.innerHTML = `<span>${copy.innerHTML}</span>`;
                }
                else bindLastWords(copy);
                column.append(copy);
            });
            return column;
        });
        // 1. río de la plata + nuestra práctica: un solo texto corrido en 3 columnas parejas
        const flow = document.createElement('div');
        flow.className = 'info-text info-flow';
        sections.slice(0, 2).forEach(sec => flow.append(...sec.childNodes));
        // el primer título va fuera de las columnas, en su propia línea arriba:
        // así las tres columnas arrancan en la misma línea
        const lead = flow.querySelector('.info-heading');
        if (lead) lead.classList.add('info-lead');
        // 2 y 3. retratos y, debajo de cada uno, su bio: dos columnas de 50%
        const pair = document.createElement('div');
        pair.className = 'info-pair';
        current.portraits.forEach((portrait, i) => {
            const image = portrait.cloneNode(false);
            image.className = 'info-portrait';
            image.sizes = '(max-width: 767px) 100vw, 50vw';
            image.loading = 'eager';
            pair.append(image);
            if (sections[2 + i]) pair.append(sections[2 + i]);
        });
        info.replaceChildren(...(lead ? [lead] : []), flow, pair);
        typesetInfo();
        if (document.fonts) document.fonts.ready.then(typesetInfo);
    }

    function fillIndex() {
        const grid = document.createElement('div');
        grid.className = 'index-grid';
        pieces.forEach((pc, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            const im = document.createElement('img');
            const first = pc.thumb;
            if (first) { im.src = first.src; if (first.srcset) im.srcset = first.srcset; im.sizes = '12vw'; im.alt = first.alt; }
            b.append(im);
            b.insertAdjacentHTML('beforeend', `<span class="index-num">${pad(i + 1)}</span>${pc.name}`);
            b.addEventListener('click', () => { current = pc; close(true); show(0); });
            grid.append(b);
        });
        const intro = document.getElementById('archivoIntro');
        index.replaceChildren(...(intro ? [intro.content.cloneNode(true)] : []), grid);
    }

    // Flujos: portada → información | archivo | contacto; archivo → performance.
    // (cerrar) en una capa vuelve a la portada; (cerrar) en una performance vuelve a archivo.
    // Abrir cualquier capa desde una performance deja la performance: al cerrar no hay a dónde "volver" a medias.
    function leavePiece() {
        if (current === riverSet) return;
        current = riverSet;
        show(randomRiver());
    }

    function open(layer) {
        leavePiece();
        document.body.classList.remove('info-open', 'index-open', 'contact-open');
        if (layer === 'info') fillInfo();
        if (layer === 'index') fillIndex();
        document.body.classList.add(layer + '-open', 'layer-open');
        info.setAttribute('aria-hidden', layer !== 'info');
        index.setAttribute('aria-hidden', layer !== 'index');
        contact.setAttribute('aria-hidden', layer !== 'contact');
    }

    function close(keepPhoto) {
        const wasOpen = document.body.classList.contains('layer-open');
        document.body.classList.remove('info-open', 'index-open', 'contact-open', 'layer-open');
        info.setAttribute('aria-hidden', 'true');
        contact.setAttribute('aria-hidden', 'true');
        index.setAttribute('aria-hidden', 'true');
        // Al volver del menú a la portada, el río ya cambió
        if (wasOpen && !keepPhoto && current === riverSet) show(randomRiver());
    }

    // Un paso atrás: de una capa a la portada, de una performance a archivo
    function back() {
        if (document.body.classList.contains('layer-open')) close();
        else if (current !== riverSet) open('index');
    }

    const onAction = e => {
        const action = e.target.closest('[data-action]');
        if (!action) return;
        const a = action.dataset.action;
        if (a === 'home') { close(true); current = riverSet; show(randomRiver()); }
        else if (a === 'close') back();
        else if (document.body.classList.contains(a + '-open')) close();
        else open(a);
    };
    head.addEventListener('click', onAction);
    lede.addEventListener('click', onAction);
    window.addEventListener('resize', () => { if (current !== riverSet) fitLede(); });
    stage.addEventListener('click', () => show(pos + 1));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') back();
        if (document.body.classList.contains('layer-open')) return;
        if (e.key === 'ArrowRight') show(pos + 1);
        if (e.key === 'ArrowLeft') show(pos - 1);
    });

    // Información: datos del río en vivo como pie de página. Aparecen al llegar al final,
    // después de las bios, en la misma línea de base que el menú.
    // La flecha de corriente apunta hacia donde fluye el agua; el viento lleva tres trazos de aire
    const riverData = head.querySelector('.info-datos');
    const val = id => { const el = document.getElementById(id); return el ? el.textContent.trim().toLowerCase() : '—'; };
    const icon = (body, rotate) => `<svg class="data-icon" viewBox="0 0 12 12" aria-hidden="true"${rotate !== undefined ? ` style="transform:rotate(${rotate}deg)"` : ''}>${body}</svg>`;
    const ARROW = '<path d="M6 10.5V1.8M2.8 5 6 1.8 9.2 5"/>';
    const WIND = '<path d="M1 4h6.5a1.6 1.6 0 1 0-1.6-1.6M1 7h9a1.6 1.6 0 1 1-1.6 1.6M1 10h4.5"/>';
    function renderRiverData() {
        if (!riverData || !document.body.classList.contains('info-open')) return;
        const dirEl = document.getElementById('homeCurrentDir');
        const deg = dirEl && dirEl.dataset.deg !== undefined ? Number(dirEl.dataset.deg) : null;
        const line = t => `<p><span>${t}</span></p>`;
        // dos columnas de dos líneas: el lugar y el agua | el aire
        riverData.innerHTML = `<div class="rd-col">${line(`● montevideo ${val('homeClock')} &nbsp;agua ${val('homeWaterTemp')}`)}${line(`≈ oleaje ${val('homeWaveHeight')} m &nbsp;${deg === null ? '' : icon(ARROW, deg)}corriente ${val('homeCurrentDir')} ${val('homeCurrentSpeed')} km/h`)}</div>`
            + `<div class="rd-col">${line(`⌇ presión ${val('homePressure')} hpa &nbsp;${icon(WIND)}viento ${val('homeWindSpeed')} km/h`)}${line(`○ humedad ${val('homeHumidity')}%`)}</div>`;
    }
    // al final del scroll de información (o si todo entra en pantalla)
    function checkInfoEnd() {
        const end = document.body.classList.contains('info-open') &&
            info.scrollTop + info.clientHeight >= info.scrollHeight - 24;
        document.body.classList.toggle('info-end', end);
        if (end) renderRiverData();
    }
    info.addEventListener('scroll', checkInfoEnd, { passive: true });
    window.addEventListener('resize', checkInfoEnd);
    head.addEventListener('click', () => setTimeout(checkInfoEnd, 0));
    setInterval(renderRiverData, 1000);

    // Mail: un clic lo copia, no abre el programa de correo. Mientras dice "copiado"
    // el enlace conserva su ancho, así la línea "mail | instagram" no se mueve
    function copyFallback(text) {
        const t = document.createElement('textarea');
        t.value = text;
        t.setAttribute('readonly', '');
        t.style.cssText = 'position:fixed;opacity:0';
        document.body.append(t);
        t.select();
        try { document.execCommand('copy'); } catch (e) {} finally { t.remove(); }
    }
    function copyText(text) {
        // si el portapapeles moderno no está o lo bloquean, se copia a la antigua
        if (!navigator.clipboard || !window.isSecureContext) { copyFallback(text); return Promise.resolve(); }
        return navigator.clipboard.writeText(text).catch(() => copyFallback(text));
    }
    document.querySelectorAll('.clean-layer a[href^="mailto:"]').forEach(a => {
        const label = a.textContent;
        let timer;
        a.title = 'Copiar dirección';
        a.addEventListener('click', e => {
            e.preventDefault();
            copyText(a.href.replace(/^mailto:/, '').split('?')[0]).then(() => {
                a.style.display = 'inline-block';
                a.style.minWidth = a.offsetWidth + 'px';
                a.textContent = 'copiado';
                clearTimeout(timer);
                timer = setTimeout(() => { a.textContent = label; a.style.minWidth = ''; a.style.display = ''; }, 1600);
            });
        });
    });

    // Entrada directa a una performance desde un enlace compartido
    function openFromUrl() {
        const pc = findPiece(location.hash.slice(1) || new URLSearchParams(location.search).get('obra'));
        if (!pc) return false;
        close(true);
        current = pc;
        show(0);
        return true;
    }
    window.addEventListener('hashchange', openFromUrl);
    if (!openFromUrl()) show(randomRiver());
})();
