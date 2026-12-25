/* LOGROS — cada uno se gana una vez y se queda aunque se empiece otra partida. `id` no cambia nunca: es el nombre
   con el que se dan de alta en Steam, PlayStation, Google Play y Game Center. si() se mira una vez por segundo.
   n(): [cuánto llevas, cuánto hace falta], para los que se van llenando. */
'use strict';
(function () {
  const M = K.Mapa, E = K.Eco, G = K.Logros = { oye: () => {} }, CLAVE = 'cesped_logros', q = E.cuenta, region = (id) => () => !!M.region(id) && M.region(id).campos.every((c) => c.premiado); let reloj = 0;
  const son = (id, es, en, que, what, f) => ({ id, nombre: { es, en }, que: { es: que, en: what }, si: () => { const v = f(); return Array.isArray(v) ? v[0] >= v[1] : v; }, n: () => { const v = f(); return Array.isArray(v) ? v : null; } });
  G.lista = [
    son('PRIMER_TIRON', 'Manos verdes', 'Green Hands', 'Arranca hierba', 'Pull some grass', () => q.cortadas > 0),
    son('PRIMERA_VENTA', 'Buen viento', 'Fair Wind', 'Vende en un molino', 'Sell at a windmill', () => E.ganadas > 0),
    son('MATAS_1000', 'Mil matas', 'A Thousand Tufts', 'Corta 1.000 matas', 'Cut 1,000 tufts', () => [q.cortadas, 1000]),
    son('MATAS_100000', 'Cien mil matas', 'A Hundred Thousand Tufts', 'Corta 100.000 matas', 'Cut 100,000 tufts', () => [q.cortadas, 1e5]),
    son('MATAS_1000000', 'Un millón de matas', 'One Million Tufts', 'Corta 1.000.000 de matas', 'Cut 1,000,000 tufts', () => [q.cortadas, 1e6]),
    son('JARDIN', 'Jardín al ras', 'Garden Trimmed', 'Vacía el Jardín', 'Clear the Garden', region('jardin')),
    son('HUERTO', 'Huerto al ras', 'Orchard Trimmed', 'Vacía el Huerto Viejo', 'Clear the Old Orchard', region('huerto')),
    son('CLARO', 'Claro como el agua', 'Clear as Day', 'Vacía el Claro', 'Clear the Clearing', region('claro')),
    son('CANTERA', 'Hasta la piedra', 'Down to the Stone', 'Vacía la Cantera', 'Clear the Quarry', region('cantera')),
    son('PRADERA', 'Horizonte limpio', 'Clean Horizon', 'Vacía la Gran Pradera', 'Clear the Great Meadow', region('pradera')),
    son('LABERINTO', 'Sin hilo', 'No Thread Needed', 'Vacía el Laberinto', 'Clear the Maze', region('laberinto')),
    son('CUEVA', 'A oscuras', 'In the Dark', 'Vacía la Cueva', 'Clear the Cave', region('cueva')),
    son('GIGANTE', 'De raíz', 'Roots and All', 'Arranca una mata gigante', 'Pull up a giant tuft', () => q.arrancadas > 0),
    son('GIGANTES_7', 'Siete colosos', 'Seven Giants', 'Arranca las siete matas gigantes de una estación', 'Pull all seven giant tufts in one season', () => [(q.gigantes || []).length, 7]),
    son('GUADANA', 'Con filo', 'Sharp', 'Compra la guadaña', 'Buy the scythe', () => !!E.tiene.guadana),
    son('TALLER', 'Granero vacío', 'Empty Barn', 'Compra todas las herramientas', 'Buy every tool', () => [Object.keys(E.tiene).filter((k) => K.Herramientas.de(k)).length, K.Herramientas.lista.length]),
    son('BICHO', 'Cuerda para rato', 'Wound Up', 'Repara un bicho', 'Repair a critter', () => K.Robots.lista.some((r) => r.bien)),
    son('BICHOS_10', 'Colonia', 'Colony', 'Repara 10 bichos', 'Repair 10 critters', () => [K.Robots.lista.filter((r) => r.bien).length, 10]),
    son('BICHOS_TODOS', 'Hormiguero', 'The Whole Nest', 'Repara todos los bichos', 'Repair every critter', () => [K.Robots.lista.filter((r) => r.bien).length, K.Robots.lista.length]),
    son('MOLINOS', 'Todos al viento', 'All to the Wind', 'Arregla todos los molinos', 'Fix every windmill', () => [K.Cosas.EMBUDOS.filter((m) => m.abierto).length, K.Cosas.EMBUDOS.length]),
    son('COFRES', 'Bajo llave', 'Under Lock', 'Abre todos los cofres', 'Open every chest', () => [K.Cosas.COFRES.filter((c) => c.abierto).length, K.Cosas.COFRES.length]),
    son('ORO_100', 'Dedos de oro', 'Golden Fingers', 'Arranca 100 matas de oro', 'Pull 100 golden tufts', () => [q.oro, 100]),
    son('TOPO', 'Te pillé', 'Gotcha', 'Atrapa un topo', 'Catch a mole', () => q.topos > 0),
    son('TOPO_25', 'Cazatopos', 'Mole Patrol', 'Atrapa 25 topos', 'Catch 25 moles', () => [q.topos, 25]),
    son('DIENTE', 'Sopla', 'Make a Wish', 'Revienta un diente de león', 'Burst a dandelion', () => q.dientes > 0),
    son('CADENA_4', 'Reacción en cadena', 'Chain Reaction', 'Revienta 4 dientes de león de un golpe', 'Burst 4 dandelions in one go', () => [q.cadena, 4]),
    son('FIGURA', 'Algo brilla', 'Something Shiny', 'Encuentra una figurita', 'Find a figurine', () => q.figuras.length > 0),
    son('FIGURAS_20', 'Vitrina', 'Showcase', 'Encuentra 20 figuritas', 'Find 20 figurines', () => [q.figuras.length, 20]),
    son('FIGURAS_TODAS', 'No falta ninguna', 'None Missing', 'Encuentra todas las figuritas', 'Find every figurine', () => [q.figuras.length, K.Hallazgos ? K.Hallazgos.lista.length : 99]),
    son('MEJORA_TOPE', 'Hasta arriba', 'Maxed Out', 'Lleva una mejora al máximo', 'Max out an upgrade', () => E.lista.some((m) => m.tope > 1 && E.nivel[m.id] >= m.tope)),
    son('MONEDAS_1M', 'Primer millón', 'First Million', 'Gana 1.000.000 de monedas', 'Earn 1,000,000 coins', () => [E.ganadas, 1e6]),
    son('MONEDAS_1B', 'Oro verde', 'Green Gold', 'Gana mil millones de monedas', 'Earn a billion coins', () => [E.ganadas, 1e9]),
    son('ESTACION', 'Vuelve a crecer', 'It Grows Back', 'Empieza otra estación', 'Begin a new season', () => E.vuelta() >= 1),
    son('ANIO', 'Un año entero', 'A Full Year', 'Completa las cuatro estaciones', 'Complete all four seasons', () => [E.vuelta(), 4]),
  ];
  let ya = {}; try { ya = JSON.parse(K.Plat.lee(CLAVE)) || {}; } catch (e) { /* ninguno todavía */ }
  G.tiene = (id) => !!ya[id];
  G.cuantos = () => G.lista.filter((l) => ya[l.id]).length;
  /** Vuelve a avisar a la tienda de los que ya se tienen, por si se ganaron sin conexión. */
  G.repite = () => { for (const l of G.lista) if (ya[l.id]) K.Plat.logro(l.id); };
  G.mira = function () { let hay = false; for (const l of G.lista) if (!ya[l.id] && l.si()) { ya[l.id] = 1; hay = true; K.Plat.logro(l.id); G.oye(l); } if (hay) K.Plat.escribe(CLAVE, JSON.stringify(ya)); };
  G.anda = (dt) => { if (!K.Demo.si && (reloj += dt) > 1) { reloj = 0; G.mira(); } };
})();
