/* IDIOMA — el juego está escrito en español; K.tr('texto', …) lo devuelve en el idioma elegido, con {0}, {1}… cambiados
   por lo que se le pase. Añadir un idioma es añadir una columna en K.Idioma.textos y su nombre en K.Idioma.nombres.
   Lo que no esté traducido sale en español (la prueba `idioma` avisa de lo que falte). */
'use strict';
(function () {
  const L = K.Idioma = { id: 'es', nombres: { es: 'Español', en: 'English' }, textos: {}, faltan: new Set() };
  L.pon = (id) => { if (id === 'auto' || !L.nombres[id]) { const s = String(K.Plat.idioma()).slice(0, 2).toLowerCase(); id = L.nombres[s] ? s : 'en'; } L.id = id; document.documentElement.lang = id; };
  K.TITULO = 'Lawnderland'; // el nombre del juego: solo está aquí y en el <title> de index.html. Igual en todos los idiomas
  K.tr = (t, ...v) => { if (L.id !== 'es') { const q = L.textos[L.id][t]; if (q !== undefined) t = q; else if (t && /\p{L}{2}/u.test(t)) L.faltan.add(t); } return v.length ? t.replace(/\{(\d)\}/g, (m, i) => v[i]) : t; };
  L.textos.en = {
    'Cargando…': 'Loading…', 'Continuar': 'Continue', 'Jugar': 'Play', 'Empezar de nuevo': 'New game', '¿Borrar la partida?': 'Erase your save?', 'Ajustes': 'Settings', 'Salir': 'Quit', 'Logros': 'Achievements', 'Cerrar': 'Close',
    'Calidad': 'Quality', 'Automática': 'Automatic', 'Mínima': 'Lowest', 'Baja': 'Low', 'Media': 'Medium', 'Alta': 'High', 'Música': 'Music', 'Sonido': 'Sound', 'Sensibilidad': 'Sensitivity', 'Ver FPS': 'Show FPS', 'Idioma': 'Language', 'Automático': 'Automatic', 'Mejoras': 'Upgrades',
    'mínima': 'lowest', 'baja': 'low', 'media': 'medium', 'alta': 'high',
    'Este equipo no puede mostrar 3D': 'This device cannot show 3D', 'Prueba a activar la aceleración de gráficos del navegador, o con otro navegador.': 'Try turning on graphics acceleration in your browser, or use another browser.',
    'Usar': 'Use', 'Arrancar': 'Pull', 'Cambiar': 'Switch', 'Saltar': 'Jump', 'Pausa': 'Pause', 'Vender': 'Sell', 'Arreglar': 'Fix', 'Abrir': 'Open', 'Coger': 'Take', 'Comprar': 'Buy', 'Beber': 'Drink', 'Reparar': 'Repair', 'Empezar': 'Begin', 'Poner': 'Place',
    'Tu navegador está dibujando sin la tarjeta gráfica y por eso irá muy lento. En Chrome o Edge abre Configuración, Sistema, activa la aceleración de gráficos y reinicia el navegador.': 'Your browser is drawing without the graphics card, so the game will be very slow. In Chrome or Edge open Settings, System, turn on graphics acceleration and restart the browser.',
    'Abono': 'Compost', 'Tirón de raíz': 'Root Grip', '+{0} % de mochila': '+{0}% backpack', 'Bolsillos hondos': 'Deep Pockets', 'Cuerda nueva': 'New Springs', 'Viento a favor': 'Tailwind', 'Trébol de cuatro hojas': 'Four-leaf Clover', 'Matas de oro ×{0}': 'Golden tufts ×{0}', 'Buen olfato': 'Keen Nose', 'Topos y cofres ×{0}': 'Moles and chests ×{0}',
    'Sí': 'Yes', 'No': 'No', 'Máximo': 'Max', '{0} matas': '{0} tufts', '1 llave': '1 key', '{0} llaves': '{0} keys', 'Monedas ×2': 'Coins ×2', 'Monedas ×2 · {0} s': 'Coins ×2 · {0} s', '{0} y una llave': '{0} and a key',
    'Manos': 'Hands', 'Mochila y piernas': 'Backpack & legs', 'Herramientas': 'Tools', 'Bichos': 'Critters', 'Campos': 'Fields', 'Semillas': 'Seeds', 'Hallazgos': 'Finds',
    'Mantener pulsado': 'Hold to pull', 'Matas por tirón': 'Tufts per pull', 'Rapidez de tirón': 'Pull speed', 'Fuerza de tirón': 'Pull strength', 'Matas de oro': 'Golden tufts', 'Mochila': 'Backpack', 'Precio de la mata': 'Tuft price', 'Correr': 'Speed', 'Salto': 'Jump', 'Efecto de las fuentes': 'Fountain effect',
    'Guadaña: largo de hoja': 'Scythe: blade length', 'Guadaña: rapidez': 'Scythe: speed', 'Guadaña: filo': 'Scythe: edge', 'Rastrillo: ancho': 'Rake: width', 'Rastrillo: rapidez': 'Rake: speed', 'Tragahojas: succión': 'Leaf-gulper: suction', 'Tragahojas: alcance': 'Leaf-gulper: reach', 'Petardos: radio': 'Firecrackers: radius', 'Petardos: cadencia': 'Firecrackers: rate', 'Cortacésped: ancho': 'Mower: width', 'Cortacésped: motor': 'Mower: engine',
    'Escarabajos: rapidez': 'Beetles: speed', 'Escarabajos: matas por corte': 'Beetles: tufts per cut', 'Escarabajos: filo': 'Beetles: edge', 'Caracoles: rapidez': 'Snails: speed', 'Caracoles: matas por bala': 'Snails: tufts per bale', 'Hormigas: velocidad': 'Ants: speed', 'Hormigas: balas por viaje': 'Ants: bales per trip',
    '+{0} % de monedas': '+{0}% coins', '+{0} % de rapidez': '+{0}% pull speed', '+{0} de fuerza': '+{0} strength', '+{0} % de velocidad': '+{0}% movement', 'Bichos +{0} %': 'Critters +{0}%',
    'Las manos': 'Hands', 'Guadaña': 'Scythe', 'Rastrillo': 'Rake', 'Tragahojas': 'Leaf-gulper', 'Lanzapetardos': 'Firecracker launcher', 'Cortacésped': 'Mower', 'Escarabajo': 'Beetle', 'Caracol': 'Snail', 'Hormiga': 'Ant',
    'El Granero': 'The Barn', 'El Jardín': 'The Garden', 'El Huerto Viejo': 'The Old Orchard', 'El Claro': 'The Clearing', 'La Cantera': 'The Quarry', 'La Gran Pradera': 'The Great Meadow', 'El Laberinto': 'The Maze',
    'Bancal bajo': 'Lower Terrace', 'Bancal medio': 'Middle Terrace', 'Bancal alto': 'Upper Terrace', 'Claro de la entrada': 'Entrance Glade', 'Claro del arroyo': 'Brook Glade', 'Claro grande': 'Big Glade', 'Cantera seca': 'Dry Quarry', 'Cantera honda': 'Deep Quarry', 'Cantera del fondo': 'Far Quarry', 'Pradera del sur': 'South Meadow', 'Loma del Viento': 'Windy Hill', 'Pradera Honda': 'Low Meadow', 'Corazón del Laberinto': 'Heart of the Maze', 'Seto del norte': 'North Hedge',
    'Puerta del Granero': 'Barn Gate', 'Puerta del Huerto': 'Orchard Gate', 'Puerta del Claro': 'Clearing Gate', 'Puerta de la Cantera': 'Quarry Gate', 'Puerta de la Pradera': 'Meadow Gate', 'Atajo de la Pradera': 'Meadow Shortcut', 'Puerta del Laberinto': 'Maze Gate',
  };
})();
