/* Preventivo AGDP: web instalable del checklist pre-campaña.
 * Técnico: carga el checklist con o sin señal; la cola lo envía a Apps Script cuando hay conexión.
 * Soporte: lista y valida. El rol lo define el servidor al ingresar. */
'use strict';

const CFG = window.PREVENTIVO_CONFIG;
const TIPOS = {PREVENTIVO:'Preventivo', INSTALACION:'Instalación nueva'};
// tipo: el ítem aparece solo en ese tipo de trabajo; sin tipo, en los dos. El número se calcula al mostrar.
// Foto: [clave, texto, {ej: foto de ejemplo, enc: cómo encuadrarla, ini: foto de cómo se encontró (solo Preventivo; destraba el resto del punto)}].
// sinRes: punto sin resultado OK/Falla. pregs: preguntas; con la respuesta "malo" el punto es Falla y puede pedir foto y texto.
// Resultado = cómo lo encontró (OK bien, FALLA con falla, NA no verificado); siempre lo deja andando. quedo:false evita la foto de cómo quedó con falla. fotosFin: fotos que van después del video.
const VIDEO_CABLE_AZUL = 'https://drive.google.com/file/d/12hmM7Nl4CUu1UfhIVKlX1RoUuHJhzIyJ/view';
const ITEMS = [
  {k:'carga', t:'Carga de la tablet', crit:'Seguí con la tablet que usaste para la foto de la pantalla INFO. Enchufá el cargador del equipo en la ficha hembra y su cable en la tablet: tiene que mostrar que carga. Si no carga, probá con otro cargador o cable; lo que cambies, marcalo en Repuestos. No midas la ficha hembra con el tester: se puede hacer un corto.',
    fotos:[['carga','Foto de la tablet cargando',{enc:'Con el cargador enchufado: que se vea el ícono o el aviso de carga.'}]]},
  {k:'icaja', tipo:'INSTALACION', sinNA:true, t:'Instalación de la caja', crit:'Caja Corvus fijada, con los conectores hacia abajo y protegida del agua y de golpes.', fotos:[['icaja','Foto de la caja instalada']]},
  {k:'itab', tipo:'INSTALACION', sinNA:true, t:'Instalación de la tablet', crit:'Holder firme en la cabina, tablet a la vista del operario y cargador conectado.', fotos:[['itab','Foto de la tablet instalada en la cabina']]},
  {k:'isens', tipo:'INSTALACION', sinNA:true, t:'Instalación del sensor', crit:'Sensor fijado según el mecanismo de descarga y con su cable sujeto.', fotos:[['isens','Foto del sensor instalado']]},
  {k:'icabl', tipo:'INSTALACION', sinNA:true, t:'Cableados', crit:'Alimentación, cable de celdas y cable del sensor sujetos, sin tramos sueltos ni roces.', fotos:[['icabl','Foto del recorrido del cableado']]},
  {k:'alim', t:'Alimentación de 12 V', crit:'Revisá el cableado desde la bornera hasta la caja Corvus antes de desconectar nada.<span class="polrow"><span class="pol pos">+</span><b>Positivo:</b> cable <i class="cc" style="background:#d32f2f"></i>rojo o <i class="cc" style="background:#4fb3e8"></i>azul/celeste</span><span class="polrow"><span class="pol neg">−</span><b>Negativo:</b> cable <i class="cc" style="background:#1f1f1f"></i>negro o <i class="cc" style="background:#7a4a24"></i>marrón</span>Sin empalmes con cinta, cables pelados ni fichas flojas. Medí con el tester en la ficha de entrada a la caja: entre 11,5 y 14 V. Si algo estaba mal, marcá Lo encontré con falla y corregilo.',
    fotos:[['abor','Foto de la bornera donde toma los 12 V',{enc:'De cerca: que se lea el + y el − y qué cable va en cada uno.'}],['ahem','Foto de la ficha hembra del cargador',{enc:'De cerca: el estado de la ficha y de los cables.'}],['aext','Foto de la unión con el alargue',{enc:'La unión completa, ficha o empalme.'}],['aent','Foto de la ficha de alimentación enchufada en la caja Corvus',{enc:'De cerca, como estaba enchufada.'}],
      ['atest','Foto del tester midiendo en la ficha de entrada a la caja',{enc:'Que se lea el número del tester y se vean las puntas en la ficha.'}]],
    medida:{campo:'tension', campoFin:'tensionFin', label:'Tensión en la ficha de entrada a la caja Corvus', labelFin:'Tensión después del arreglo, en la misma ficha', unidad:'V', min:11.5, max:14},
    quedoFoto:['alimq', 'Foto del tester midiendo después del arreglo', {enc:'Que se lea el número del tester y se vean las puntas en la ficha.'}],
    na:{txt:'No se puede probar: no está el tractor', hint:'La alimentación del tractor queda sin verificar: que el resto funcione con otra fuente no garantiza que funcione al conectarlo al tractor. Avisale al cliente que es por no tenerlo disponible; queda escrito arriba de su firma. Alimentá el equipo con otra fuente de 12 V en buen estado y seguí con el resto de las pruebas.',
      foto:['afuente','Foto de la fuente con la que alimentaste el equipo',{enc:'Que se vea la fuente y la conexión a la ficha de entrada de la caja.'}]},
    pregs:[{campo:'polaridad', dato:'responder si la polaridad estaba bien', pregunta:'¿Positivo y negativo estaban bien en la bornera?', ops:[['SI','Sí'],['NO','No, invertidos']], malo:'NO'}], quedo:true},
  {k:'conec', sinNA:true, t:'Caja Corvus: luces, pines de celdas y cable azul', crit:'Con la caja encendida: el pulsador debajo de la caja tiene que estar hundido y con la luz verde encendida. Después abrí la caja, mirá las luces, revisá los pines de la entrada de celdas y probá el cable azul con la tablet al lado. Al cerrarla, verificá que quede bien hermética y sin aberturas en los costados.',
    fotos:[['lltolva','Foto de la caja Corvus instalada, de frente',{ini:true, enc:'A unos pasos: que se vea la caja montada en la monotolva y cómo está puesta. No hace falta la tolva entera.'}],
      ['llcost','Foto de la caja Corvus instalada, de costado',{ini:true, enc:'A unos pasos, desde el costado: que se vea cómo está fijada y por dónde salen los cables.'}],
      ['cjcerr','Foto de la caja cerrada, como la encontraste',{ini:true, enc:'Antes de abrirla: la tapa, los 4 tornillos y los cables que entran.'}],
      ['cjbtn','Foto del pulsador de encendido',{ej:'ejemplos/pulsador.jpg', enc:'Debajo de la caja: el pulsador hundido y con la luz verde encendida.'}],
      ['cjint','Foto de la caja abierta y encendida',{ej:'ejemplos/caja-interior.jpg', enc:'Una sola foto con toda la placa, los cables y las luces encendidas: dos verdes en la placa (una fija y otra que titila) y una roja fija atrás del módulo Bluetooth. Se busca humedad, tierra, cables sueltos o soldaduras sin silicona.'}],
      ['cjpin','Foto de los pines de la entrada de celdas',{ej:'ejemplos/pines-celda.jpg', enc:'Desenchufá el cable de celdas. De frente y de cerca: los 4 pines a la misma altura.'}]],
    pregs:[{campo:'pulsador', dato:'responder si el pulsador estaba hundido y con luz verde', pregunta:'¿El pulsador estaba hundido y con la luz verde encendida?', ops:[['SI','Sí'],['NO','No']], malo:'NO'},
      {campo:'pines', dato:'responder si los pines están parejos y sin juego', pregunta:'Tocá cada pin. ¿Están todos a la misma altura y sin juego?', ops:[['SI','Sí'],['NO','No: hundido o con juego']], malo:'NO'},
      {campo:'limpia', dato:'confirmar que pasaste limpiacontactos', pregunta:'¿Pasaste limpiacontactos en los pines y en la ficha, y la dejaste secar antes de enchufar?', ops:[['SI','Sí']]}],
    video:'vconec', videoTxt:'Video: tablet al lado de la caja abierta mientras movés el cable azul de adentro y la ficha de afuera. Los kg no se mueven.', instructivo:VIDEO_CABLE_AZUL,
    antes:{campo:'conecMovia', pregunta:'¿Los kg se movían al mover el cable azul?', video:'vconeca', txt:'Video ANTES de arreglar: los kg se mueven al mover el cable', txtDespues:'Video DESPUÉS de arreglar: los kg ya no se mueven'}, quedo:false,
    fotosFin:[['cjtapa','Foto de la caja cerrada y sellada',{enc:'Tapa con los 4 tornillos ajustados, junta en su lugar, bien hermética y sin aberturas en los costados, con fichas y prensacables ajustados.'}]],
    pregsFin:[{campo:'cjsell', dato:'confirmar que la caja quedó bien hermética', pregunta:'¿La caja quedó cerrada, bien hermética y sin aberturas en los costados ni lugar por donde entre agua?', ops:[['SI','Sí']]}]},
  {k:'sens', t:'Sensor inductivo', crit:'Antes, en la tablet elegí el establecimiento, el lote no identificado y el destino MANTENIMIENTO. Después, sin tocar nada: abrí el tubo y filmá la tablet para ver si aparece la etiqueta Automática. Después revisá la colocación: firme, sin juego y a 0,3 a 0,5 cm de la chapa testigo. Si la luz roja no enciende, sacalo del soporte y acercale un metal al cabezal. Si sigue sin encender, cambialo por un repuesto y probalo.',
    fotos:[['vsens0','Video: abrí el tubo como lo encontraste y filmá si aparece Automática en la tablet',{ini:true, video:true}],
      ['senscol','Foto de la colocación del sensor',{enc:'De costado: que se vea el soporte y la distancia entre el cabezal y la chapa testigo.'}],
      ['sensled','Foto del sensor con la luz roja encendida',{enc:'Con la chapa testigo frente al cabezal: que se vea la luz roja.'}]],
    pregs:[{campo:'sensAuto', dato:'responder si apareció Automática al abrir el tubo', pregunta:'Al abrir el tubo, ¿apareció Automática?', ops:[['SI','Sí'],['NO','No']], malo:'NO'},
      {campo:'sensFirme', dato:'responder si el sensor está firme', pregunta:'¿El sensor está firme en el soporte, sin juego?', ops:[['SI','Sí'],['NO','No, tenía juego']], malo:'NO'},
      {campo:'sensLuz', dato:'responder si enciende la luz roja', pregunta:'¿Enciende la luz roja con la chapa testigo enfrente?', ops:[['SI','Sí'],['NO','No: fuera del soporte con metal tampoco']], malo:'NO'}],
    medida:{campo:'sensDist', campoFin:'sensDistFin', label:'Distancia entre el cabezal y la chapa testigo', labelFin:'Distancia después del arreglo', unidad:'cm', min:0.3, max:0.5}, quedo:true,
    quedoFoto:['sensq', 'Foto de la colocación después del arreglo', {enc:'De costado: el soporte y la distancia entre el cabezal y la chapa testigo.'}]},
  {k:'desc', t:'Descarga automática de prueba', crit:'Al mover el tubo o el volquete, aparece la etiqueta Automática y la descarga cierra sola. Destino MANTENIMIENTO.', fotos:[['disp','Foto del DISPLAY con la etiqueta Automática']], prueba:true, quedo:false},
  {k:'deriv', sinNA:true, t:'Caja derivadora de celdas', crit:'Aislada del agua, sin conectores flojos adentro. Con golpes secos, el peso no cambia. Si el sello o la junta están dañados, se sella. Al cerrarla tiene que quedar estanca: no debe entrar agua.',
    fotos:[['deriv0','Foto de la caja derivadora cerrada, como la encontraste',{ini:true, enc:'Antes de abrirla: tapa, prensacables y sellado.'}],['deriv1','Foto del interior de la caja destapada',{enc:'Toda la caja abierta: conectores, cables y si hay agua, humedad o tierra.'}],['deriv2','Foto de la caja cerrada y sellada',{enc:'Tapa, prensacables y sellado: que no pueda entrar agua.'}]], sellado:true},
  {k:'bal', sinNA:true, t:'Balanza estable y cero', crit:'Etiqueta Estable encendida, sin alerta CELDA DESCONECTADA, cero correcto. El peso reacciona a una carga y vuelve a Estable.', fotos:[['cab','Foto de la pantalla de la tablet con el peso (parte de arriba)']]},
  {k:'fant', t:'Neto de descarga en vacío', crit:'Con el destino MANTENIMIENTO elegido en la tablet y la tolva parada y vacía, abrí el tubo como si fuera una descarga y cerralo: el neto tiene que quedar en 0 kg (ideal: 0 a 20 kg; aceptable: menos de 40 kg).', fotos:[], video:'vfant', videoTxt:'Video: abrí y cerrá el tubo con la tablet a la vista', kg:true, quedo:false,
    videoFin:{video:'vfantq', txtAntes:'Video ANTES de arreglar: abrí y cerrá el tubo; se ve cuánto cambia el neto', txt:'Video DESPUÉS de arreglar: abrí y cerrá el tubo; el neto casi no cambia'}},
  {k:'cam', opcional:true, sinNA:true, quedo:false, t:'Cámara (opcional)', crit:'Opcional. Con la tolva parada y el tubo abierto, la salida del tubo se ve bien en la pestaña CAMARA. Si el equipo no tiene cámara, marcá No tiene cámara. Si no la revisaste, dejalo sin marcar.',
    fotos:[['cam','Foto de la pestaña CAMARA con el tubo abierto',{enc:'Que se vea la salida del tubo en la pantalla.'}]], ops:[['OK','Funciona bien'],['FALLA','Con falla'],['NO_TIENE','No tiene cámara']]},
  {k:'otras', sinRes:true, otras:true, t:'Otras fallas detectadas', crit:'Si encontraste otra falla que no entra en los puntos anteriores, describila y agregá las fotos que quieras (opcional). Por ejemplo: cable azul de celdas en mal estado.', fotos:[],
    pregs:[{campo:'adulterado', tipo:'PREVENTIVO', dato:'responder si encontraste algo adulterado', pregunta:'En todo el equipo, ¿encontraste algo adulterado, puenteado, mal puesto o roto?', ops:[['SI','Sí'],['NO','No']], malo:'SI', foto:['lladult','Foto de lo que encontraste',{enc:'De cerca, antes de arreglarlo.'}], texto:['adultDesc','Qué encontraste']}]},
  {k:'fin', sinRes:true, t:'Cómo quedó', crit:'Al terminar, con todo cerrado y enchufado.', fotos:[['fintolva','Foto de la caja Corvus instalada al terminar, de frente',{enc:'El mismo encuadre que la foto de frente del punto Caja Corvus.'}]]},
];
const itemsDe = tipo => ITEMS.filter(it => !it.tipo || it.tipo === tipo);
// Versión del formulario: los borradores sin v (v1) no exigen las reglas que se agregaron después.
const v2 = f => (f.v || 1) >= 2;
// Foto de la pantalla INFO: acredita el BTH, el peso y si está conectada la celda. Va en la sección Equipo.
const FOTO_INFO = ['info', 'Foto de la pantalla CONFIGURACION → INFO', {enc:'Prendé la caja y la tablet, abrí la app de Corvus y entrá a CONFIGURACION → INFO. Que se vea el Cód. Balanza (BTH) y la barra de arriba (peso, conexión de celdas y alertas).'}];
// Fotos que pide un punto según el tipo de trabajo y sus respuestas, en el orden en que se sacan.
const fotosIniciales = (it, tipo) => tipo === 'PREVENTIVO' ? it.fotos.filter(x => x[2] && x[2].ini) : [];
// Preguntas del punto que aplican a este tipo de trabajo.
const pregsDe = (it, f, fin) => ((fin ? it.pregsFin : it.pregs) || []).filter(q => !q.tipo || q.tipo === f.tipo);
const fotoQuedo = it => it.quedoFoto || [it.k + 'q', 'Foto de cómo quedó después del arreglo, andando'];
function fotosDe(it, f){
  if(it.opcional && !['OK','FALLA'].includes(f.r[it.k])) return [];
  if(f.r[it.k] === 'NA') return it.na && it.na.foto ? [it.na.foto] : [];
  const base = it.fotos.filter(x => !(x[2] && x[2].ini) || f.tipo === 'PREVENTIVO'), out = base.slice();
  pregsDe(it, f).forEach(q => { if(q.foto && f[q.campo] === q.malo) out.push(q.foto); });
  (it.fotosFin || []).forEach(x => out.push(x));
  if(!it.sinRes && it.quedo !== false && f.r[it.k] === 'FALLA') out.push(fotoQuedo(it));
  return out;
}
const rotuloFoto = k => { if(k === 'info') return FOTO_INFO[1];
  for(const it of ITEMS){ const x = [...it.fotos, ...(it.fotosFin || []), ...(it.quedoFoto ? [it.quedoFoto] : []), ...(it.na && it.na.foto ? [it.na.foto] : []), ...(it.pregs || []).filter(q => q.foto).map(q => q.foto)].find(y => y[0] === k);
  if(x) return x[1]; if(k === it.k + 'q') return 'Cómo quedó: ' + it.t; if(k === it.video) return 'Video: ' + it.t; if(it.antes && k === it.antes.video) return 'Video antes: ' + it.t;
  if(it.videoFin && k === it.videoFin.video) return 'Video después del arreglo: ' + it.t; } return k === 'firma' ? 'Firma' : k; };
// Puntos que quedaron sin verificar (NA): van arriba de la firma y en el informe del cliente.
const salvedades = f => itemsDe(f.tipo).map((it, i) => ({it, n: i + 1})).filter(({it}) => !it.sinRes && f.r[it.k] === 'NA')
  .map(({it, n}) => ({k: it.k, n, t: it.t, motivo: it.na ? '' : (f['nv_' + it.k] || '').trim()}));
// Si cambia lo que quedó sin verificar después de firmar, la firma deja de valer.
const firmaClave = (f = S.form) => JSON.stringify(salvedades(f).map(x => [x.k, x.motivo]));
const firmaDesactualizada = f => !!f && v2(f) && !!f.firma && f.firmaNA !== firmaClave(f);
const AVISO_REFIRMA = 'Cambió lo que quedó sin verificar: que el cliente firme de nuevo.';
const TXT_TRACTOR = 'El cliente no tuvo el tractor disponible: la alimentación del equipo desde el tractor quedó sin verificar. Que el resto haya funcionado con otra fuente no garantiza que funcione al conectarlo al tractor.';
const nvboxHTML = xs => `<div class="nvbox"><div class="nvt">Quedó sin verificar</div><ul>${xs.map(x => `<li><b>${x.n}. ${esc(x.t)}:</b> ${x.k === 'alim' ? TXT_TRACTOR : esc(x.motivo || 'sin motivo cargado')}</li>`).join('')}</ul>
  <p>Con su firma, el cliente toma conocimiento de que estos puntos no se verificaron.</p></div>`;
const REPUESTOS = ['Cargador','Sensor','Cable de alimentación','Cable de celdas','Cable de cámara','Caja Corvus','Placa electrónica','Módulo Bluetooth','Tablet'];

const S = {
  sesion: leerJSON('sesion'), pant: 'lista', form: null, err: [], loginErr: '', cargando: false,
  red: navigator.onLine, mios: leerJSON('mios') || [], casos: [], pendientes: 0, pendKb: 0, colaError: '',
  subidaProg: null, subidaActual: null, colaIdx: {}, colaClaveIdx: {}, procClave: null, iosBannerOculto: !!leerJSON('iosBannerOculto'),
  sop: {lista: [], sel: null, error: '', cargando: false, vistos: {}, imprimiendo: false},
};

/* ---------- Entorno ---------- */
const esIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esStandalone = () => !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));

/* ---------- Utilidades ---------- */
function leerJSON(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } }
function guardarJSON(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ahora = () => new Date().toISOString();
// Hora de la descarga de prueba: la de la foto del DISPLAY, para que Soporte la busque en AGDP Web sin que el técnico la escriba.
const horaPrueba = f => { const it = ITEMS.find(x => x.prueba), c = it && f.cap[it.fotos[0][0]];
  return c ? new Date(c.hora).toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit', hour12:false, timeZone:'America/Argentina/Buenos_Aires'}) : (f.hora || ''); };
const fechaCorta = iso => { if(!iso) return '—'; const d = new Date(iso); return isNaN(d) ? esc(String(iso)) : d.toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); };
// Día del trabajo para que Soporte filtre en AGDP Web. La hora de la foto no sirve: el técnico la saca a destiempo.
const diaCorto = iso => { const d = new Date(iso); return !iso || isNaN(d) ? '—' : d.toLocaleDateString('es-AR', {day:'2-digit', month:'2-digit', timeZone:'America/Argentina/Buenos_Aires'}); };
const kbDe = b64 => Math.max(1, Math.round(b64.length * 3 / 4 / 1024));
const nuevoId = () => 'pv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
const b64ABlob = (b64, mime = 'application/octet-stream') => {
  const bin = atob(b64), len = bin.length, u8 = new Uint8Array(len);
  for(let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], {type: mime});
};
const blobAB64 = blob => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1] || '');
  r.onerror = () => {
    const err = new Error((r.error && r.error.message) || 'No se pudo leer el archivo del celular.');
    err.lectura = true;
    rej(err);
  };
  r.readAsDataURL(blob);
});
const fmtMb = bytes => (Math.max(0, Number(bytes) || 0) / 1048576).toFixed(1).replace('.', ',');
function fmtEta(ms){
  if(!ms || !isFinite(ms) || ms <= 0) return '';
  const seg = Math.round(ms / 1000);
  if(seg < 45) return seg + ' s';
  return Math.max(1, Math.round(seg / 60)) + ' min';
}
const horaCorta = ms => { const d = new Date(ms); return isNaN(d) ? '' : d.toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit', hour12:false}); };
function extDeMime(mime){
  const m = String(mime || '').toLowerCase();
  if(m.includes('quicktime')) return '.mov';
  if(m.includes('webm')) return '.webm';
  if(m.includes('jpeg') || m.includes('jpg')) return '.jpg';
  if(m.includes('png')) return '.png';
  return '.mp4';
}
function fechaArchivo(iso){
  const d = iso ? new Date(iso) : new Date(), dt = isNaN(d) ? new Date() : d;
  const p = n => String(n).padStart(2, '0');
  return dt.getFullYear() + p(dt.getMonth() + 1) + p(dt.getDate()) + '-' + p(dt.getHours()) + p(dt.getMinutes());
}
function nombreArchivoCopia(bth, clave, iso, mime){
  return `${bth ? 'B-T-H-' + bth : 'equipo'}_${clave || 'archivo'}_${fechaArchivo(iso)}${extDeMime(mime)}`;
}
function descargarBlob(blob, nombre){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.target = '_blank';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const copiasCache = new Map();
function clavesCopiaActivas(){
  const activas = new Set();
  if(S.form && S.form.cap){
    Object.values(S.form.cap).forEach(c => { if(c && c.blobKey) activas.add(c.blobKey); });
  }
  if(panelPendOv && panelPendItems){
    panelPendItems.forEach(x => { if(x && x.blobKey) activas.add(x.blobKey); });
  }
  return activas;
}
function podarCopiasCache(){
  const activas = clavesCopiaActivas();
  for(const k of copiasCache.keys()){
    if(!activas.has(k)) copiasCache.delete(k);
  }
}
function precargarCopia(blobKey, nombre, mime, onListo){
  if(!blobKey) return null;
  const ex = copiasCache.get(blobKey);
  if(ex){
    if(ex.estado === 'listo' && onListo) onListo(ex);
    else if(ex.promesa && onListo) ex.promesa.then(() => { if(copiasCache.get(blobKey) === ex && ex.estado === 'listo') onListo(ex); });
    return ex;
  }
  const entry = {estado:'cargando', file:null, blob:null, nombre, promesa:null};
  entry.promesa = blobLeer(blobKey).then(b => {
    if(copiasCache.get(blobKey) !== entry){ entry.estado = 'descartado'; return; }
    if(!b){ entry.estado = 'error'; return; }
    const tipo = mime || b.type || 'application/octet-stream';
    entry.blob = b;
    entry.file = new File([b], nombre, {type: tipo});
    entry.estado = 'listo';
    if(onListo) onListo(entry);
  }).catch(() => { entry.estado = 'error'; });
  copiasCache.set(blobKey, entry);
  return entry;
}
function compartirCopiaSync(blobKey, nombre, mime, btnEl){
  if(!blobKey) return;
  const entry = copiasCache.get(blobKey);
  if(entry && entry.estado === 'listo' && entry.file){
    if(navigator.canShare && navigator.canShare({files:[entry.file]})){
      navigator.share({files:[entry.file]}).catch(err => {
        if(err && err.name === 'AbortError') return;
        descargarBlob(entry.blob || entry.file, entry.nombre);
      });
      return;
    }
    descargarBlob(entry.blob || entry.file, entry.nombre);
    return;
  }
  if(btnEl) btnEl.textContent = 'Preparando…';
  const e = precargarCopia(blobKey, nombre, mime, () => {
    if(btnEl && btnEl.isConnected) btnEl.textContent = 'Compartir copia';
  });
  if(e && e.promesa) e.promesa.then(() => {
    if(e.estado === 'error'){
      if(btnEl && btnEl.isConnected) btnEl.textContent = 'Guardar copia';
      mostrarAviso('No se encontró el archivo en este celular.');
    }
  });
}

/* ---------- Modales propios (sin alert/confirm nativos) ---------- */
function mostrarAviso(msg, txtOk = 'Entendido'){
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'modalov';
    ov.innerHTML = `<div class="modalcaja" role="alertdialog" aria-modal="true"><div class="modaltxt">${esc(msg)}</div><div class="modalbtns"><button class="btn ok" data-modal="ok">${esc(txtOk)}</button></div></div>`;
    const cerrar = () => { ov.remove(); res(); };
    ov.onclick = ev => { if(ev.target === ov || ev.target.closest('[data-modal="ok"]')) cerrar(); };
    document.body.appendChild(ov);
    const b = ov.querySelector('[data-modal="ok"]'); if(b) b.focus();
  });
}
function pedirConfirm(msg, txtOk = 'Confirmar', txtCancel = 'Cancelar'){
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'modalov';
    ov.innerHTML = `<div class="modalcaja" role="dialog" aria-modal="true"><div class="modaltxt">${esc(msg)}</div><div class="modalbtns"><button class="btn sec2" data-modal="cancel">${esc(txtCancel)}</button><button class="btn ok" data-modal="ok">${esc(txtOk)}</button></div></div>`;
    const cerrar = v => { ov.remove(); res(v); };
    ov.onclick = ev => {
      if(ev.target === ov || ev.target.closest('[data-modal="cancel"]')) cerrar(false);
      else if(ev.target.closest('[data-modal="ok"]')) cerrar(true);
    };
    document.body.appendChild(ov);
    const b = ov.querySelector('[data-modal="ok"]'); if(b) b.focus();
  });
}
let toastTimer = null;
function mostrarToast(msg, tipo = '', ms = 3000){
  let el = $('#toast');
  if(!el){
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  clearTimeout(toastTimer);
  el.textContent = msg;
  el.className = 'toast' + (tipo ? ' ' + tipo : '') + ' show';
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    toastTimer = null;
  }, ms);
}

/* ---------- IndexedDB: cola de envíos, borrador y blobs ---------- */
let dbInst = null, dbAbriendo = null;
function abrirDB(){
  if(dbInst) return Promise.resolve(dbInst);
  if(dbAbriendo) return dbAbriendo;
  dbAbriendo = new Promise((res, rej) => {
    const r = indexedDB.open('preventivo', 2);
    let blockTimer = null, settled = false;
    const limpiar = () => { if(blockTimer){ clearTimeout(blockTimer); blockTimer = null; } };
    r.onupgradeneeded = () => {
      const d = r.result;
      if(!d.objectStoreNames.contains('cola')) d.createObjectStore('cola', {keyPath:'k', autoIncrement:true});
      if(!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      if(!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
    };
    r.onsuccess = () => {
      limpiar();
      const d = r.result;
      if(settled){ d.close(); return; }
      settled = true;
      dbInst = d; dbAbriendo = null;
      d.onclose = () => { if(dbInst === d) dbInst = null; };
      d.onversionchange = () => { d.close(); if(dbInst === d) dbInst = null; };
      res(d);
    };
    r.onerror = () => {
      limpiar();
      if(settled) return;
      settled = true;
      dbAbriendo = null; rej(r.error);
    };
    r.onblocked = () => {
      if(settled || blockTimer) return;
      blockTimer = setTimeout(() => {
        blockTimer = null;
        if(settled) return;
        settled = true;
        dbAbriendo = null;
        rej(new Error('Cerrá otras pestañas abiertas de la app para continuar.'));
      }, 5000);
    };
  });
  return dbAbriendo;
}
async function idb(stores, mode, fn){
  const run = async () => {
    const d = await abrirDB();
    return new Promise((res, rej) => {
      let t, req;
      try{
        t = d.transaction(stores, mode);
        req = fn(Array.isArray(stores) ? t : t.objectStore(stores));
      }
      catch(e){ return rej(e); }
      t.oncomplete = () => res(req && 'result' in req ? req.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Transacción cancelada'));
    });
  };
  try{ return await run(); }
  catch(e){
    const msg = String(e && e.message || '');
    if(e && (e.name === 'InvalidStateError' || e.name === 'UnknownError' || /closing|closed|connection.*lost/i.test(msg))){
      try{ if(dbInst) dbInst.close(); }catch(_){}
      dbInst = null;
      return await run();
    }
    throw e;
  }
}
const colaTodos = () => idb('cola', 'readonly', s => s.getAll());
const colaAgregar = item => idb('cola', 'readwrite', s => s.add(item));
const colaBorrar = k => idb('cola', 'readwrite', s => s.delete(k));
const colaActualizar = item => idb('cola', 'readwrite', s => s.put(item));
const kvLeer = k => idb('kv', 'readonly', s => s.get(k));
const kvGuardar = (k, v) => idb('kv', 'readwrite', s => s.put(v, k));
const kvBorrar = k => idb('kv', 'readwrite', s => s.delete(k));
const kvCasosTodos = () => idb('kv', 'readonly', s => s.getAll(IDBKeyRange.bound('caso:', 'caso:\uffff')));
const blobKeyDe = (id, clave) => id + '/' + clave + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
async function blobGuardar(k, blob){
  try{
    return await idb('blobs', 'readwrite', s => s.put(blob, k));
  }catch(e){
    if(e && e.name === 'QuotaExceededError') throw e;
    if(blob && typeof blob.arrayBuffer === 'function'){
      let buf;
      try{ buf = await blob.arrayBuffer(); }
      catch(e2){
        const err = new Error('No se pudo leer el archivo del celular (' + (e2 && e2.name || e && e.name || 'error') + ').');
        err.lectura = true;
        throw err;
      }
      const copia = new Blob([buf], {type: blob.type || 'application/octet-stream'});
      return await idb('blobs', 'readwrite', s => s.put(copia, k));
    }
    throw e;
  }
}
const blobLeer = k => idb('blobs', 'readonly', s => s.get(k));
const blobBorrar = k => idb('blobs', 'readwrite', s => s.delete(k));
async function blobKeysEnUso(casoId, ignorarFormVivo){
  const usados = new Set();
  const cola = await colaTodos().catch(() => null);
  if(!cola) return null;
  cola.forEach(x => { if(x && x.blobKey) usados.add(x.blobKey); });
  if(casoId){
    if(!ignorarFormVivo && S.form && S.form.id === casoId && S.form.cap){
      Object.values(S.form.cap).forEach(c => { if(c && c.blobKey) usados.add(c.blobKey); });
    }
    const ERR = Symbol('kvErr');
    const caso = await kvLeer('caso:' + casoId).catch(() => ERR);
    if(caso === ERR) return null;
    if(caso && caso.cap){
      Object.values(caso.cap).forEach(c => { if(c && c.blobKey) usados.add(c.blobKey); });
    }
  }
  return usados;
}
async function borrarBlobSiLibre(blobKey, casoId){
  if(!blobKey) return;
  const usados = await blobKeysEnUso(casoId, false);
  if(!usados || usados.has(blobKey)) return;
  await blobBorrar(blobKey).catch(() => {});
}
async function borrarBlobsSiLibres(keys, casoId, ignorarFormVivo){
  const lista = [...new Set((keys || []).filter(Boolean))];
  if(!lista.length) return;
  const usados = await blobKeysEnUso(casoId, ignorarFormVivo);
  if(!usados) return;
  const libres = lista.filter(k => !usados.has(k));
  if(!libres.length) return;
  await idb('blobs', 'readwrite', st => { libres.forEach(k => st.delete(k)); }).catch(() => {});
}

/* ---------- Previews en memoria (ObjectURLs livianos) ---------- */
const previewUrls = new Map();
function setPreviewUrl(blobKey, blob){
  if(!blobKey || !blob) return '';
  const prev = previewUrls.get(blobKey);
  if(prev) URL.revokeObjectURL(prev);
  const u = URL.createObjectURL(blob);
  previewUrls.set(blobKey, u);
  return u;
}
function liberarPreviewKey(blobKey){
  const prev = previewUrls.get(blobKey);
  if(prev){ URL.revokeObjectURL(prev); previewUrls.delete(blobKey); }
}
function liberarPreviews(){
  previewUrls.forEach(u => URL.revokeObjectURL(u));
  previewUrls.clear();
  podarCopiasCache();
}
async function cargarPreviewsCaso(f){
  liberarPreviews();
  if(!f || !f.cap) return;
  const entradas = Object.entries(f.cap).filter(([, c]) => c && c.tipo === 'foto' && c.blobKey);
  await Promise.all(entradas.map(async ([, c]) => {
    const b = await blobLeer(c.blobKey).catch(() => null);
    if(b && S.form === f) setPreviewUrl(c.blobKey, b);
  }));
  if(esIOS() && !puedeGrabarEnApp() && S.form === f){
    Object.entries(f.cap).forEach(([clave, c]) => {
      if(c && c.tipo === 'video' && c.blobKey){
        precargarCopia(c.blobKey, nombreArchivoCopia(f.bth, clave, c.hora, c.mime), c.mime);
      }
    });
  }
}
function fotoSrcDe(c){
  if(!c) return '';
  if(c.blobKey){
    const u = previewUrls.get(c.blobKey);
    if(u) return u;
  }
  if(c.b64) return `data:${c.mime};base64,${c.b64}`;
  return '';
}

/* ---------- Servidor ---------- */
async function api(accion, datos, ms, signalExterno){
  if(!CFG.API_URL || CFG.API_URL.indexOf('http') !== 0) throw new Error('Falta configurar la URL del servidor.');
  // ms corta la espera: con señal débil el pedido puede quedar colgado minutos.
  const ctl = (ms || signalExterno) ? new AbortController() : null, t = ms ? setTimeout(() => ctl.abort(), ms) : 0;
  let onAbort = null;
  if(signalExterno){
    if(signalExterno.aborted) ctl.abort();
    else {
      onAbort = () => ctl.abort();
      signalExterno.addEventListener('abort', onAbort, {once:true});
    }
  }
  let r;
  try{
    r = await fetch(CFG.API_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify(Object.assign({accion, token: S.sesion && S.sesion.token}, datos || {}))});
  } finally {
    clearTimeout(t);
    if(signalExterno && onAbort) signalExterno.removeEventListener('abort', onAbort);
  }
  let j;
  try{ j = await r.json(); }
  catch(e){ const x = new Error('El servidor respondió con un error' + (r.status !== 200 ? ' (HTTP ' + r.status + ')' : '') + '. Se reintenta solo.'); x.servidor = true; throw x; }
  if(!j.ok){ const e = new Error(j.error || 'Error del servidor.'); e.servidor = true; e.sesionVencida = j.sesionVencida; e.reiniciarSubida = j.reiniciarSubida; throw e; }
  return j;
}

/* ---------- Cola ---------- */
const CHUNK_UMBRAL = 3 * 1024 * 1024;
const CHUNK_GRAN = 256 * 1024; // 256 KiB (múltiplo requerido por Drive resumable)
const CHUNK_MIN = 256 * 1024;  // 256 KiB
const CHUNK_MAX = 2 * 1024 * 1024; // 2 MiB
const CHUNK_INIT = 1024 * 1024; // 1 MiB
let procesando = false;
let colaPromesa = null, colaCtl = null, pausaPedida = false;
let pausaCola = Promise.resolve(), pausaActivas = 0;
let wakeLockSentinel = null, wakeLockGen = 0, wakeLockPendiente = false, subiendoChunked = false;

async function pedirWakeLock(){
  if(!('wakeLock' in navigator) || wakeLockSentinel || wakeLockPendiente || !subiendoChunked || pausaPedida || document.visibilityState !== 'visible') return;
  const gen = wakeLockGen;
  wakeLockPendiente = true;
  try{
    const s = await navigator.wakeLock.request('screen');
    wakeLockPendiente = false;
    if(gen !== wakeLockGen || !subiendoChunked || pausaPedida || document.visibilityState !== 'visible'){
      s.release().catch(() => {});
      return;
    }
    wakeLockSentinel = s;
    s.addEventListener('release', () => { if(wakeLockSentinel === s) wakeLockSentinel = null; });
  }catch(_){ wakeLockPendiente = false; }
}
function liberarWakeLock(){
  wakeLockGen++;
  const s = wakeLockSentinel;
  wakeLockSentinel = null;
  if(s) s.release().catch(() => {});
}
function conColaPausada(fn){
  pausaActivas++;
  pausaPedida = true;
  if(colaCtl) colaCtl.abort();
  liberarWakeLock();
  const prev = pausaCola;
  const run = prev.then(async () => {
    if(colaPromesa){ try{ await colaPromesa; }catch(_){} }
    return await fn();
  }).finally(() => {
    pausaActivas--;
    if(pausaActivas === 0){
      pausaPedida = false;
      procesarCola();
    }
  });
  pausaCola = run.catch(() => {});
  return run;
}
function bthDeCaso(id){
  if(S.form && S.form.id === id && S.form.bth) return S.form.bth;
  const m = S.mios.find(x => x.id === id);
  if(m && m.bth) return m.bth;
  const c = S.casos.find(x => x.id === id);
  return (c && c.bth) || '';
}
function indexarCola(xs){
  const idx = {}, claveIdx = {};
  (xs || []).forEach(x => {
    if(x && x.tipo === 'archivo' && x.payload && x.payload.clave){
      const ck = x.id + '|' + x.payload.clave;
      claveIdx[ck] = true;
      const full = ck + '|' + (x.payload.capturado || '');
      idx[full] = {k: x.k, offset: Number(x.offset) || 0, bytes: Number(x.bytes) || ((x.kb || 1) * 1024), error: x.error || '', proximo: x.proximo || 0};
    }
  });
  S.colaIdx = idx;
  S.colaClaveIdx = claveIdx;
}
function pintarSyncbar(){
  const sb = $('#syncbar');
  if(sb){
    sb.outerHTML = syncbarHTML();
    const n = $('#syncbar');
    if(n) n.onclick = ev => { ev.preventDefault(); accion(n.dataset.act); };
  }
}
async function contarCola(){
  const xs = await colaTodos();
  S.pendientes = xs.length; S.pendKb = xs.reduce((a, x) => a + (x.kb || 1), 0);
  indexarCola(xs);
  pintarSyncbar();
  if(S.pant === 'form' && S.form) pintarEstadosCapturas();
  refrescarPanelPendientesSiAbierto(xs);
  return xs;
}
// Espera tras un error del servidor: 30 s, 1, 2, 4… minutos, hasta 30 min. Evita resubir un video entero cada 30 s.
const esperaTrasError = n => Math.min(30 * 60000, 30000 * Math.pow(2, Math.max(0, n - 1)));
const ajustarChunkBytes = n => {
  const v = Math.floor((Number(n) || CHUNK_INIT) / CHUNK_GRAN) * CHUNK_GRAN;
  return Math.max(CHUNK_MIN, Math.min(CHUNK_MAX, v || CHUNK_MIN));
};
function colaActualizarSeguro(item){
  if(!item || item.k === undefined || item.k === null) return Promise.resolve();
  return idb('cola', 'readwrite', st => {
    const g = st.get(item.k);
    g.onsuccess = () => { if(g.result) st.put(item); };
  }).catch(e => {
    console.warn('No se pudo actualizar progreso en cola:', e);
  });
}
async function subirArchivoChunked(item, blob){
  const total = blob.size;
  const metaChunk = {
    id: item.payload.id, clave: item.payload.clave, item: item.payload.item,
    tipo: item.payload.tipo, mime: item.payload.mime, capturado: item.payload.capturado,
  };
  let chunkBytes = ajustarChunkBytes(item.chunkBytes || CHUNK_INIT);
  let offset = Math.max(0, Number(item.offset) || 0);
  let reinicios = 0, sinAvance = 0;
  const muestrasVel = [];
  const actualizarProg = (off, etaMs) => {
    const pct = off >= total ? 100 : Math.min(99, Math.round(100 * off / total));
    S.subidaProg = pct;
    if(S.subidaActual && S.subidaActual.k === item.k){
      S.subidaActual.offset = off;
      S.subidaActual.pct = pct;
      if(etaMs !== undefined) S.subidaActual.etaMs = etaMs;
    }
    const fk = item.id + '|' + item.payload.clave + '|' + (item.payload.capturado || '');
    if(S.colaIdx[fk]){ S.colaIdx[fk].offset = off; S.colaIdx[fk].bytes = total; }
    pintarSyncbar();
    if(S.pant === 'form' && S.form && S.form.id === item.id) pintarEstadosCapturas();
    refrescarPanelPendientesProgreso();
  };
  if(item.necesitaConsulta && item.sesionSubida){
    if(pausaPedida) return null;
    actualizarProg(offset, 0);
    colaCtl = new AbortController();
    try{
      const rc = await api('archivoChunk', {chunk: Object.assign({}, metaChunk, {
        total, sesionSubida: item.sesionSubida, consultar: true
      })}, 30000, colaCtl.signal);
      if(rc.completo){ actualizarProg(total, 0); return rc; }
      if(rc.recibido !== undefined){
        offset = Math.max(0, Number(rc.recibido) || 0);
        item.offset = offset;
      }
      if(rc.sesionSubida) item.sesionSubida = rc.sesionSubida;
      item.necesitaConsulta = false;
      await colaActualizarSeguro(item);
      actualizarProg(offset, 0);
    }catch(e){
      if(pausaPedida){
        if(item.sesionSubida){ item.necesitaConsulta = true; await colaActualizarSeguro(item); }
        return null;
      }
      if(e && e.reiniciarSubida){
        reinicios++;
        offset = 0; item.offset = 0; item.sesionSubida = null; item.necesitaConsulta = false;
        await colaActualizarSeguro(item);
      } else if(e && e.name === 'AbortError'){
        item.chunkBytes = Math.max(CHUNK_MIN, Math.floor(chunkBytes / 2 / CHUNK_GRAN) * CHUNK_GRAN || CHUNK_MIN);
        item.intentos = (item.intentos || 0) + 1;
        item.proximo = Date.now() + esperaTrasError(item.intentos);
        item.error = 'Señal lenta: se achica el bloque y reintenta solo.';
        await colaActualizarSeguro(item);
        e.timeout = true;
        throw e;
      } else {
        throw e;
      }
    }
  }
  while(offset < total){
    if(pausaPedida){
      if(item.sesionSubida){ item.necesitaConsulta = true; await colaActualizarSeguro(item); }
      return null;
    }
    let tam = Math.min(chunkBytes, total - offset);
    if(offset + tam < total){
      tam = Math.max(CHUNK_GRAN, Math.floor(tam / CHUNK_GRAN) * CHUNK_GRAN);
      if(offset + tam > total) tam = total - offset;
    }
    const fin = offset + tam;
    const ms = Math.max(45000, 30000 + Math.round(tam / 1024) * 45);
    const slice = blob.slice(offset, fin);
    const datos = await blobAB64(slice);
    if(pausaPedida){
      if(item.sesionSubida){ item.necesitaConsulta = true; await colaActualizarSeguro(item); }
      return null;
    }
    actualizarProg(offset);
    colaCtl = new AbortController();
    const t0 = Date.now();
    try{
      const r = await api('archivoChunk', {chunk: Object.assign({}, metaChunk, {
        total, offset, datos, sesionSubida: item.sesionSubida || ''
      })}, ms, colaCtl.signal);
      if(r.completo){ actualizarProg(total, 0); return r; }
      const recibido = r.recibido !== undefined ? Number(r.recibido) : fin;
      if(recibido <= offset){
        sinAvance++;
        offset = Math.max(0, recibido);
        item.offset = offset;
        item.sesionSubida = r.sesionSubida || item.sesionSubida || '';
        item.necesitaConsulta = false;
        await colaActualizarSeguro(item);
        if(sinAvance >= 2){
          const err = new Error('La subida no pudo avanzar; se reintenta después.');
          err.servidor = true;
          throw err;
        }
        continue;
      }
      const dt = Math.max(1, Date.now() - t0);
      muestrasVel.push({bytes: recibido - offset, ms: dt});
      if(muestrasVel.length > 4) muestrasVel.shift();
      let etaMs = 0;
      if(muestrasVel.length >= 2){
        const totB = muestrasVel.reduce((a, x) => a + x.bytes, 0);
        const totMs = muestrasVel.reduce((a, x) => a + x.ms, 0);
        if(totB > 0 && totMs > 0) etaMs = (total - recibido) / (totB / totMs);
      }
      sinAvance = 0;
      chunkBytes = ajustarChunkBytes(chunkBytes * 2);
      offset = recibido;
      item.offset = offset;
      item.sesionSubida = r.sesionSubida || item.sesionSubida || '';
      item.chunkBytes = chunkBytes;
      item.necesitaConsulta = false;
      await colaActualizarSeguro(item);
      actualizarProg(offset, etaMs);
    }catch(e){
      if(pausaPedida){
        if(item.sesionSubida){ item.necesitaConsulta = true; await colaActualizarSeguro(item); }
        return null;
      }
      if(e && e.name === 'AbortError'){
        item.chunkBytes = Math.max(CHUNK_MIN, Math.floor(chunkBytes / 2 / CHUNK_GRAN) * CHUNK_GRAN || CHUNK_MIN);
        item.necesitaConsulta = !!item.sesionSubida;
        item.intentos = (item.intentos || 0) + 1;
        item.proximo = Date.now() + esperaTrasError(item.intentos);
        item.error = 'Señal lenta: se achica el bloque y reintenta solo.';
        await colaActualizarSeguro(item);
        e.timeout = true;
        throw e;
      }
      if(e && e.reiniciarSubida && reinicios < 1){
        reinicios++; sinAvance = 0;
        offset = 0; item.offset = 0; item.sesionSubida = null; item.necesitaConsulta = false;
        await colaActualizarSeguro(item);
        continue;
      }
      if(e && e.reiniciarSubida){
        offset = 0; item.offset = 0; item.sesionSubida = null; item.necesitaConsulta = false;
        await colaActualizarSeguro(item);
      } else if(!e.servidor && !e.timeout && item.sesionSubida){
        item.necesitaConsulta = true;
        await colaActualizarSeguro(item);
      }
      throw e;
    }
  }
  return {ok: true, completo: true};
}
function procesarCola(forzar){
  if(procesando || pausaPedida || !S.sesion || S.sesion.rol !== 'TECNICO') return colaPromesa || Promise.resolve();
  procesando = true;
  const p = (async () => {
    const trabados = new Set(); // casos cuyo checklist no entró: sus archivos esperan
    try{
      for(const snap of await colaTodos()){
        if(pausaPedida) break;
        const item = await idb('cola', 'readonly', s => s.get(snap.k)).catch(() => null);
        if(!item) continue;
        if(trabados.has(item.id)) continue;
        if(!forzar && item.proximo && item.proximo > Date.now()){ trabados.add(item.id); continue; }
        colaCtl = new AbortController();
        try{
          let r;
          if(item.tipo === 'checklist'){
            S.subidaActual = {k: item.k, id: item.id, bth: bthDeCaso(item.id), rotulo: 'datos del checklist', bytes: 0, offset: 0, pct: 0, etaMs: 0};
            pintarSyncbar();
            r = await api('checklist', {checklist: item.payload}, 60000 + (item.kb || 1) * 20, colaCtl.signal);
          } else if(item.tipo === 'nota'){
            S.subidaActual = {k: item.k, id: item.id, bth: bthDeCaso(item.id), rotulo: 'nota', bytes: 0, offset: 0, pct: 0, etaMs: 0};
            pintarSyncbar();
            r = await api('nota', item.payload, 60000 + (item.kb || 1) * 20, colaCtl.signal);
          } else {
            let blob = item.blob || null;
            if(!blob && item.blobKey) blob = await blobLeer(item.blobKey).catch(() => null);
            // Cola legacy (versión anterior): si quedó trabado un video grande en Base64 (ej. 16.9 MB), migrarlo a Blob y subirlo en bloques.
            if(!blob && item.payload && item.payload.datos && (item.payload.datos.length * 3 / 4) > CHUNK_UMBRAL){
              try{ blob = b64ABlob(item.payload.datos, item.payload.mime || 'video/mp4'); }
              catch(e){ const err = new Error('No se pudo leer el archivo pendiente en la cola.'); err.lectura = true; throw err; }
              const bk = blobKeyDe(item.id, item.payload.clave || 'arch');
              await blobGuardar(bk, blob).then(async () => {
                item.blobKey = bk; item.bytes = blob.size;
                item.chunkBytes = item.chunkBytes || CHUNK_INIT;
                const pl = Object.assign({}, item.payload); delete pl.datos; item.payload = pl;
                await colaActualizarSeguro(item);
              }).catch(() => {});
            }
            const totalBytes = (blob && blob.size) || item.bytes || ((item.kb || 1) * 1024);
            const offIni = Math.max(0, Number(item.offset) || 0);
            S.subidaActual = {
              k: item.k, id: item.id, bth: bthDeCaso(item.id),
              clave: item.payload && item.payload.clave,
              rotulo: rotuloFoto((item.payload && item.payload.clave) || ''),
              bytes: totalBytes, offset: offIni,
              pct: totalBytes ? Math.min(99, Math.round(100 * offIni / totalBytes)) : 0,
              etaMs: 0,
            };
            pintarSyncbar();
            if(blob && blob.size > CHUNK_UMBRAL){
              subiendoChunked = true;
              pedirWakeLock();
              try{ r = await subirArchivoChunked(item, blob); }
              finally { subiendoChunked = false; liberarWakeLock(); }
              if(pausaPedida || !r) break;
            } else {
              if(pausaPedida) break;
              const datos = (item.payload && item.payload.datos) || (blob ? await blobAB64(blob) : '');
              if(pausaPedida) break;
              if(!datos){ const x = new Error(item.blobKey ? 'Falta el archivo en este celular.' : 'Archivo vacío en la cola.'); x.servidor = true; throw x; }
              const ms = 60000 + (item.kb || 1) * 20; // 1 min más 20 s por MB
              colaCtl = new AbortController();
              r = await api('archivo', {archivo: Object.assign({}, item.payload, {datos})}, ms, colaCtl.signal);
            }
          }
          await colaBorrar(item.k).catch(e => { console.warn('No se pudo borrar ítem de cola:', e); });
          if(item.blobKey){
            await borrarBlobSiLibre(item.blobKey, item.id);
            if(!clavesCopiaActivas().has(item.blobKey)) copiasCache.delete(item.blobKey);
          }
          actualizarMio(item.id, m => {
            if(item.tipo === 'checklist'){ m.estado = r.estado || m.estado; m.bthValido = r.bthValido; }
            else if(item.tipo === 'archivo'){
              m.subidas = [...new Set((m.subidas || []).concat(item.payload.clave))];
              m.subidasHora = m.subidasHora || {};
              if(item.payload && item.payload.capturado) m.subidasHora[item.payload.clave] = item.payload.capturado;
              if(r.estado) m.estado = r.estado;
            }
          });
          S.red = true; S.colaError = ''; S.subidaProg = null; S.subidaActual = null;
          if(esVideoItem(item)) mostrarToast('Video subido ✓', 'ok');
        }catch(e){
          S.subidaProg = null; S.subidaActual = null;
          if(pausaPedida){
            if(item.sesionSubida){ item.necesitaConsulta = true; await colaActualizarSeguro(item); }
            break;
          }
          if(e && e.sesionVencida){ S.colaError = 'La sesión venció: ingresá de nuevo para terminar de enviar.'; cerrarSesion(false); break; }
          if(e && e.timeout){
            S.colaError = item.error || 'Señal lenta: se achica el bloque y reintenta solo.';
            trabados.add(item.id);
            continue;
          }
          if(e && e.name === 'AbortError'){
            item.intentos = (item.intentos || 0) + 1;
            item.error = 'Señal lenta: se reintenta solo.';
            item.proximo = Date.now() + esperaTrasError(item.intentos);
            await colaActualizarSeguro(item);
            trabados.add(item.id);
            S.colaError = item.error;
            continue;
          }
          if(e && e.lectura){
            item.intentos = (item.intentos || 0) + 1;
            item.error = e.message || 'No se pudo leer el archivo del celular.';
            item.proximo = Date.now() + esperaTrasError(item.intentos);
            await colaActualizarSeguro(item);
            trabados.add(item.id);
            S.colaError = 'Un envío falló: ' + item.error;
            continue;
          }
          if(!e || !e.servidor){ S.red = false; break; }        // sin conexión: se reintenta después
          item.intentos = (item.intentos || 0) + 1; item.error = e.message; item.proximo = Date.now() + esperaTrasError(item.intentos);
          await colaActualizarSeguro(item);
          trabados.add(item.id);
          S.colaError = 'Un envío falló: ' + e.message;
        }
        await contarCola();
      }
    } finally {
      procesando = false;
      colaCtl = null;
      colaPromesa = null;
      subiendoChunked = false;
      S.subidaProg = null;
      S.subidaActual = null;
      liberarWakeLock();
      await contarCola();
      if(S.pant === 'lista') render();
    }
  })();
  colaPromesa = p;
  return p;
}
function mutarMios(fn){
  const actual = leerJSON('mios');
  if(Array.isArray(actual)) S.mios = actual;
  fn(S.mios);
  guardarJSON('mios', S.mios);
}
function actualizarMio(id, fn){
  mutarMios(mios => {
    const m = mios.find(x => x.id === id);
    if(m) fn(m);
  });
}

/* ---------- Fuente única de verdad (kv) y sincronización servidor → celular ---------- */
const ESTADOS_CERRADOS = new Set(['RECIBIDO', 'COMPLETO', 'OBSERVADO', 'VALIDADO']);
function calcularResumen(f, estadoForzado){
  const estado = estadoForzado || (f.resumen && f.resumen.estado) || (Object.keys(f.enviadas || {}).length ? 'INCOMPLETO' : 'SIN GUARDAR');
  const faltan = bthListo(f) && f.tipo ? faltantes(f).length : 0;
  const falta = faltan ? resumenFalta(f) : '';
  return {estado, faltan, falta};
}
function casoATarjeta(f){
  const res = f.resumen || calcularResumen(f);
  return {
    id: f.id, tipo: f.tipo || '', bth: f.bth || '', inicio: f.inicio || '',
    estado: res.estado || 'SIN GUARDAR', faltan: res.faltan || 0, falta: res.falta || '',
    ...(f.remoto ? {remoto: true} : {}),
  };
}
function upsertCasoMemoria(tarjeta){
  const idx = S.casos.findIndex(x => x.id === tarjeta.id);
  if(idx >= 0) S.casos[idx] = tarjeta;
  else S.casos.push(tarjeta);
}
const TAB_ID = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
const ABIERTO_TTL = 25000;
let abiertoTimer = null;
function leerAbiertos(){
  try{
    const raw = localStorage.getItem('casosAbiertos');
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  }catch(_){ return {}; }
}
function marcarCasoAbierto(id){
  clearInterval(abiertoTimer);
  abiertoTimer = null;
  const escribir = () => {
    try{
      const ahoraMs = Date.now();
      const map = leerAbiertos();
      Object.keys(map).forEach(k => {
        const v = map[k];
        if(!v || (ahoraMs - (v.ts || 0)) > ABIERTO_TTL || v.tab === TAB_ID) delete map[k];
      });
      if(id) map[id] = {tab: TAB_ID, ts: ahoraMs};
      if(Object.keys(map).length) localStorage.setItem('casosAbiertos', JSON.stringify(map));
      else localStorage.removeItem('casosAbiertos');
    }catch(_){}
  };
  escribir();
  if(id) abiertoTimer = setInterval(escribir, 10000);
}
function casoAbiertoEnOtraPestana(id){
  if(!id) return false;
  const v = leerAbiertos()[id];
  return !!(v && v.tab !== TAB_ID && (Date.now() - (v.ts || 0)) <= ABIERTO_TTL);
}
window.addEventListener('pagehide', () => marcarCasoAbierto(null));

async function leerHuerfanos(estricto = false){
  try{
    const xs = await kvLeer('huerfanos');
    return Array.isArray(xs) ? xs.filter(x => x && x.id) : [];
  }catch(e){
    if(estricto) throw e;
    return [];
  }
}
async function guardarHuerfanos(xs, estricto = false){
  const limpia = (xs || []).filter(x => x && x.id);
  try{
    if(limpia.length) await kvGuardar('huerfanos', limpia);
    else await kvBorrar('huerfanos');
  }catch(e){
    if(estricto) throw e;
  }
}
async function migrarCasosLegacy(){
  let raw;
  try{ raw = localStorage.getItem('casos'); } catch(_){ return; }
  if(raw === null) return;
  let viejos = [];
  try{ viejos = JSON.parse(raw) || []; } catch(_){ viejos = []; }
  if(!Array.isArray(viejos)) viejos = [];
  try{
    const enKv = await kvCasosTodos();
    const idsKv = new Set(enKv.filter(f => f && f.id).map(f => f.id));
    const hPrev = await leerHuerfanos(true);
    const hMap = new Map(hPrev.map(x => [x.id, x]));
    viejos.forEach(c => {
      if(c && c.id && !idsKv.has(c.id) && !hMap.has(c.id)){
        hMap.set(c.id, {id: c.id, bth: c.bth || '', tipo: c.tipo || '', inicio: c.inicio || '', estado: c.estado || 'SIN GUARDAR', faltan: c.faltan || 0, falta: c.falta || ''});
      }
    });
    await guardarHuerfanos([...hMap.values()], true);
    try{ localStorage.removeItem('casos'); } catch(_){}
  }catch(_){
    // Conservar localStorage.casos para reintentar en la próxima apertura
  }
}
async function cargarCasosDeKv(cierrePendSet){
  const [enKv, huerfanos] = await Promise.all([
    kvCasosTodos().catch(() => null),
    leerHuerfanos(),
  ]);
  if(enKv === null) return false;
  const mapa = new Map();
  enKv.filter(f => f && f.id).forEach(f => {
    mapa.set(f.id, casoATarjeta(f));
  });
  let cierrePend = cierrePendSet;
  if(!cierrePend){
    const q = await colaTodos().catch(() => []);
    cierrePend = new Set(q.filter(x => x && x.tipo === 'checklist' && x.payload && x.payload.parcial === false).map(x => x.id));
  }
  huerfanos.forEach(h => {
    if(!mapa.has(h.id) && !cierrePend.has(h.id)){
      mapa.set(h.id, Object.assign({}, h, {remoto: true}));
    }
  });
  S.mios.forEach(m => {
    if(m && m.id && m.estado === 'INCOMPLETO' && !mapa.has(m.id) && !cierrePend.has(m.id)){
      mapa.set(m.id, {
        id: m.id, tipo: m.tipo || '', bth: m.bth || '', inicio: m.inicio || '',
        estado: 'INCOMPLETO', faltan: 0, falta: '', remoto: true,
      });
    }
  });
  S.casos = [...mapa.values()].sort((a, b) => String(a.inicio || '').localeCompare(String(b.inicio || '')));
  return true;
}
async function firmaPendienteDeCola(id, colaItems){
  const candidatas = (colaItems || []).filter(q => q && q.id === id && q.tipo === 'archivo' && q.payload && q.payload.clave === 'firma');
  if(!candidatas.length) return null;
  const ultima = candidatas[candidatas.length - 1];
  let datos = (ultima.payload && ultima.payload.datos) || '';
  if(!datos && ultima.blobKey){
    const b = await blobLeer(ultima.blobKey).catch(() => null);
    if(b) datos = await blobAB64(b).catch(() => '');
  }
  if(!datos) return null;
  return {datos, capturado: (ultima.payload && ultima.payload.capturado) || ''};
}
async function persistirRecuperadoSeguro(id, f){
  let resultado = {estado: 'error'};
  await idb(['cola', 'kv'], 'readwrite', tx => {
    const stCola = tx.objectStore('cola');
    const stKv = tx.objectStore('kv');
    let qAll = null, curKv = undefined, listoQ = false, listoK = false;
    const decidir = () => {
      if(!listoQ || !listoK) return;
      if((qAll || []).some(x => x && x.id === id && x.tipo === 'checklist' && x.payload && x.payload.parcial === false)){
        resultado = {estado: 'cerrando'};
        return;
      }
      if(curKv){
        resultado = {estado: 'existente', f: curKv};
        return;
      }
      stKv.put(f, 'caso:' + id);
      resultado = {estado: 'guardado', f};
    };
    const rq = stCola.getAll();
    rq.onsuccess = () => { qAll = rq.result || []; listoQ = true; decidir(); };
    const rk = stKv.get('caso:' + id);
    rk.onsuccess = () => { curKv = rk.result; listoK = true; decidir(); };
  });
  return resultado;
}
function rearmarCasoDesdeServidor(resp, metaSrv, colaItems, firmaPend){
  const c = (resp && resp.caso) || {};
  const tipo = c.tipo || (metaSrv && metaSrv.tipo) || 'PREVENTIVO';
  const r = {};
  Object.entries(c.r || {}).forEach(([k, v]) => {
    if(v !== '' && v !== undefined && v !== null) r[k] = String(v);
  });
  const numATxt = v => (v === '' || v === undefined || v === null) ? '' : fmtNum(v);
  const kgATxt = v => (v === '' || v === undefined || v === null) ? '' : String(v).replace(/\D/g, '');
  const repRaw = Array.isArray(c.repuestos)
    ? c.repuestos
    : String(c.repuestos || '').split(', ').map(x => x.trim()).filter(Boolean);
  const repSet = new Set(repRaw);
  const repuestos = REPUESTOS.filter(x => repSet.has(x));
  let obs = String(c.obs || ''), otrasFallas = '';
  const marca = 'Otras fallas detectadas: ';
  const idxOtras = obs.lastIndexOf(marca);
  if(idxOtras >= 0){
    const obsAntes = obs.slice(0, idxOtras).replace(/\n$/, '');
    const hayFalla = Object.values(r).includes('FALLA');
    if(obsAntes.trim() || !hayFalla){
      otrasFallas = obs.slice(idxOtras + marca.length).trim();
      obs = obsAntes;
    }
  }
  const nvItems = itemsDe(tipo).filter(it => !it.na);
  const nvMap = {};
  let nvActual = null;
  String(c.noVerif || '').split('\n').forEach(lin => {
    const it = nvItems.find(x => lin.startsWith(x.t + ': '));
    if(it){
      nvActual = it.k;
      nvMap[nvActual] = lin.slice(it.t.length + 2);
    } else if(nvActual !== null){
      nvMap[nvActual] += '\n' + lin;
    }
  });
  const clavesEsp = Array.isArray(c.clavesEsperadas)
    ? c.clavesEsperadas
    : String(c.clavesEsperadas || '').split(',').map(x => x.trim()).filter(Boolean);
  const v = clavesEsp.includes('info') ? 2 : 1;
  const id = c.id || (metaSrv && metaSrv.id) || '';
  const cap = {}, enviadas = {};
  ((resp && resp.archivos) || []).forEach(a => {
    if(!a || !a.clave || a.clave === 'firma') return;
    const bytes = Number(a.bytes) || 0;
    cap[a.clave] = {
      tipo: a.tipo || 'foto',
      item: a.item || '',
      hora: a.capturado || '',
      bytes,
      kb: Math.max(1, Math.ceil(bytes / 1024)),
      mime: a.tipo === 'foto' ? 'image/jpeg' : '',
      remoto: true,
    };
    if(a.capturado) enviadas[a.clave] = a.capturado;
  });
  (colaItems || []).forEach(q => {
    if(!q || q.id !== id || q.tipo !== 'archivo' || !q.payload || !q.payload.clave) return;
    const pl = q.payload;
    if(pl.clave === 'firma') return;
    const bytes = Number(q.bytes) || ((q.kb || 1) * 1024);
    cap[pl.clave] = {
      tipo: pl.tipo || 'foto',
      item: pl.item || '',
      hora: pl.capturado || '',
      bytes,
      kb: Math.max(1, Math.ceil(bytes / 1024)),
      mime: pl.mime || (pl.tipo === 'foto' ? 'image/jpeg' : ''),
      ...(q.blobKey ? {blobKey: q.blobKey} : {remoto: true}),
    };
    if(pl.capturado) enviadas[pl.clave] = pl.capturado;
  });
  const f = {
    v,
    id,
    bth: String(c.bth || (metaSrv && metaSrv.bth) || ''),
    tipo,
    inicio: c.inicio || (metaSrv && metaSrv.inicio) || '',
    gps: c.gps || '',
    r,
    sellado: c.sellado || '',
    conecMovia: c.conecMovia || '',
    adulterado: c.adulterado || '',
    adultDesc: c.adultDesc || '',
    polaridad: c.polaridad || '',
    pines: c.pines || '',
    pulsador: c.pulsador || '',
    limpia: c.limpia || '',
    cjsell: c.cjsell || '',
    tension: numATxt(c.tension),
    tensionFin: numATxt(c.tensionFin),
    sensAuto: c.sensAuto || '',
    sensFirme: c.sensFirme || '',
    sensLuz: c.sensLuz || '',
    sensDist: numATxt(c.sensDist),
    sensDistFin: numATxt(c.sensDistFin),
    kgFantasma: kgATxt(c.kgFantasma),
    kgFantasmaFin: kgATxt(c.kgFantasmaFin),
    hora: c.hora || '',
    repuestos,
    obs,
    otrasFallas,
    recibe: c.recibe || '',
    bthInfo: undefined,
    cap,
    enviadas,
  };
  Object.entries(nvMap).forEach(([k, val]) => { f['nv_' + k] = val; });
  const faltantesTxt = Array.isArray(c.faltantes) ? c.faltantes.join('\n') : String(c.faltantes || '');
  const firmaSrvCap = (resp && resp.firma && resp.firma.capturado) || '';
  const usarFirmaPend = !!(firmaPend && firmaPend.datos && (!firmaSrvCap || !firmaPend.capturado || firmaPend.capturado >= firmaSrvCap));
  if(usarFirmaPend){
    f.firma = firmaPend.datos;
    f.firmaHora = firmaPend.capturado || '';
    f.firmaNA = firmaClave(f);
    if(firmaPend.capturado) f.enviadas.firma = firmaPend.capturado;
  } else if(resp && resp.firma && resp.firma.datos){
    f.firma = resp.firma.datos;
    f.firmaHora = resp.firma.capturado || '';
    f.firmaNA = faltantesTxt.includes(AVISO_REFIRMA) ? null : firmaClave(f);
    if(resp.firma.capturado) f.enviadas.firma = resp.firma.capturado;
  }
  f.resumen = calcularResumen(f, 'INCOMPLETO');
  return f;
}
function actualizarMioDesdeRecuperado(f, resp, metaSrv){
  const archivos = (resp && resp.archivos) || [];
  const subidasSet = new Set();
  const subidasHora = {};
  archivos.forEach(a => {
    if(!a || !a.clave) return;
    subidasSet.add(a.clave);
    if(a.capturado) subidasHora[a.clave] = a.capturado;
  });
  if(resp && resp.firma && resp.firma.capturado){
    subidasSet.add('firma');
    subidasHora.firma = resp.firma.capturado;
  }
  const c = (resp && resp.caso) || {};
  const clavesEsp = Array.isArray(c.clavesEsperadas)
    ? c.clavesEsperadas
    : String(c.clavesEsperadas || '').split(',').map(x => x.trim()).filter(Boolean);
  const claves = clavesEsp.length ? clavesEsp : clavesEsperadas(f);
  mutarMios(mios => {
    let m = mios.find(x => x.id === f.id);
    if(!m){
      m = {id: f.id, bth: f.bth, tipo: f.tipo, inicio: f.inicio, subidas: [], subidasHora: {}, origen: 'servidor'};
      mios.push(m);
    }
    m.bth = f.bth || m.bth;
    m.tipo = f.tipo || m.tipo;
    m.inicio = f.inicio || m.inicio;
    m.estado = 'INCOMPLETO';
    m.claves = claves;
    m.esperados = (metaSrv && Number(metaSrv.esperados)) || claves.length;
    m.subidas = [...new Set((m.subidas || []).concat([...subidasSet]))];
    m.subidasHora = Object.assign({}, m.subidasHora || {}, subidasHora);
    if(metaSrv && metaSrv.recibidos !== undefined) m.recibidosServidor = Number(metaSrv.recibidos) || 0;
    else m.recibidosServidor = Math.max(Number(m.recibidosServidor) || 0, subidasSet.size);
  });
}

let syncPromesa = null, ultimoSyncOk = 0;
const SYNC_DEBOUNCE_MS = 30000;
function sincronizar(forzar = false){
  if(!S.sesion || S.sesion.rol !== 'TECNICO') return Promise.resolve();
  if(!navigator.onLine) return Promise.resolve();
  if(syncPromesa) return syncPromesa;
  if(!forzar && ultimoSyncOk && (Date.now() - ultimoSyncOk) < SYNC_DEBOUNCE_MS) return Promise.resolve();
  syncPromesa = _ejecutarSincronizar().finally(() => { syncPromesa = null; });
  return syncPromesa;
}
const refrescarMios = (forzar = false) => sincronizar(forzar);

async function _ejecutarSincronizar(){
  let r;
  try{ r = await api('mis'); }
  catch(e){ if(e && e.sesionVencida) cerrarSesion(true); return; }
  S.red = true;
  ultimoSyncOk = Date.now();
  const listaSrv = Array.isArray(r.checklists) ? r.checklists : [];
  const porIdSrv = new Map(listaSrv.filter(c => c && c.id).map(c => [c.id, c]));

  const [enKv, cola, huerfanos] = await Promise.all([
    kvCasosTodos().catch(() => null),
    colaTodos().catch(() => null),
    leerHuerfanos(),
  ]);
  if(enKv === null || cola === null) return;

  const mapL = new Map(enKv.filter(f => f && f.id).map(f => [f.id, f]));
  const idsL = new Set(mapL.keys());
  const cierrePend = new Set(cola.filter(x => x && x.tipo === 'checklist' && x.payload && x.payload.parcial === false).map(x => x.id));

  // 1. Actualizar o dar de alta en S.mios desde el servidor
  mutarMios(mios => {
    listaSrv.forEach(c => {
      if(!c || !c.id) return;
      let m = mios.find(x => x.id === c.id);
      const esCierrePend = cierrePend.has(c.id);
      if(!m){
        mios.push({
          id: c.id,
          bth: String(c.bth || ''),
          tipo: c.tipo || '',
          inicio: c.inicio || c.creado || '',
          estado: (esCierrePend && c.estado === 'INCOMPLETO') ? 'EN EL CELULAR' : c.estado,
          motivo: c.motivo || '',
          bthValido: c.bthValido || '',
          esperados: Number(c.esperados) || 0,
          enviados: Number(c.recibidos) || 0,
          recibidosServidor: Number(c.recibidos) || 0,
          subidas: [],
          subidasHora: {},
          origen: 'servidor',
        });
      } else {
        if(!(esCierrePend && c.estado === 'INCOMPLETO')){
          m.estado = c.estado;
        }
        m.motivo = c.motivo || '';
        if(c.bthValido !== undefined) m.bthValido = c.bthValido;
        if(c.esperados !== undefined) m.esperados = Number(c.esperados) || m.esperados || 0;
        if(c.recibidos !== undefined) m.recibidosServidor = Number(c.recibidos) || 0;
        if(!m.bth && c.bth) m.bth = String(c.bth);
        if(!m.tipo && c.tipo) m.tipo = c.tipo;
        if(!m.inicio && (c.inicio || c.creado)) m.inicio = c.inicio || c.creado;
      }
    });
  });

  // 2. Casos ya cerrados en el servidor: sacar de kv y de huérfanos sin tocar la cola
  const hMap = new Map(huerfanos.map(h => [h.id, h]));
  let hCambio = false;
  for(const c of listaSrv){
    if(!c || !c.id || !ESTADOS_CERRADOS.has(c.estado)) continue;
    if(idsL.has(c.id) && (!S.form || S.form.id !== c.id) && !casoAbiertoEnOtraPestana(c.id)){
      const viejo = mapL.get(c.id);
      await kvBorrar('caso:' + c.id).catch(() => {});
      idsL.delete(c.id);
      if(viejo && viejo.cap){
        await borrarBlobsSiLibres(Object.values(viejo.cap).map(x => x && x.blobKey), c.id, false).catch(() => {});
      }
    }
    if(hMap.has(c.id)){
      hMap.delete(c.id);
      hCambio = true;
    }
  }
  if(hCambio) await guardarHuerfanos([...hMap.values()]);

  await cargarCasosDeKv(cierrePend);
  if(S.pant === 'lista') render();

  // 3. Cola de recuperación secuencial: INCOMPLETO no locales (y no cierrePend) + huérfanos ausentes de mis
  const aRecuperar = [];
  const vistosRec = new Set();
  for(const c of listaSrv){
    if(!c || !c.id || c.estado !== 'INCOMPLETO') continue;
    if(idsL.has(c.id) || cierrePend.has(c.id)) continue;
    vistosRec.add(c.id);
    aRecuperar.push({id: c.id, metaSrv: c, huerfano: hMap.get(c.id) || null});
  }
  for(const h of hMap.values()){
    if(!h || !h.id || vistosRec.has(h.id) || porIdSrv.has(h.id) || idsL.has(h.id) || cierrePend.has(h.id)) continue;
    vistosRec.add(h.id);
    aRecuperar.push({id: h.id, metaSrv: null, huerfano: h});
  }

  for(const item of aRecuperar){
    if(!S.sesion || S.sesion.rol !== 'TECNICO') break;
    const {id, metaSrv, huerfano} = item;
    if(S.form && S.form.id === id) continue;
    const yaEnKv = await kvLeer('caso:' + id).catch(() => 'ERR');
    if(yaEnKv === 'ERR') continue;
    if(yaEnKv){
      if(hMap.has(id)){ hMap.delete(id); await guardarHuerfanos([...hMap.values()]); }
      continue;
    }
    let resp;
    try{ resp = await api('recuperar', {id}, 30000); }
    catch(e){ if(e && e.sesionVencida){ cerrarSesion(true); return; } continue; }
    if(!resp) continue;

    if(resp.existe === false){
      const qNow = await colaTodos().catch(() => null);
      if(qNow && !qNow.some(x => x && x.id === id)){
        if(hMap.has(id)){
          hMap.delete(id);
          await guardarHuerfanos([...hMap.values()]);
        }
        await cargarCasosDeKv();
        if(S.pant === 'lista') render();
        if(huerfano && huerfano.estado === 'INCOMPLETO'){
          await mostrarAviso(`El borrador de B-T-H-${huerfano.bth || '?'} del ${fechaCorta(huerfano.inicio)} no quedó en este celular ni llegó al servidor.`);
        }
      }
      continue;
    }

    if(ESTADOS_CERRADOS.has(resp.estado)){
      mutarMios(mios => {
        const m = mios.find(x => x.id === id);
        if(m) m.estado = resp.estado;
      });
      if(hMap.has(id)){ hMap.delete(id); await guardarHuerfanos([...hMap.values()]); }
      await cargarCasosDeKv();
      if(S.pant === 'lista') render();
      continue;
    }

    const qNow = await colaTodos().catch(() => null);
    if(qNow === null) continue;
    if(qNow.some(x => x && x.id === id && x.tipo === 'checklist' && x.payload && x.payload.parcial === false)) continue;
    if(S.form && S.form.id === id) continue;
    const firmaPend = await firmaPendienteDeCola(id, qNow);
    const f = rearmarCasoDesdeServidor(resp, metaSrv, qNow, firmaPend);
    const resPersist = await persistirRecuperadoSeguro(id, f).catch(() => ({estado: 'error'}));
    if(resPersist.estado !== 'guardado') continue;
    actualizarMioDesdeRecuperado(f, resp, metaSrv);
    if(hMap.has(id)){ hMap.delete(id); await guardarHuerfanos([...hMap.values()]); }
    await cargarCasosDeKv();
    if(S.pant === 'lista') render();
  }
}

/* ---------- Sesión ---------- */
async function ingresar(){
  const usuario = $('#lgUser').value.trim().toLowerCase(), pin = $('#lgPin').value;
  S.cargando = true; S.loginErr = ''; render();
  try{
    const r = await api('login', {usuario, pin});
    S.sesion = {token:r.token, usuario:r.usuario, nombre:r.nombre, rol:r.rol, vence:r.vence};
    guardarJSON('sesion', S.sesion); S.pant = 'lista'; S.colaError = '';
    if(S.sesion.rol === 'TECNICO'){ procesarCola(); sincronizar(true); } else cargarSoporte();
  }catch(e){ S.loginErr = e.servidor ? e.message : 'Sin conexión: el ingreso necesita señal.'; }
  S.cargando = false; render();
}
function cerrarSesion(redibujar){
  if(S.form){
    clearTimeout(borradorT);
    clearTimeout(bthTimer);
    bthSeq++;
    const f = S.form;
    if(!f.cerrando){
      f.resumen = calcularResumen(f);
      kvGuardar('caso:' + f.id, f).catch(() => {});
      upsertCasoMemoria(casoATarjeta(f));
    }
  }
  ultimoSyncOk = 0;
  S.sesion = null; try { localStorage.removeItem('sesion'); } catch(e){}
  marcarCasoAbierto(null);
  liberarPreviews(); liberarSopVistos(); copiasCache.clear();
  S.pant = 'lista'; S.form = null; S.sop.sel = null;
  if(redibujar !== false) render();
}

/* ---------- BTH ---------- */
// El checklist se abre con un número de BTH bien formado. La búsqueda en el padrón es solo un aviso:
// el servidor vuelve a controlar el BTH contra TABLET al recibir el caso.
const bthListo = (f = S.form) => !!f && /^\d{3,4}$/.test(f.bth || '');
const BTH_ESPERA_MS = 8000;
let bthTimer = 0, bthSeq = 0;
function bthEstadoHTML(f){
  if(!bthListo(f)) return '';
  const nuevo = f.tipo === 'INSTALACION' ? '<br><button class="textbtn" style="padding:4px 0" data-act="bthnuevo">Es un equipo nuevo</button>' : '';
  if(f.bthInfo === 'buscando') return '<div class="ro">Buscando el equipo…</div>';
  if(f.bthInfo === null) return `<div class="ro bad">Ese BTH no figura en el padrón. Revisá la pantalla INFO. Podés seguir cargando: Soporte lo controla.${nuevo}</div>`;
  if(f.bthInfo === 'offline') return '<div class="ro">Sin señal: el BTH se controla al enviar. <button class="textbtn" style="padding:0" data-act="buscarbth">Buscar de nuevo</button></div>';
  if(f.bthInfo && f.bthInfo.nuevo) return '<div class="ro">Equipo nuevo, todavía no figura en el padrón. Soporte lo revisa.</div>';
  if(f.bthInfo) return `<div class="ro">Equipo encontrado. Tipo de tolva: ${esc(f.bthInfo.tolva || 'sin dato')}</div>`;
  return '';
}
function pintarBthEstado(){
  const el = $('#bthEstado'); if(!el || !S.form) return;
  const cam = $('#camPadron'); if(cam) cam.innerHTML = camPadronHTML(S.form);
  el.innerHTML = bthEstadoHTML(S.form);
  el.querySelectorAll('[data-act]').forEach(b => b.onclick = ev => { ev.preventDefault(); accion(b.dataset.act); });
}
async function buscarBth(){
  const f = S.form; if(!bthListo(f) || f.cerrando) return;
  const seq = ++bthSeq, b = f.bth;
  f.bthInfo = 'buscando'; pintarBthEstado();
  let info;
  try{ const r = await api('bth', {bth:b}, BTH_ESPERA_MS); info = r.existe ? {tolva:r.tolva, cam:r.cam} : null; S.red = true; }
  catch(e){ if(e.servidor){ info = undefined; await mostrarAviso(e.message); } else info = 'offline'; }
  if(seq !== bthSeq || S.form !== f || f.cerrando || f.bth !== b) return; // el técnico cambió el número, cerró o salió del caso
  f.bthInfo = info; pintarBthEstado(); guardarBorrador();
}
function programarBusqueda(){ clearTimeout(bthTimer); bthSeq++; if(bthListo(S.form)) bthTimer = setTimeout(buscarBth, 900); }

/* ---------- Render general ---------- */
function render(){
  const app = $('#app');
  app.classList.toggle('ancho', !!(S.sesion && S.sesion.rol === 'SOPORTE'));
  if(!S.sesion) app.innerHTML = loginHTML();
  else if(S.sesion.rol === 'SOPORTE') app.innerHTML = soporteHTML();
  else if(S.pant === 'form') app.innerHTML = appbar((S.form.tipo ? TIPOS[S.form.tipo] : 'Nuevo trabajo') + (S.form.bth ? ' · B-T-H-' + esc(S.form.bth) : ''), true) + progresoHTML() + '<div class="main">' + formHTML() + '</div>' + syncbarHTML();
  else app.innerHTML = appbar('Mis trabajos') + '<div class="main">' + listaHTML() + '</div>' + syncbarHTML();
  bind();
  if(S.pant === 'form' && bthListo(S.form) && S.form.tipo) iniciarFirma();
}
function appbar(titulo, volver){
  const red = S.red ? '<span class="net">con datos</span>' : '<span class="net off">sin señal</span>';
  const b = volver ? '<button class="iconbtn" data-act="volver" aria-label="Volver"><svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg></button>' : '';
  return `<div class="appbar">${b}<img class="marca" src="logo-corvus-blanco.png" alt="Corvus"><div class="titles"><div class="app-name">Preventivo AGDP${S.sesion ? ' · ' + esc(S.sesion.usuario) : ''}</div><div class="view-name">${titulo}</div></div>${red}</div>`;
}
function syncbarHTML(){
  if(!S.pendientes){
    return `<button type="button" id="syncbar" class="syncbar ok" data-act="pendientes"><span class="srow"><span>Todo enviado ✓</span>${S.colaError ? `<span>${esc(S.colaError)}</span>` : ''}</span></button>`;
  }
  const a = procesando && S.subidaActual;
  if(a){
    const pct = Math.max(0, Math.min(100, Number(a.pct) || 0));
    const izq = `Subiendo ${esc(a.rotulo || 'archivo')}${a.bth ? ' · B-T-H-' + esc(a.bth) : ''}`;
    const der = a.bytes > 0 ? `${fmtMb(a.offset)} / ${fmtMb(a.bytes)} MB` : `${S.pendientes} pendiente${S.pendientes === 1 ? '' : 's'}`;
    let sub = '';
    if(a.bytes > CHUNK_UMBRAL){
      const eta = fmtEta(a.etaMs);
      sub = `<span class="ssub">${pct}%${eta ? ' · faltan ~' + eta : ''} · si salís de la app, se pausa y sigue al volver</span>`;
    }
    return `<button type="button" id="syncbar" class="syncbar" data-act="pendientes"><span class="srow"><span>${izq}</span><span>${der}</span></span><span class="sbar"><span style="width:${pct}%"></span></span>${sub}</button>`;
  }
  const izq = `<b>${S.pendientes}</b> ${S.pendientes === 1 ? 'envío pendiente' : 'envíos pendientes'} · ${fmtMb(S.pendKb * 1024)} MB`;
  const der = S.colaError ? esc(S.colaError) : S.red ? 'en espera' : 'esperando señal';
  return `<button type="button" id="syncbar" class="syncbar warn" data-act="pendientes"><span class="srow"><span>${izq}</span><span>${der}</span></span><span class="ssub">tocá para ver</span></button>`;
}

/* ---------- Panel "Envíos pendientes" ---------- */
let panelPendOv = null, panelPendItems = [];
const esVideoItem = item => !!(item && item.tipo === 'archivo' && item.payload && (item.payload.tipo === 'video' || String(item.payload.mime || '').startsWith('video/')));
function estadoPendItem(item){
  if(procesando && S.subidaActual && S.subidaActual.k === item.k){
    return 'subiendo ' + (S.subidaActual.pct || 0) + '%';
  }
  const prox = item.proximo && item.proximo > Date.now() ? ' · próximo intento ' + horaCorta(item.proximo) : '';
  if(item.error) return item.error + prox;
  if(!S.red) return 'esperando señal';
  if(prox) return 'en espera' + prox;
  return 'en espera';
}
function textoBotonCopia(blobKey){
  const e = blobKey && copiasCache.get(blobKey);
  if(e && e.estado === 'cargando') return 'Preparando…';
  return 'Guardar copia';
}
function renderPanelPendientes(xs){
  if(!panelPendOv) return;
  panelPendItems = xs || [];
  const archivos = panelPendItems.filter(x => x && x.tipo === 'archivo');
  const livianos = panelPendItems.filter(x => x && x.tipo !== 'archivo').length;
  // Precarga silenciosa de referencias Blob -> File para que "Guardar copia" llame share() de forma síncrona en iOS.
  archivos.forEach(item => {
    if(!item.blobKey) return;
    const pl = item.payload || {};
    const nombre = nombreArchivoCopia(bthDeCaso(item.id), pl.clave, pl.capturado, pl.mime);
    precargarCopia(item.blobKey, nombre, pl.mime, () => {
      if(!panelPendOv) return;
      const b = panelPendOv.querySelector(`[data-pend-copia="${item.k}"]`);
      if(b && b.textContent === 'Preparando…') b.textContent = 'Compartir copia';
    });
  });
  let body = '';
  if(!panelPendItems.length){
    body = '<p class="hint" style="margin:0 0 12px">No hay envíos pendientes. Todo enviado ✓</p>';
  } else {
    body += '<button type="button" class="btn-main" style="margin:0 0 10px;width:100%" data-pend="reintentar">Reintentar ahora</button>';
    if(archivos.length){
      body += '<div class="pendlist">' + archivos.map(item => {
        const pl = item.payload || {};
        const bth = bthDeCaso(item.id);
        const rotulo = rotuloFoto(pl.clave || '');
        const bytes = Number(item.bytes) || ((item.kb || 1) * 1024);
        const cerrado = !S.casos.some(c => c.id === item.id);
        const puedeReemplazar = esVideoItem(item) && cerrado;
        return `<div class="pendrow" data-pend-k="${esc(item.k)}"><div class="pendhead"><span><b>${bth ? 'B-T-H-' + esc(bth) + ' · ' : ''}${esc(rotulo)}</b></span><span>${fmtMb(bytes)} MB</span></div>` +
          `<div class="pendmeta" data-pend-meta="${esc(item.k)}">${esc(estadoPendItem(item))}</div>` +
          `<div class="pendacts">${item.blobKey ? `<button type="button" class="textbtn" data-pend-copia="${esc(item.k)}">${textoBotonCopia(item.blobKey)}</button>` : ''}${puedeReemplazar ? `<button type="button" class="textbtn" data-pend-reemplazar="${esc(item.k)}">Reemplazar video</button>` : ''}</div></div>`;
      }).join('') + '</div>';
    }
    if(livianos){
      body += `<div class="pendres">+ ${livianos} ${livianos === 1 ? 'dato' : 'datos'} de checklist (livianos)</div>`;
    }
  }
  const cont = panelPendOv.querySelector('#pendBody');
  if(cont) cont.innerHTML = body;
}
function refrescarPanelPendientesProgreso(){
  if(!panelPendOv || !S.subidaActual) return;
  const el = panelPendOv.querySelector(`[data-pend-meta="${S.subidaActual.k}"]`);
  if(el) el.textContent = 'subiendo ' + (S.subidaActual.pct || 0) + '%';
}
function refrescarPanelPendientesSiAbierto(xs){
  if(!panelPendOv) return;
  if(xs) return renderPanelPendientes(xs);
  colaTodos().then(todos => { if(panelPendOv) renderPanelPendientes(todos); }).catch(() => {});
}
async function abrirPanelPendientes(){
  if(panelPendOv){ refrescarPanelPendientesSiAbierto(); return; }
  const xs = await colaTodos().catch(() => []);
  const ov = document.createElement('div'); ov.className = 'modalov';
  ov.innerHTML = `<div class="modalcaja" role="dialog" aria-modal="true"><div class="ejt" style="font-weight:700;margin:0 0 10px">Envíos pendientes</div><div id="pendBody"></div><div class="modalbtns" style="margin-top:12px"><button type="button" class="btn sec2" data-pend="cerrar">Cerrar</button></div></div>`;
  const cerrar = () => { if(panelPendOv === ov){ panelPendOv = null; panelPendItems = []; } ov.remove(); podarCopiasCache(); };
  ov.onclick = ev => {
    if(ev.target === ov || ev.target.closest('[data-pend="cerrar"]')){ cerrar(); return; }
    if(ev.target.closest('[data-pend="reintentar"]')){
      if(!navigator.onLine){ mostrarToast('Sin señal ahora: se reintenta solo al volver', 'warn'); return; }
      S.colaError = ''; procesarCola(true); return;
    }
    const bCopia = ev.target.closest('[data-pend-copia]');
    if(bCopia){
      const k = Number(bCopia.dataset.pendCopia);
      const item = panelPendItems.find(x => x.k === k);
      if(item && item.blobKey){
        const pl = item.payload || {};
        const nombre = nombreArchivoCopia(bthDeCaso(item.id), pl.clave, pl.capturado, pl.mime);
        compartirCopiaSync(item.blobKey, nombre, pl.mime, bCopia);
      }
      return;
    }
    const bReemp = ev.target.closest('[data-pend-reemplazar]');
    if(bReemp){
      const k = Number(bReemp.dataset.pendReemplazar);
      const item = panelPendItems.find(x => x.k === k);
      if(item) elegirVideoParaReemplazo(item);
    }
  };
  panelPendOv = ov;
  document.body.appendChild(ov);
  renderPanelPendientes(xs);
}
async function reemplazarVideoEnCola(item, blob, mime){
  if(!blob || !blob.size){ await mostrarAviso('El video quedó vacío. Grabalo de nuevo.'); return; }
  if(blob.size > MAX_VIDEO_BYTES){ await mostrarAviso('El video pesa ' + (blob.size / 1048576).toFixed(0) + ' MB y el máximo es 100 MB. Recortalo o grabá uno más corto (10 a 15 s).'); return; }
  if(VIDEO_MIMES.indexOf(mime) < 0){ await mostrarAviso('Ese video no se puede subir (formato ' + mime + '). Grabalo con la cámara del celular o en MP4/MOV/WebM.'); return; }
  const pl = item.payload || {};
  await conColaPausada(async () => {
    const newBk = blobKeyDe(item.id, pl.clave || 'video');
    try{ await blobGuardar(newBk, blob); }
    catch(e){ avisoGuardarCaptura(e, true); return; }
    let oldBk = null, actualizado = false;
    try{
      await idb('cola', 'readwrite', st => {
        const g = st.get(item.k);
        g.onsuccess = () => {
          const cur = g.result;
          if(!cur) return;
          oldBk = cur.blobKey || null;
          actualizado = true;
          st.put(Object.assign({}, cur, {
            blobKey: newBk,
            bytes: blob.size,
            kb: Math.max(1, Math.round(blob.size / 1024)),
            offset: 0,
            sesionSubida: null,
            necesitaConsulta: false,
            chunkBytes: CHUNK_INIT,
            intentos: 0,
            proximo: 0,
            error: '',
            payload: Object.assign({}, cur.payload, {mime, capturado: ahora()}),
          }));
        };
      });
    }catch(e){
      await blobBorrar(newBk).catch(() => {});
      avisoGuardarCaptura(e, true);
      return;
    }
    if(!actualizado){
      await blobBorrar(newBk).catch(() => {});
    } else if(oldBk && oldBk !== newBk){
      copiasCache.delete(oldBk);
      await borrarBlobSiLibre(oldBk, item.id);
    }
    await contarCola();
  });
}
function elegirVideoParaReemplazo(item){
  const grabar = puedeGrabarEnApp();
  const pl = item.payload || {};
  menuCaptura({
    capturarHtml: grabar
      ? '<button class="btn-main" data-op="capturar">Grabar video (liviano)</button>'
      : '<label class="btn-main" data-op="capturar">Grabar con la cámara del celular<input type="file" class="file-in" accept="video/*" capture="environment"></label>',
    adjuntarHtml: '<label class="btn-main sec" data-op="adjuntar">Adjuntar un video del celular<input type="file" class="file-in" accept="video/*,video/mp4,video/quicktime"></label>',
    alGrabar: grabar ? () => grabarVideo(pl.clave || 'video', pl.item || '', (blob, mime) => reemplazarVideoEnCola(item, blob, mime)) : null,
    alArchivo: file => reemplazarVideoEnCola(item, file, normalizarMimeVideo(file)),
  });
}
const tag = e => `<span class="tag ${{'EN EL CELULAR':'warn','SIN GUARDAR':'warn',INCOMPLETO:'warn',RECIBIDO:'info',COMPLETO:'info',VALIDADO:'ok',OBSERVADO:'bad'}[e] || ''}">${esc(e)}</span>`;

/* ---------- Ingreso ---------- */
function loginHTML(){
  return appbar('Ingresar') + `<div class="login">
    <img class="logo-login" src="logo-corvus.png" alt="Corvus"><div class="logo">Preventivo AGDP</div><p class="hint">Usuario y clave que te dio Corvus.</p>
    <div class="field"><label for="lgUser">Usuario</label><input type="text" id="lgUser" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
    <div class="field"><label for="lgPin">Clave</label><input type="password" id="lgPin" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false"></div>
    ${S.loginErr ? `<div class="errors" style="margin:8px 0">${esc(S.loginErr)}</div>` : ''}
    ${S.colaError ? `<div class="errors" style="margin:8px 0">${esc(S.colaError)}</div>` : ''}
    <button class="btn-main" style="margin:14px 0 0;width:100%" data-act="login" ${S.cargando ? 'disabled' : ''}>${S.cargando ? 'Ingresando…' : 'Ingresar'}</button>
    <p class="hint">El primer ingreso necesita señal. Después la sesión dura 30 días y la web abre sin señal.</p></div>`;
}

/* ---------- Técnico: lista ---------- */
function listaHTML(){
  let h = '';
  if(esIOS() && !esStandalone() && !S.iosBannerOculto){
    h += `<div class="iosbanner"><span>Instalá la app (Compartir → Agregar a inicio) para trabajar sin señal y no perder borradores.</span><button class="textbtn" data-act="cerrariosbanner" aria-label="Cerrar aviso">Cerrar</button></div>`;
  }
  if(S.casos.length){
    h += `<div class="group"><span>Inconclusos: tocá para completar</span><span>${S.casos.length}</span></div>`;
    S.casos.slice().reverse().forEach(c => {
      h += `<div style="display:flex;align-items:center;border-bottom:1px solid var(--line)"><button class="row" style="border-bottom:0" data-abrir="${esc(c.id)}"><div class="avatar" style="background:var(--warn)">${esc(c.bth || '?')}</div><div class="txt"><div class="t1">B-T-H-${esc(c.bth || 'sin cargar')}</div>
        <div class="t2">${c.tipo ? TIPOS[c.tipo] + ' · ' : ''}Empezado ${fechaCorta(c.inicio)}</div>${c.faltan ? `<div class="t2" style="color:var(--warn)">${esc(c.falta || 'Faltan ' + c.faltan + ' datos.')}</div>` : ''}${tag(c.estado)}</div></button>
        ${c.estado === 'SIN GUARDAR' ? `<button class="textbtn" data-descartar="${esc(c.id)}">Descartar</button>` : ''}</div>`;
    });
  }
  const cerrados = S.mios.filter(m => !S.casos.some(c => c.id === m.id));
  h += `<div class="group"><span>Cerrados</span><span>${cerrados.length}</span></div>`;
  if(!cerrados.length) h += '<p class="hint" style="padding:12px 14px">Todavía no cerraste ninguno.</p>';
  cerrados.slice().reverse().forEach(m => {
    const envLocal = m.claves ? m.claves.filter(k => (m.subidasHora && m.subidasHora[k]) || (m.subidas && m.subidas.includes(k))).length : (m.enviados || 0);
    const envSrv = typeof m.recibidosServidor === 'number' && !isNaN(m.recibidosServidor) ? m.recibidosServidor : 0;
    const env = Math.max(envLocal, envSrv);
    const pct = m.esperados ? Math.round(100 * Math.min(env, m.esperados) / m.esperados) : 0;
    h += `<div class="row"><div class="avatar">${esc(m.bth)}</div><div class="txt"><div class="t1">B-T-H-${esc(m.bth)}</div>
      <div class="t2">${m.tipo ? TIPOS[m.tipo] + ' · ' : ''}${fechaCorta(m.inicio)} · ${Math.min(env, m.esperados)} de ${m.esperados} archivos enviados</div><div class="bar"><i style="width:${pct}%"></i></div>
      ${tag(m.estado)}${m.bthValido === 'NO' ? ' <span class="tag bad">BTH no encontrado</span>' : ''}${m.tieneInforme ? ` <button class="textbtn" style="padding:2px 6px" data-pdf="${esc(m.id)}">Guardar PDF</button>` : ''}${m.estado !== 'VALIDADO' ? ` <button class="textbtn" style="padding:2px 6px" data-nota="${esc(m.id)}">Agregar nota</button>` : ''}${m.motivo ? `<div class="t2" style="color:var(--bad)">${esc(m.motivo)}</div>` : ''}</div></div>`;
  });
  return h + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px"><button class="btn-main" style="margin:0;width:100%" data-act="nuevoPrev">+ Preventivo</button><button class="btn-main" style="margin:0;width:100%;background:var(--brand)" data-act="nuevoInst">+ Instalación nueva</button></div><button class="textbtn" data-act="salir">Cerrar sesión</button>`;
}

/* ---------- Técnico: formulario ---------- */
const gpsValido = g => /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(String(g || '').trim());
function pintarMetaGps(){
  if(!S.form) return;
  const m = $('#metaGps'); if(m) m.textContent = S.form.gps || 'buscando…';
  const b = $('[data-act="reintentargps"]');
  if(b) b.style.display = S.form.gps && !gpsValido(S.form.gps) ? '' : 'none';
}
function nuevoForm(tipo){
  liberarPreviews();
  const f = {v: 2, id: nuevoId(), tipo, r:{}, cap:{}, repuestos:[], inicio: ahora(), gps: '', enviadas:{}};
  f.resumen = calcularResumen(f, 'SIN GUARDAR');
  S.form = f;
  marcarCasoAbierto(f.id);
  upsertCasoMemoria(casoATarjeta(f));
  S.err = []; S.pant = 'form'; tomarGps();
  kvGuardar('caso:' + f.id, f).then(() => { S.avisoEspacio = false; }, avisoAlmacenamiento);
}
async function abrirCaso(id){
  let f = await kvLeer('caso:' + id).catch(() => null);
  if(!f){
    if(!navigator.onLine){
      await mostrarAviso('Está en el servidor; se descarga cuando haya señal.');
      return;
    }
    const ov = document.createElement('div'); ov.className = 'modalov';
    ov.innerHTML = '<div class="modalcaja" role="status" aria-modal="true"><div class="modaltxt">Recuperando…</div></div>';
    document.body.appendChild(ov);
    let resp = null, errRed = false;
    try{
      resp = await api('recuperar', {id}, 30000);
      S.red = true;
    } catch(e){
      if(e && e.sesionVencida){ ov.remove(); cerrarSesion(true); return; }
      errRed = true;
    } finally {
      ov.remove();
    }
    if(errRed || !resp){
      await mostrarAviso('Está en el servidor; se descarga cuando haya señal.');
      return;
    }
    if(!resp.existe){
      const qNow = await colaTodos().catch(() => []);
      if(!qNow.some(x => x && x.id === id)){
        const huerfanos = await leerHuerfanos();
        const h = huerfanos.find(x => x.id === id);
        if(h) await guardarHuerfanos(huerfanos.filter(x => x.id !== id));
        await cargarCasosDeKv();
        if(S.pant === 'lista') render();
        if(h && h.estado === 'INCOMPLETO'){
          await mostrarAviso(`El borrador de B-T-H-${h.bth || '?'} del ${fechaCorta(h.inicio)} no quedó en este celular ni llegó al servidor.`);
        }
      }
      return;
    }
    if(ESTADOS_CERRADOS.has(resp.estado)){
      mutarMios(mios => {
        const m = mios.find(x => x.id === id);
        if(m) m.estado = resp.estado;
      });
      const huerfanos = await leerHuerfanos();
      if(huerfanos.some(x => x.id === id)) await guardarHuerfanos(huerfanos.filter(x => x.id !== id));
      await cargarCasosDeKv();
      if(S.pant === 'lista') render();
      return;
    }
    const qNow = await colaTodos().catch(() => []);
    const metaMio = S.mios.find(x => x.id === id);
    const firmaPend = await firmaPendienteDeCola(id, qNow);
    const fRec = rearmarCasoDesdeServidor(resp, metaMio, qNow, firmaPend);
    let resPersist;
    try{ resPersist = await persistirRecuperadoSeguro(id, fRec); }
    catch(e){ avisoAlmacenamiento(e); return; }
    if(resPersist.estado === 'cerrando'){
      await cargarCasosDeKv();
      if(S.pant === 'lista') render();
      return;
    }
    if(resPersist.estado === 'existente'){
      f = resPersist.f;
    } else {
      f = resPersist.f;
      actualizarMioDesdeRecuperado(f, resp, metaMio);
      const huerfanos = await leerHuerfanos();
      if(huerfanos.some(x => x.id === id)) await guardarHuerfanos(huerfanos.filter(x => x.id !== id));
      await cargarCasosDeKv();
    }
  }
  S.form = f; marcarCasoAbierto(f.id); S.form.enviadas = S.form.enviadas || {}; S.err = []; S.pant = 'form';
  const [xs] = await Promise.all([colaTodos().catch(() => []), cargarPreviewsCaso(f)]);
  if(S.form !== f) return;
  indexarCola(xs);
  if(!gpsValido(f.gps)) tomarGps();
  // Un caso que quedó sin respuesta del padrón (sin señal o búsqueda cortada) se vuelve a buscar al abrirlo.
  if(f.bthInfo === 'buscando' || f.bthInfo === 'offline' || f.bthInfo === undefined){ f.bthInfo = undefined; programarBusqueda(); }
  render(); window.scrollTo(0, 0);
}
function resumenCaso(estado){
  if(!S.form) return;
  S.form.resumen = calcularResumen(S.form, estado);
  upsertCasoMemoria(casoATarjeta(S.form));
}
function tomarGps(){
  const f = S.form; if(!f || f.cerrando) return;
  if(!navigator.geolocation){ f.gps = 'sin GPS'; pintarMetaGps(); guardarBorrador(); return; }
  f.gps = ''; pintarMetaGps();
  navigator.geolocation.getCurrentPosition(
    p => {
      if(S.form !== f || f.cerrando) return;
      f.gps = p.coords.latitude.toFixed(6) + ', ' + p.coords.longitude.toFixed(6);
      guardarBorrador(); pintarMetaGps();
    },
    err => {
      if(S.form !== f || f.cerrando) return;
      f.gps = err && err.code === 1 ? 'sin permiso de ubicación' : err && err.code === 2 ? 'sin señal GPS' : err && err.code === 3 ? 'GPS sin respuesta' : 'sin ubicación';
      guardarBorrador(); pintarMetaGps();
    },
    {enableHighAccuracy:true, timeout:30000, maximumAge:120000});
}
let borradorT = null, borradorGen = 0, bthEncolarTimer = null;
function avisoAlmacenamiento(e){
  if(S.avisoEspacio) return; S.avisoEspacio = true;
  mostrarAviso('El celular no pudo guardar el trabajo (' + (e && e.name || 'error') + '). Liberá espacio y no cierres la app hasta enviarlo.');
}
function guardarBorrador(){
  clearTimeout(borradorT);
  borradorGen++;
  const f = S.form;
  if(!f || f.cerrando) return;
  borradorT = setTimeout(() => {
    if(S.form !== f || f.cerrando) return;
    f.resumen = calcularResumen(f);
    kvGuardar('caso:' + f.id, f).then(() => {
      S.avisoEspacio = false;
      if(!f.cerrando) upsertCasoMemoria(casoATarjeta(f));
    }, avisoAlmacenamiento);
  }, 300);
}

function estadoCapturaInfo(f, clave, c){
  if(!f || !c || !f.enviadas || f.enviadas[clave] !== c.hora) return null;
  const full = f.id + '|' + clave + '|' + (c.hora || '');
  const enCola = S.colaIdx && S.colaIdx[full];
  if(enCola){
    if(enCola.error) return {cls:'warn', txt: enCola.error};
    const subiendoEste = procesando && S.subidaActual && S.subidaActual.k === enCola.k;
    const pct = subiendoEste ? (S.subidaActual.pct || 0) : (enCola.offset > 0 && enCola.bytes > 0 ? Math.min(99, Math.round(100 * enCola.offset / enCola.bytes)) : 0);
    return {cls:'warn', txt: (subiendoEste || pct > 0) ? `En cola · ${pct}%` : 'En cola'};
  }
  const m = S.mios.find(x => x.id === f.id);
  if(m && m.subidasHora && m.subidasHora[clave] === c.hora) return {cls:'ok', txt:'Subido ✓'};
  if(m && m.subidas && m.subidas.includes(clave) && !(S.colaClaveIdx && S.colaClaveIdx[f.id + '|' + clave])) return {cls:'ok', txt:'Subido ✓'};
  return {cls:'warn', txt:'En cola'};
}
function estadoCapturaHTML(f, clave, c){
  const info = estadoCapturaInfo(f, clave, c);
  if(!info) return `<span data-est-clave="${esc(clave)}"></span>`;
  return `<span class="est ${info.cls}" data-est-clave="${esc(clave)}">${esc(info.txt)}</span>`;
}
function pintarEstadosCapturas(){
  const f = S.form;
  if(!f || S.pant !== 'form') return;
  $$('[data-est-clave]').forEach(el => {
    const clave = el.dataset.estClave;
    const info = estadoCapturaInfo(f, clave, f.cap && f.cap[clave]);
    if(!info){ el.className = ''; el.textContent = ''; }
    else { el.className = 'est ' + info.cls; el.textContent = info.txt; }
  });
}
function capVideoControlHTML(f, it, clave, txt){
  const c = f.cap[clave], proc = S.procClave === clave;
  const directo = esIOS() && !puedeGrabarEnApp();
  const bytes = c ? (Number(c.bytes) || ((c.kb || 0) * 1024)) : 0;
  const sub = proc ? 'Procesando video…' : c ? fechaCorta(c.hora) + ' · ' + fmtMb(bytes) + ' MB · tocar para repetir' : (directo ? 'Grabalo o elegí uno del celular' : 'Grabalo o adjuntá uno del celular');
  const est = estadoCapturaHTML(f, clave, c);
  const inner = `<span class="thumb">video</span><span><span>${txt} <span class="req">*</span></span><br><span class="ps">${sub}</span>${est}</span>`;
  const hintGrande = c && bytes > 10 * 1024 * 1024
    ? `<div class="caphint">${fmtMb(bytes)} MB · con poca señal tarda varios minutos · grabar desde la app pesa ~1 MB</div>` : '';
  if(directo){
    const lbl = `<label class="cap ${c ? 'done' : ''} ${proc ? 'proc' : ''}" data-video="${clave}" data-item="${it.k}">${inner}<input type="file" class="file-in" accept="video/*,video/mp4,video/quicktime" data-direct-video="${clave}" data-item="${it.k}"></label>`;
    const ctrl = c && c.blobKey
      ? `<div class="caprow">${lbl}<button type="button" class="textbtn" data-act="ver-video" data-clave="${esc(clave)}">▶ Ver video</button><button type="button" class="textbtn" data-act="guardar-copia" data-clave="${esc(clave)}">${textoBotonCopia(c.blobKey)}</button></div>`
      : lbl;
    return ctrl + hintGrande;
  }
  return `<button class="cap ${c ? 'done' : ''} ${proc ? 'proc' : ''}" data-video="${clave}" data-item="${it.k}">${inner}</button>${hintGrande}`;
}
function fotoHTML(f, it, [k, lbl, o = {}]){
  const c = f.cap[k], proc = S.procClave === k;
  if(o.video) return `<div class="field">${capVideoControlHTML(f, it, k, lbl)}</div>`;
  const src = fotoSrcDe(c);
  const est = estadoCapturaHTML(f, k, c);
  const inner = `${c && src ? `<img src="${src}" alt="">` : '<span class="thumb">cámara</span>'}<span><span>${lbl} <span class="req">*</span></span><br><span class="ps">${proc ? 'Procesando foto…' : c ? fechaCorta(c.hora) + ' · ' + c.kb + ' KB · tocar para repetir' : esc(o.enc || (esIOS() ? 'Sacala o elegí una del celular' : 'Sacala o adjuntá una del celular'))}</span>${est}</span>`;
  const cap = esIOS()
    ? `<label class="cap ${c ? 'done' : ''} ${proc ? 'proc' : ''}" data-foto="${k}" data-item="${it.k}">${inner}<input type="file" class="file-in" accept="image/*" data-direct-foto="${k}" data-item="${it.k}"></label>`
    : `<button class="cap ${c ? 'done' : ''} ${proc ? 'proc' : ''}" data-foto="${k}" data-item="${it.k}">${inner}</button>`;
  return `<div class="field">${cap}${o.ej ? `<button class="textbtn ejbtn" data-ej="${esc(o.ej)}" data-ejt="${esc(lbl)}">Ver ejemplo de cómo tiene que salir</button>` : ''}</div>`;
}
function pregsHTML(f, it, pregs){
  let h = '';
  (pregs || []).forEach(q => {
      const v = f[q.campo];
      h += `<div class="field"><label>${q.pregunta} <span class="req">*</span></label><div class="pills" data-campo="${q.campo}">${q.ops.map(([o, l]) => `<button data-v="${o}" aria-pressed="${v === o}" style="${v === o ? 'background:var(--accent);border-color:var(--accent);color:#fff' : ''}">${l}</button>`).join('')}</div>
        ${q.malo && v === q.malo && !it.sinRes ? '<p class="hint warn">Marcá Lo encontré con falla en este punto, dejalo andando y contá en Observaciones qué hiciste.</p>' : ''}</div>`;
      if(q.malo && v === q.malo){
        if(q.foto) h += fotoHTML(f, it, q.foto);
        if(q.texto) h += `<div class="field"><label>${q.texto[1]} <span class="req">*</span></label><textarea data-f="${q.texto[0]}">${esc(f[q.texto[0]] || '')}</textarea></div>`;
      }
    });
  return h;
}
const medidaNum = v => { if(v === undefined || v === null || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const fmtNum = n => String(n).replace('.', ',');
const notaMedida = (m, v) => v === null ? `Correcto: entre ${fmtNum(m.min)} y ${fmtNum(m.max)} ${m.unidad}.` : v < m.min || v > m.max ? `Fuera de rango (${fmtNum(m.min)} a ${fmtNum(m.max)} ${m.unidad}): lo encontraste con falla.` : 'Dentro de rango.';
const notaMedidaFin = (m, v) => v === null ? `Tiene que quedar entre ${fmtNum(m.min)} y ${fmtNum(m.max)} ${m.unidad}.` : v < m.min || v > m.max ? `Sigue fuera de rango (${fmtNum(m.min)} a ${fmtNum(m.max)} ${m.unidad}): no se puede cerrar hasta que quede dentro.` : 'Dentro de rango: arreglado.';
const fueraDe = (m, v) => v !== null && (v < m.min || v > m.max);
// Kg del peso fantasma: null si no se cargó o no es número.
const kgNum = v => { if(v === undefined || v === null || v === '') return null; const n = Number(v); return isNaN(n) ? null : n; };
const notaKgTxt = (kg, fin) => kg === null ? (fin ? 'Tiene que quedar en 0 kg (ideal: 0 a 20 kg; aceptable: menos de 40 kg).' : 'Tiene que ser 0 kg (ideal: 0 a 20 kg; aceptable: menos de 40 kg).')
  : kg < 20 ? 'Ideal.' : kg < 40 ? 'Aceptable.' : fin ? 'Sigue fuera de tolerancia: no se puede cerrar.' : 'Fuera de tolerancia: lo encontraste con falla.';
function verEjemplo(src, titulo){
  const ov = document.createElement('div'); ov.className = 'ejov';
  ov.innerHTML = `<div class="ejcaja"><div class="ejt">Ejemplo: ${esc(titulo)}</div><img src="${esc(src)}" alt="Ejemplo"><button class="btn">Cerrar</button></div>`;
  ov.onclick = () => ov.remove(); document.body.appendChild(ov);
}
function formHTML(){
  const f = S.form, items = itemsDe(f.tipo);
  const mostrarRetryGps = f.gps && !gpsValido(f.gps);
  let h = `<div class="meta">Inicio ${fechaCorta(f.inicio)} · GPS <span id="metaGps">${esc(f.gps || 'buscando…')}</span> <button class="textbtn" style="padding:2px 6px;${mostrarRetryGps ? '' : 'display:none'}" data-act="reintentargps">Reintentar GPS</button><br>Hora y GPS los toma el celular.</div>`;
  if(!f.tipo) h += `<div class="sec"><h4>Tipo de trabajo <span class="req">*</span></h4><div class="pills" data-tipo="1">${Object.entries(TIPOS).map(([k, v]) => `<button data-v="${k}" aria-pressed="${f.tipo === k}" style="${f.tipo === k ? 'background:var(--accent);border-color:var(--accent);color:#fff' : ''}">${v}</button>`).join('')}</div></div>`;
  h += `<div class="sec"><h4>Equipo</h4><div class="field"><label for="bth">Número de BTH: prendé la caja y la tablet, abrí la app de Corvus → CONFIGURACION → INFO, Cód. Balanza <span class="req">*</span></label>
    <div class="bthrow"><span>B-T-H-</span><input type="tel" id="bth" inputmode="numeric" maxlength="4" data-f="bth" value="${esc(f.bth || '')}"></div></div>`;
  h += `<div id="bthEstado">${bthEstadoHTML(f)}</div>`;
  if(f.tipo) h += fotoHTML(f, {k:'equipo'}, FOTO_INFO);
  h += '</div>';
  if(!bthListo(f) || !f.tipo) return h + `<p class="hint" style="padding:0 14px">${!f.tipo ? 'Elegí el tipo de trabajo. ' : ''}${!bthListo(f) ? 'Cargá el número de BTH (3 o 4 dígitos).' : ''} Después aparece el checklist.</p>`;

  items.forEach((it, i) => { h += itemHTML(f, it, i + 1); });
  h += `<div class="sec"><h4>Repuestos Corvus utilizados</h4><p class="crit">Marcá solo los repuestos de Corvus que se cambiaron. Si no se cambió nada, dejalo vacío.${f.r.carga === 'FALLA' ? ' <span class="req">La carga tenía falla: marcá lo que se cambió.</span>' : ''}</p>
    <div class="checks">${REPUESTOS.map(x => `<label><input type="checkbox" data-rep="${esc(x)}" ${f.repuestos.includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div></div>`;
  const hayFalla = Object.values(f.r).includes('FALLA');
  h += `<div class="sec"><h4>Observaciones</h4><div class="field"><label>Qué falló y qué se hizo ${hayFalla ? '<span class="req">*</span>' : ''}</label><textarea data-f="obs">${esc(f.obs || '')}</textarea></div></div>`;
  const sv = salvedades(f), aviso = !f.firma && f.firmaAviso;
  h += `<div class="sec"><h4>Conformidad del cliente</h4><div id="nvboxWrap">${sv.length ? nvboxHTML(sv) : ''}</div><div class="field"><label>Nombre y apellido de quien recibe <span class="req">*</span></label><input type="text" data-f="recibe" value="${esc(f.recibe || '')}"></div>
    <div class="field"><label>Firma <span class="req">*</span></label><canvas class="sig" id="sig"></canvas><div class="sigrow"><span class="hint${aviso ? ' warn' : ''}" id="sigHint">${f.firma ? 'Firma cargada' : aviso ? AVISO_REFIRMA : 'Firmar con el dedo'}</span><button class="textbtn" data-act="borrarfirma">Borrar</button></div></div></div>`;
  if(S.err.length) h += `<div class="errors">${S.err.map(esc).join('<br>')}</div>`;
  return h + `<div id="zonaGuardar">${botonHTML()}</div>`;
}
// Pista del padrón sobre la cámara. Un equipo nuevo todavía no figura, así que no hay dato que mostrar.
function camPadronHTML(f){
  const p = f.bthInfo && typeof f.bthInfo === 'object' && !f.bthInfo.nuevo ? f.bthInfo : null;
  if(!p) return '';
  return `<p class="hint">Según el padrón, este equipo ${p.cam ? 'tiene' : 'no tiene'} cámara.</p>` +
    (f.r.cam === 'NO_TIENE' && p.cam === true ? '<p class="hint warn">El padrón dice que este equipo tiene cámara. Si no la encontraste, contalo en Observaciones.</p>' : '');
}
// Un punto del checklist: resultado, fotos, mediciones, preguntas y videos en el orden en que se hacen.
function itemHTML(f, it, n){
  const r = f.r[it.k];
  let h = `<div class="sec" data-sec="${it.k}"><h4>${n}. ${it.t}</h4><p class="crit">${it.crit}</p>`;
  if(!it.sinRes){
    const ops = it.ops || [['OK','Lo encontré bien'],['FALLA','Lo encontré con falla'], ...(!it.sinNA || r === 'NA' ? [['NA', it.na ? it.na.txt : 'No lo pude verificar']] : [])];
    h += `<div class="estlbl">${it.opcional ? '¿Cómo la encontraste? (opcional)' : '¿Cómo lo encontraste?'}</div><div class="pills" data-item="${it.k}">${ops.map(([v, l]) => `<button data-v="${v}" aria-pressed="${r === v}">${l}</button>`).join('')}</div>`;
    if(r === 'FALLA' && !it.opcional) h += '<p class="hint warn">Lo tenés que dejar andando: arreglalo, sacá la foto de cómo quedó y contá en Observaciones qué hiciste.</p>';
  }
  if(it.otras) h += `<div class="field"><label>Qué otras fallas encontraste</label><textarea data-f="otrasFallas" placeholder="Ej.: cable azul de celdas en mal estado">${esc(f.otrasFallas || '')}</textarea></div>`;
  if(it.k === 'cam'){
    h += `<div id="camPadron">${camPadronHTML(f)}</div>`;
    if(r === 'FALLA') h += '<p class="hint warn">Contá en Observaciones qué falla tiene la cámara.</p>';
  }
  if(it.opcional && !['OK','FALLA'].includes(r)) return h + '</div>';
  if(r === 'NA'){
    if(it.sinNA && v2(f)) h += '<p class="hint warn">Este punto no admite No lo pude verificar: elegí si lo encontraste bien o con falla.</p>';
    else if(it.na) h += `<p class="hint warn">${it.na.hint}</p>` + (it.na.foto ? fotoHTML(f, it, it.na.foto) : '');
    else h += `<div class="field"><label>Por qué no lo pudiste verificar <span class="req">*</span></label><textarea data-f="nv_${it.k}">${esc(f['nv_' + it.k] || '')}</textarea><div class="hint">Queda sin verificar: Soporte lo ve con este motivo y el cliente lo ve arriba de su firma.</div></div>`;
    return h + '</div>';
  }
  const inis = fotosIniciales(it, f.tipo);
  if(inis.some(x => !f.cap[x[0]])){ const sig = fotosDe(it, f).filter(x => !inis.includes(x)).map(x => x[1].replace(/^Foto (de |del )?/i, m => m.toLowerCase()));
    return h + inis.map(x => fotoHTML(f, it, x)).join('') + `<p class="hint warn">Primero ${inis.length > 1 ? 'las fotos' : 'la foto'} de cómo lo encontraste, antes de tocar nada. Después aparecen: ${esc(unirY(sig))}.</p></div>`; }
  if(it.sellado) h += `<div class="field"><label>¿Se selló la caja?</label><select data-f="sellado"><option value="">—</option>${['Sí','No hizo falta'].map(o => `<option ${f.sellado === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
  if(it.kg){
    const kg = kgNum(f.kgFantasma);
    h += `<div class="field"><label>Neto de descarga (kg) <span class="req">*</span></label><input type="text" inputmode="numeric" data-f="kgFantasma" value="${esc(f.kgFantasma ?? '')}"><div class="hint ${kg !== null && kg >= 40 ? 'warn' : ''}" id="kgNota">${notaKgTxt(kg, false)}</div></div>`;
  }
  const fotos = fotosDe(it, f), fin = new Set((it.fotosFin || []).map(x => x[0]).concat([fotoQuedo(it)[0]]));
  fotos.filter(x => !fin.has(x[0]) && !pregsDe(it, f).some(q => q.foto && q.foto[0] === x[0])).forEach(x => { h += fotoHTML(f, it, x); });
  if(it.medida){
    const m = it.medida, v = medidaNum(f[m.campo]);
    h += `<div class="field"><label>${m.label} (${m.unidad}) <span class="req">*</span></label><input type="text" inputmode="decimal" data-f="${m.campo}" value="${esc(f[m.campo] ?? '')}">
      <div class="hint ${fueraDe(m, v) ? 'warn' : ''}" id="nota-${m.campo}">${notaMedida(m, v)}</div></div>`;
  }
  h += pregsHTML(f, it, pregsDe(it, f));
  if(it.antes){
    const a = it.antes, movia = f[a.campo];
    h += `<div class="field"><label>${a.pregunta} <span class="req">*</span></label><div class="pills" data-campo="${a.campo}">${['SI','NO'].map(v => `<button data-v="${v}" aria-pressed="${movia === v}" style="${movia === v ? 'background:var(--accent);border-color:var(--accent);color:#fff' : ''}">${v === 'SI' ? 'Sí' : 'No'}</button>`).join('')}</div>
      ${movia === 'SI' ? '<p class="hint warn">Subí dos videos: uno con el problema y otro con el arreglo.</p>' : ''}</div>`;
    if(movia === 'SI') h += videoHTML(f, it, a.video, a.txt);
  }
  if(it.video){
    const txt = it.antes && f[it.antes.campo] === 'SI' ? it.antes.txtDespues : it.videoFin && r === 'FALLA' ? it.videoFin.txtAntes : (it.videoTxt || 'Video de hasta ' + VIDEO_MAX_SEG + ' s');
    h += `<div class="field">${capVideoControlHTML(f, it, it.video, txt)}
      ${it.instructivo ? `<a class="wa" target="_blank" rel="noopener" href="${esc(it.instructivo)}">Ver el video de cómo se hace</a>` : ''}
      ${CFG.WHATSAPP_SOPORTE ? `<a class="wa" target="_blank" rel="noopener" href="https://wa.me/${esc(CFG.WHATSAPP_SOPORTE)}?text=${encodeURIComponent('Video preventivo ' + f.id + ' B-T-H-' + (f.bth || ''))}">Si el video no sube, mandalo por WhatsApp a Soporte</a>` : ''}</div>`;
  }
  // Peso fantasma con falla: se arregla y se repite la prueba con los kg y el video de después.
  if(it.videoFin && r === 'FALLA'){
    h += '<p class="hint warn">Arreglalo y repetí la prueba.</p>';
    if(it.kg){
      const kf = kgNum(f.kgFantasmaFin);
      h += `<div class="field"><label>Neto de descarga después del arreglo (kg) <span class="req">*</span></label><input type="text" inputmode="numeric" data-f="kgFantasmaFin" value="${esc(f.kgFantasmaFin ?? '')}"><div class="hint ${kf !== null && kf >= 40 ? 'warn' : ''}" id="kgNotaFin">${notaKgTxt(kf, true)}</div></div>`;
    }
    h += videoHTML(f, it, it.videoFin.video, it.videoFin.txt);
  }
  fotos.filter(x => fin.has(x[0])).forEach(x => { h += fotoHTML(f, it, x); });
  if(it.medida && it.medida.campoFin && r === 'FALLA'){
    const m = it.medida, v = medidaNum(f[m.campoFin]);
    h += `<div class="field"><label>${m.labelFin} (${m.unidad}) <span class="req">*</span></label><input type="text" inputmode="decimal" data-f="${m.campoFin}" value="${esc(f[m.campoFin] ?? '')}">
      <div class="hint ${fueraDe(m, v) ? 'warn' : ''}" id="nota-${m.campoFin}">${notaMedidaFin(m, v)}</div></div>`;
  }
  h += pregsHTML(f, it, pregsDe(it, f, true));
  extrasDe(it.k, f).forEach(k => {
    const c = f.cap[k], proc = S.procClave === k, src = fotoSrcDe(c);
    const est = estadoCapturaHTML(f, k, c);
    const inner = `${src ? `<img src="${src}" alt="">` : '<span class="thumb">cámara</span>'}<span><span>Foto adicional</span><br><span class="ps">${proc ? 'Procesando foto…' : fechaCorta(c.hora) + ' · ' + c.kb + ' KB · tocar para repetir'}</span>${est}</span>`;
    const cap = esIOS()
      ? `<label class="cap done ${proc ? 'proc' : ''}" style="flex:1" data-foto="${k}" data-item="${it.k}">${inner}<input type="file" class="file-in" accept="image/*" data-direct-foto="${k}" data-item="${it.k}"></label>`
      : `<button class="cap done ${proc ? 'proc' : ''}" style="flex:1" data-foto="${k}" data-item="${it.k}">${inner}</button>`;
    h += `<div class="field" style="display:flex;gap:8px;align-items:center">${cap}${f.enviadas && f.enviadas[k] ? '' : `<button class="textbtn" data-quitar="${k}">Quitar</button>`}</div>`;
  });
  h += esIOS()
    ? `<label class="textbtn extra-wrap" style="padding:4px 0" data-extra="${it.k}">${it.otras ? '+ Agregar una foto' : '+ Agregar otra foto'}<input type="file" class="file-in" accept="image/*" data-direct-extra="${it.k}"></label>`
    : `<button class="textbtn" style="padding:4px 0" data-extra="${it.k}">${it.otras ? '+ Agregar una foto' : '+ Agregar otra foto'}</button>`;
  return h + '</div>';
}

// Cada requisito lleva su sección (sec) y el dato que falta (dato), para resumir por punto y no por cantidad de datos.
const SECCIONES = {tipo:'el tipo de trabajo', equipo:'el equipo', rep:'los repuestos', obs:'las observaciones', conf:'la conformidad del cliente'};
function requisitos(f = S.form){
  if(!f) return [];
  const req = [];
  const add = (ok, sec, dato, txt) => req.push({ok: !!ok, sec, dato, txt});
  add(f.tipo, 'tipo', 'el tipo de trabajo', 'Falta elegir el tipo de trabajo.');
  add(bthListo(f), 'equipo', 'el número de BTH', 'Equipo: falta el número de BTH.');
  if(!bthListo(f) || !f.tipo) return req;
  if(v2(f)) add(f.cap.info, 'equipo', 'la foto de la pantalla INFO', 'Equipo: falta la foto de la pantalla CONFIGURACION → INFO.');
  itemsDe(f.tipo).forEach((it, i) => {
    const n = i + 1, r = f.r[it.k], p = `Punto ${n} (${it.t})`, a = (ok, dato) => add(ok, n, dato, `${p}: falta ${dato}.`);
    if(!it.sinRes && !it.opcional) a(r, 'el resultado');
    // Un punto opcional sin revisar (o sin cámara) no pide nada más.
    if(it.opcional && r !== 'OK' && r !== 'FALLA') return;
    if(r === 'NA' && it.sinNA && v2(f)){ add(false, n, 'elegir si lo encontraste bien o con falla', `${p}: no admite No lo pude verificar; elegí si lo encontraste bien o con falla.`); return; }
    if(r === 'NA'){ fotosDe(it, f).forEach(([k, lbl]) => a(f.cap[k], 'la ' + lbl.charAt(0).toLowerCase() + lbl.slice(1))); if(!it.na) a((f['nv_' + it.k] || '').trim(), 'el motivo por el que no lo pudiste verificar'); return; }
    fotosDe(it, f).forEach(([k, lbl]) => a(f.cap[k], (/^foto/i.test(lbl) ? 'la ' : '') + lbl.charAt(0).toLowerCase() + lbl.slice(1)));
    [...pregsDe(it, f), ...pregsDe(it, f, true)].forEach(q => {
      a(f[q.campo], q.dato);
      if(q.malo && f[q.campo] === q.malo){
        if(q.texto) a((f[q.texto[0]] || '').trim(), q.texto[1].toLowerCase());
        if(!it.sinRes && r === 'OK') add(false, n, 'marcar Lo encontré con falla (esa respuesta es una falla)', `${p}: con esa respuesta lo encontraste con falla.`);
      }
    });
    if(it.medida){
      const m = it.medida, v = medidaNum(f[m.campo]);
      a(v !== null, 'cargar la ' + m.label.charAt(0).toLowerCase() + m.label.slice(1));
      if(v !== null && r === 'OK' && (v < m.min || v > m.max)) add(false, n, `marcar Lo encontré con falla (fuera de ${fmtNum(m.min)} a ${fmtNum(m.max)} ${m.unidad} es falla)`, `${p}: la medición está fuera de rango, lo encontraste con falla.`);
      if(m.campoFin && r === 'FALLA' && v2(f)){
        const w = medidaNum(f[m.campoFin]);
        a(w !== null, 'cargar la ' + m.labelFin.charAt(0).toLowerCase() + m.labelFin.slice(1));
        if(fueraDe(m, w)) add(false, n, `dejar la medición dentro de ${fmtNum(m.min)} a ${fmtNum(m.max)} ${m.unidad}`, `${p}: después del arreglo sigue fuera de rango (${fmtNum(m.min)} a ${fmtNum(m.max)} ${m.unidad}).`);
      }
    }
    if(it.antes){
      a(f[it.antes.campo], 'responder si los kg se movían');
      if(f[it.antes.campo] === 'SI') a(f.cap[it.antes.video], 'el video de antes de arreglar');
    }
    if(it.video) a(f.cap[it.video], `el video${it.antes && f[it.antes.campo] === 'SI' ? ' de después de arreglar' : it.videoFin && r === 'FALLA' ? ' de antes de arreglar' : ''}`);
    if(it.videoFin && r === 'FALLA' && v2(f)) a(f.cap[it.videoFin.video], 'el video de después de arreglar');
    if(it.kg){
      const kg = Number(f.kgFantasma);
      a(!(f.kgFantasma === undefined || f.kgFantasma === '' || isNaN(kg) || kg < 0), 'cargar el neto de descarga (kg)');
      if(r === 'OK' && kg >= 40) add(false, n, 'marcar Lo encontré con falla (con 40 kg o más es falla)', `${p}: con 40 kg o más lo encontraste con falla.`);
      if(r === 'FALLA' && v2(f)){
        const kf = kgNum(f.kgFantasmaFin);
        a(kf !== null && kf >= 0, 'cargar el neto de descarga después del arreglo (kg)');
        if(kf !== null && kf >= 40) add(false, n, 'dejar el neto de descarga en menos de 40 kg', `${p}: después del arreglo sigue con 40 kg o más.`);
      }
    }
  });
  if(Object.values(f.r).includes('FALLA')) add((f.obs || '').trim(), 'obs', 'describir la falla en Observaciones', 'Hay una falla: describila en Observaciones.');
  if(f.r.carga === 'FALLA') add(f.repuestos.length, 'rep', 'marcar en Repuestos lo que se cambió', 'Carga de la tablet: marcá en Repuestos lo que se cambió.');
  add((f.recibe || '').trim(), 'conf', 'el nombre de quien recibe', 'Conformidad: falta el nombre de quien recibe.');
  add(f.firma && (!v2(f) || f.firmaNA === firmaClave(f)), 'conf', 'la firma del cliente', f.firma ? 'Conformidad: ' + AVISO_REFIRMA : 'Conformidad: falta la firma.');
  return req;
}
const faltantes = (f = S.form) => requisitos(f).filter(r => !r.ok).map(r => r.txt);
const unirY = xs => xs.length < 2 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
function rangos(ns){
  const out = []; let i = 0;
  while(i < ns.length){ let j = i; while(j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    if(j - i >= 2) out.push(ns[i] + ' a ' + ns[j]); else for(let k = i; k <= j; k++) out.push(String(ns[k]));
    i = j + 1; }
  return out;
}
// Resumen corto de lo que falta: con uno o dos datos los nombra; con más, nombra los puntos y secciones.
function resumenFalta(f = S.form){
  const m = requisitos(f).filter(r => !r.ok); if(!m.length) return '';
  const lugar = s => typeof s === 'number' ? 'en el punto ' + s : s === 'conf' ? 'en la conformidad' : '';
  // Si falta el resultado, falta el punto entero: se nombra el punto y no sus datos sueltos.
  if(m.length <= 2 && !m.some(r => r.dato === 'el resultado')) return 'Falta ' + unirY(m.map(r => (r.dato + ' ' + lugar(r.sec)).trim())) + '.';
  const nums = [...new Set(m.filter(r => typeof r.sec === 'number').map(r => r.sec))].sort((a, b) => a - b);
  const otras = [...new Set(m.filter(r => typeof r.sec !== 'number').map(r => r.sec))].map(s => SECCIONES[s]);
  const partes = [];
  if(nums.length){ const rs = rangos(nums); partes.push((nums.length === 1 ? 'el punto ' : 'los puntos ') + (otras.length ? rs.join(', ') : unirY(rs))); }
  return 'Falta completar ' + unirY(partes.concat(otras)) + '.';
}
function progresoHTML(){
  if(!bthListo(S.form) || !S.form.tipo) return '<div class="prog" id="prog"><div class="prog-top"><span>Cargá el equipo para empezar</span><b>0%</b></div><div class="bar big"><i style="width:0"></i></div></div>';
  const req = requisitos(), ok = req.filter(r => r.ok).length, pct = Math.round(100 * ok / req.length);
  return `<div class="prog" id="prog"><div class="prog-top"><span>${pct === 100 ? 'Checklist completo' : 'Progreso del checklist'}</span><b>${ok} de ${req.length}</b></div><div class="bar big"><i style="width:${pct}%;${pct < 100 ? 'background:var(--accent)' : ''}"></i></div></div>`;
}
function botonHTML(){
  if(!bthListo(S.form) || !S.form.tipo) return '';
  const n = faltantes().length, red = S.red ? 'y enviar' : 'en el celular';
  const pdf = '<button class="textbtn" style="display:block;margin:4px auto 14px" data-act="imprimirForm">Ver / Guardar informe en PDF</button>';
  if(!n) return `<button class="btn-main" data-act="guardar">Cerrar caso: guardar ${red}</button>${pdf}`;
  return `<p class="hint warn" style="margin:14px 14px 0;font-weight:600">${esc(resumenFalta())}</p>
    <button class="btn-main" style="background:var(--warn)" data-act="guardar">Guardar incompleto</button>
    <p class="hint" style="margin:0 14px">Queda en Inconclusos y lo podés completar después. Se cierra cuando no falte nada.</p>
    <button class="textbtn" style="display:block;margin:0 auto 4px" data-act="verfalta">Ver qué falta</button>${pdf}`;
}
function notaKg(){
  if(!S.form) return;
  [['#kgNota', 'kgFantasma', false], ['#kgNotaFin', 'kgFantasmaFin', true]].forEach(([sel, campo, fin]) => {
    const n = $(sel); if(!n) return;
    const kg = kgNum(S.form[campo]);
    n.textContent = notaKgTxt(kg, fin); n.className = 'hint' + (kg !== null && kg >= 40 ? ' warn' : '');
  });
}
function refrescarProgreso(){
  notaKg();
  ITEMS.filter(it => it.medida).forEach(it => {
    const m = it.medida; if(!S.form) return;
    [[m.campo, notaMedida], ...(m.campoFin ? [[m.campoFin, notaMedidaFin]] : [])].forEach(([campo, nota]) => {
      const n = $('#nota-' + campo); if(!n) return;
      const v = medidaNum(S.form[campo]); n.textContent = nota(m, v); n.className = 'hint' + (fueraDe(m, v) ? ' warn' : '');
    });
  });
  // Un motivo de "no lo pude verificar" editado después de firmar invalida la firma y actualiza el cuadro sobre ella.
  const nv = $('#nvboxWrap'); if(nv && S.form){ const sv = salvedades(S.form); nv.innerHTML = sv.length ? nvboxHTML(sv) : ''; }
  if(firmaDesactualizada(S.form)) iniciarFirma();
  const p = $('#prog'); if(p) p.outerHTML = progresoHTML();
  const z = $('#zonaGuardar'); if(z){ z.innerHTML = botonHTML(); z.querySelectorAll('[data-act]').forEach(b => b.onclick = ev => { ev.preventDefault(); accion(b.dataset.act); }); }
  guardarBorrador();
}

/* ---------- Captura de fotos y videos (sin display:none ni .click() por JS) ---------- */
function setProcesando(clave, texto){
  const prev = S.procClave;
  S.procClave = clave || null;
  if(prev && prev !== clave){
    const pel = document.querySelector(`[data-foto="${prev}"], [data-video="${prev}"]`);
    if(pel) pel.classList.remove('proc');
  }
  if(clave){
    const el = document.querySelector(`[data-foto="${clave}"], [data-video="${clave}"]`);
    if(el){
      el.classList.add('proc');
      const ps = el.querySelector('.ps');
      if(ps && texto) ps.textContent = texto;
    }
  }
}
async function comprimirFoto(file, max = 1280, calidad = 0.75){
  const url = URL.createObjectURL(file);
  let c = null;
  try{
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('Imagen inválida'));
      im.src = url;
    });
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if(!w0 || !h0) throw new Error('Imagen vacía');
    const k = Math.min(1, max / Math.max(w0, h0));
    c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k));
    c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(res => {
      if(c.toBlob) c.toBlob(b => res(b), 'image/jpeg', calidad);
      else res(null);
    });
    if(blob && blob.size) return blob;
    const b64 = c.toDataURL('image/jpeg', calidad).split(',')[1] || '';
    if(!b64) throw new Error('No se pudo comprimir');
    return b64ABlob(b64, 'image/jpeg');
  } finally {
    if(c){ c.width = 0; c.height = 0; }
    URL.revokeObjectURL(url);
  }
}
function avisoGuardarCaptura(e, esVideo){
  const tipo = esVideo ? 'el video' : 'la foto';
  const nombre = (e && e.name) || '';
  if(nombre === 'QuotaExceededError'){
    mostrarAviso('No hay espacio suficiente en el celular para guardar ' + tipo + '. Liberá espacio y volvé a intentarlo.');
    return;
  }
  const detalle = (e && e.message) ? e.message : (nombre || 'error desconocido');
  if((e && e.lectura) || nombre === 'NotReadableError' || nombre === 'SecurityError'){
    mostrarAviso('No se pudo leer ' + tipo + ' del celular (' + detalle + '). Probá volver a elegirlo o capturarlo.');
    return;
  }
  mostrarAviso('No se pudo guardar ' + tipo + ' en el celular (' + detalle + '). Si falta espacio liberá almacenamiento; si no, volvé a intentarlo.');
}
async function guardarCapturaBlob(f, clave, item, tipo, mime, blob){
  const bk = blobKeyDe(f.id, clave);
  await blobGuardar(bk, blob);
  if(S.form !== f){
    blobBorrar(bk).catch(() => {});
    return false;
  }
  const viejoKey = f.cap[clave] && f.cap[clave].blobKey;
  if(tipo === 'foto') setPreviewUrl(bk, blob);
  const hora = ahora();
  f.cap[clave] = {tipo, mime, blobKey:bk, bytes:blob.size, kb:Math.max(1, Math.round(blob.size / 1024)), hora, item};
  if(tipo === 'video' && esIOS() && !puedeGrabarEnApp()){
    precargarCopia(bk, nombreArchivoCopia(f.bth, clave, hora, mime), mime);
  }
  if(viejoKey && viejoKey !== bk){
    liberarPreviewKey(viejoKey);
    copiasCache.delete(viejoKey);
    if(!f.cerrando){
      clearTimeout(borradorT);
      f.resumen = calcularResumen(f);
      kvGuardar('caso:' + f.id, f).then(() => { S.avisoEspacio = false; borrarBlobSiLibre(viejoKey, f.id); }, () => {});
    }
  }
  const esVideo = tipo === 'video';
  if(!bthListo(f)){
    mostrarToast((esVideo ? 'Video' : 'Foto') + ' guardado — completá el BTH para subirlo');
  } else {
    if(!navigator.onLine) mostrarToast('Sin señal: guardado, se sube al volver', 'warn');
    else mostrarToast(esVideo ? 'Subiendo video (' + fmtMb(blob.size) + ' MB)…' : 'Subiendo foto…');
    encolarCapturaInmediata(f, clave).catch(() => {});
  }
  return true;
}
async function procesarFotoArchivo(clave, item, file, desdeCamara){
  const f = S.form;
  if(!file || !f) return;
  setProcesando(clave, 'Procesando foto…');
  try{
    let blob = null;
    try{ blob = await comprimirFoto(file); }
    catch(e){ blob = null; }
    if(!blob || !blob.size || S.form !== f){
      if(S.form === f){
        setProcesando(null);
        render();
        await mostrarAviso(desdeCamara ? 'No se pudo leer la foto. Sacala de nuevo.' : 'No se pudo leer esa foto. Elegí otra o sacala con la cámara.');
      }
      return;
    }
    let ok = false;
    try{ ok = await guardarCapturaBlob(f, clave, item, 'foto', 'image/jpeg', blob); }
    catch(e){ setProcesando(null); render(); avisoGuardarCaptura(e, false); return; }
    if(!ok || S.form !== f) return;
    setProcesando(null);
    render(); guardarBorrador();
  } finally {
    if(S.procClave === clave) setProcesando(null);
  }
}

/* ---------- Video ---------- */
let VIDEO_MAX_SEG = 60;
const VIDEO_MIMES = ['video/webm', 'video/mp4', 'video/quicktime', 'video/x-m4v', 'video/3gpp', 'video/x-matroska'];
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
function normalizarMimeVideo(file){
  let m = String(file && file.type || '').split(';')[0].trim().toLowerCase();
  if(!m || m === 'application/octet-stream'){
    const ext = (String(file && file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || '';
    const mapa = {mov:'video/quicktime', mp4:'video/mp4', m4v:'video/x-m4v', webm:'video/webm', '3gp':'video/3gpp', '3gpp':'video/3gpp', mkv:'video/x-matroska'};
    m = mapa[ext] || 'video/mp4';
  }
  return m;
}
async function procesarVideoArchivo(clave, item, file){
  const f = S.form;
  if(!file || !f) return;
  if(!file.size){ await mostrarAviso('El video quedó vacío. Grabalo de nuevo.'); return; }
  if(file.size > MAX_VIDEO_BYTES){ await mostrarAviso('El video pesa ' + (file.size / 1048576).toFixed(0) + ' MB y el máximo es 100 MB. Recortalo o grabá uno más corto (10 a 15 s).'); return; }
  const mime = normalizarMimeVideo(file);
  if(VIDEO_MIMES.indexOf(mime) < 0){ await mostrarAviso('Ese video no se puede subir (formato ' + mime + '). Grabalo con la cámara del celular o en MP4/MOV/WebM.'); return; }
  setProcesando(clave, 'Procesando video…');
  try{
    let ok = false;
    try{ ok = await guardarCapturaBlob(f, clave, item, 'video', mime, file); }
    catch(e){ setProcesando(null); render(); avisoGuardarCaptura(e, true); return; }
    if(!ok || S.form !== f) return;
    setProcesando(null);
    render(); guardarBorrador();
  } finally {
    if(S.procClave === clave) setProcesando(null);
  }
}
const mimeGrabacion = () => {
  if(!window.MediaRecorder) return null;
  const lista = esIOS() ? ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'] : ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  return lista.find(m => MediaRecorder.isTypeSupported(m));
};
const puedeGrabarEnApp = () => !S.sinCamara && !!mimeGrabacion() && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
// Menú en Android/Desktop: cada opción de archivo es un <label> real con <input type="file" class="file-in"> adentro (sin .click() por JS).
function menuCaptura({capturarHtml, adjuntarHtml, extraHtml = '', alGrabar, alArchivo, onMount}){
  const ov = document.createElement('div'); ov.className = 'menucap';
  ov.innerHTML = `<div class="caja">${capturarHtml}${adjuntarHtml}${extraHtml}<button class="textbtn" data-op="cancelar">Cancelar</button></div>`;
  document.body.appendChild(ov);
  if(onMount) onMount(ov);
  ov.querySelectorAll('input[type="file"]').forEach(inp => {
    const desdeCamara = inp.hasAttribute('capture');
    inp.onchange = () => {
      const file = inp.files && inp.files[0];
      ov.remove();
      if(file) alArchivo(file, desdeCamara);
    };
    inp.addEventListener('cancel', () => ov.remove());
  });
  ov.onclick = ev => {
    if(ev.target === ov || ev.target.closest('button[data-op="cancelar"]')){ ov.remove(); return; }
    const btnCap = ev.target.closest('button[data-op="capturar"]');
    if(btnCap && alGrabar){ ov.remove(); alGrabar(); }
  };
}
function elegirFoto(clave, item){
  menuCaptura({
    capturarHtml: '<label class="btn-main" data-op="capturar">Sacar foto<input type="file" class="file-in" accept="image/*" capture="environment"></label>',
    adjuntarHtml: '<label class="btn-main sec" data-op="adjuntar">Adjuntar una foto del celular<input type="file" class="file-in" accept="image/*"></label>',
    alArchivo: (file, desdeCamara) => procesarFotoArchivo(clave, item, file, desdeCamara),
  });
}
async function verVideoLocal(blobKey, titulo){
  const blob = await blobLeer(blobKey).catch(() => null);
  if(!blob){ await mostrarAviso('No se encontró el video en este celular.'); return; }
  const url = URL.createObjectURL(blob);
  const ov = document.createElement('div'); ov.className = 'modalov';
  ov.innerHTML = `<div class="modalcaja" role="dialog" aria-modal="true"><div class="ejt" style="font-weight:700;margin:0 0 10px">${esc(titulo || 'Video')}</div><video controls playsinline style="width:100%;max-height:65vh;border-radius:8px;background:#000;display:block"></video><div class="modalbtns" style="margin-top:12px"><button type="button" class="btn sec2" data-modal="cerrar">Cerrar</button></div></div>`;
  const vid = ov.querySelector('video');
  vid.src = url;
  const cerrar = () => {
    try{ vid.pause(); vid.removeAttribute('src'); vid.load(); }catch(_){}
    URL.revokeObjectURL(url);
    ov.remove();
  };
  ov.onclick = ev => { if(ev.target === ov || ev.target.closest('[data-modal="cerrar"]')) cerrar(); };
  document.body.appendChild(ov);
}
function elegirVideo(clave, item){
  const grabar = puedeGrabarEnApp();
  const f = S.form, c = f && f.cap && f.cap[clave];
  const tieneCopia = !!(c && c.blobKey);
  const nombreCopia = tieneCopia ? nombreArchivoCopia(f.bth, clave, c.hora, c.mime) : '';
  if(tieneCopia) precargarCopia(c.blobKey, nombreCopia, c.mime);
  menuCaptura({
    capturarHtml: grabar
      ? '<button class="btn-main" data-op="capturar">Grabar video (liviano)</button>'
      : '<label class="btn-main" data-op="capturar">Grabar con la cámara del celular<input type="file" class="file-in" accept="video/*" capture="environment"></label>',
    adjuntarHtml: '<label class="btn-main sec" data-op="adjuntar">Adjuntar un video del celular<input type="file" class="file-in" accept="video/*,video/mp4,video/quicktime"></label>',
    extraHtml: tieneCopia ? '<button type="button" class="btn-main sec" data-op="ver">▶ Ver video</button><button type="button" class="btn-main sec" data-op="copia">Guardar copia en el celular</button>' : '',
    alGrabar: grabar ? () => grabarVideo(clave, item) : null,
    alArchivo: file => procesarVideoArchivo(clave, item, file),
    onMount: tieneCopia ? ov => {
      const btnVer = ov.querySelector('[data-op="ver"]');
      if(btnVer) btnVer.onclick = ev => {
        ev.stopPropagation();
        ov.remove();
        verVideoLocal(c.blobKey, rotuloFoto(clave));
      };
      const btn = ov.querySelector('[data-op="copia"]');
      if(btn) btn.onclick = ev => {
        ev.stopPropagation();
        compartirCopiaSync(c.blobKey, nombreCopia, c.mime, btn);
      };
    } : null,
  });
}
function sinCamaraApp(){
  S.sinCamara = true;
  if(S.pant === 'form') render();
  return mostrarAviso('No se pudo usar la cámara dentro de la app. Tocá de nuevo el botón del video para grabar con la cámara del celular (10 a 15 s).');
}
async function grabarVideo(clave, item, onListo){
  const mime = mimeGrabacion();
  if(S.sinCamara || !mime || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  let stream = null;
  try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:640}, height:{ideal:480}, frameRate:{ideal:15}}, audio:false}); }
  catch(e){ return sinCamaraApp(); }
  const f = S.form;
  const ov = document.createElement('div'); ov.className = 'rec';
  ov.innerHTML = '<video autoplay playsinline muted></video><div class="ctrl"><span id="recT">Listo para grabar</span><button id="recBtn" style="background:#c0392b;color:#fff">Grabar</button><button id="recCancel">Cancelar</button></div>';
  document.body.appendChild(ov);
  const v = ov.querySelector('video');
  v.playsInline = true; v.muted = true; v.srcObject = stream; v.play().catch(() => {});
  let rec = null, partes = [], t0 = 0, timer = null, cancelado = false, cerrado = false;
  const onVis = () => { if(document.visibilityState === 'hidden'){ if(rec && rec.state === 'recording') detener(); else { cancelado = true; cerrar(); } } };
  const cerrar = () => {
    if(cerrado) return;
    cerrado = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVis);
    stream.getTracks().forEach(t => { t.onended = null; t.stop(); });
    ov.remove();
  };
  const detener = () => { if(rec && rec.state === 'recording') rec.stop(); };
  document.addEventListener('visibilitychange', onVis);
  stream.getTracks().forEach(t => {
    t.onended = () => { if(rec && rec.state === 'recording') detener(); else { cancelado = true; cerrar(); } };
  });
  ov.querySelector('#recCancel').onclick = () => { cancelado = true; detener(); cerrar(); };
  ov.querySelector('#recBtn').onclick = () => {
    const btn = ov.querySelector('#recBtn');
    if(rec){ detener(); return; }
    try{ rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 450000}); }
    catch(e){
      try{ rec = new MediaRecorder(stream, {mimeType: mime}); }
      catch(e2){ cerrar(); return sinCamaraApp(); }
    }
    rec.onerror = () => { cancelado = true; cerrar(); sinCamaraApp(); };
    rec.ondataavailable = e => { if(e.data && e.data.size) partes.push(e.data); };
    rec.onstop = async () => {
      clearInterval(timer);
      if(cancelado){ cerrar(); return; }
      const finalMime = ((rec.mimeType || mime).split(';')[0] || 'video/webm').toLowerCase();
      const blob = new Blob(partes, {type: finalMime});
      cerrar();
      if(!blob.size){ await mostrarAviso('El video quedó vacío. Grabalo de nuevo.'); return; }
      if(blob.size > MAX_VIDEO_BYTES){ await mostrarAviso('El video pesa ' + (blob.size / 1048576).toFixed(0) + ' MB y el máximo es 100 MB. Grabá uno más corto.'); return; }
      if(onListo){ await onListo(blob, finalMime); return; }
      if(S.form !== f) return;
      let ok = false;
      try{ ok = await guardarCapturaBlob(f, clave, item, 'video', finalMime, blob); }
      catch(e){ avisoGuardarCaptura(e, true); return; }
      if(!ok || S.form !== f) return;
      render(); guardarBorrador();
    };
    try{ rec.start(); } catch(e){ cerrar(); return sinCamaraApp(); }
    t0 = Date.now(); btn.textContent = 'Detener';
    timer = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      const rt = ov.querySelector('#recT'); if(rt) rt.textContent = 'Grabando ' + s + ' s de ' + VIDEO_MAX_SEG;
      if(s >= VIDEO_MAX_SEG) detener();
    }, 250);
  };
}

/* ---------- Firma ---------- */
let sigAncho = 0, sigResizeT = 0;
function reajustarFirma(){
  if(S.pant !== 'form' || !S.form) return;
  const c = $('#sig'); if(!c) return;
  const w = Math.round(c.getBoundingClientRect().width);
  if(w >= 10 && w !== sigAncho) iniciarFirma();
}
function iniciarFirma(){
  const c = $('#sig'); if(!c) return;
  // La firma vale para la lista de salvedades que vio el cliente: si cambió, se borra y se pide de nuevo.
  if(firmaDesactualizada(S.form)){ Object.assign(S.form, {firma:null, firmaHora:null, firmaNA:null, firmaAviso:true}); guardarBorrador(); }
  const hint = $('#sigHint'), aviso = !S.form.firma && S.form.firmaAviso;
  if(hint){ hint.textContent = S.form.firma ? 'Firma cargada' : aviso ? AVISO_REFIRMA : 'Firmar con el dedo'; hint.className = 'hint' + (aviso ? ' warn' : ''); }
  const r = c.getBoundingClientRect();
  if(r.width < 10) return;
  sigAncho = Math.round(r.width);
  const dpr = window.devicePixelRatio || 1;
  c.width = r.width * dpr; c.height = r.height * dpr;
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#1f2328';
  if(S.form.firma){ const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = 'data:image/png;base64,' + S.form.firma; }
  let abajo = false, movs = 0;
  const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = e => { abajo = true; movs = 0; try{ c.setPointerCapture(e.pointerId); }catch(_){} ctx.beginPath(); ctx.moveTo(...pos(e)); };
  c.onpointermove = e => { if(!abajo) return; movs++; ctx.lineTo(...pos(e)); ctx.stroke(); };
  c.onpointercancel = () => { abajo = false; };
  c.onpointerup = () => { if(!abajo) return; abajo = false; if(movs < 3 && !S.form.firma) return; S.form.firma = c.toDataURL('image/png').split(',')[1]; S.form.firmaHora = ahora(); S.form.firmaNA = firmaClave(S.form); S.form.firmaAviso = false;
    const h = $('#sigHint'); if(h){ h.textContent = 'Firma cargada'; h.className = 'hint'; } refrescarProgreso(); };
}

function videoHTML(f, it, clave, txt){
  return `<div class="field">${capVideoControlHTML(f, it, clave, txt)}</div>`;
}

/* ---------- Fotos adicionales ---------- */
// Clave de una foto adicional: <ítem>x<n>, por ejemplo conecx2.
function extrasDe(item, f = S.form){ if(!f || !f.cap) return []; const re = new RegExp('^' + item + 'x[0-9]+$'); return Object.keys(f.cap).filter(k => re.test(k)).sort((a, b) => Number(a.split('x').pop()) - Number(b.split('x').pop())); }
function nuevaExtra(item, f = S.form){ const ns = extrasDe(item, f).map(k => Number(k.split('x').pop())); return item + 'x' + ((ns.length ? Math.max(...ns) : 1) + 1); }
function quitarExtra(k){
  const f = S.form, c = f && f.cap[k];
  if(!f || f.cerrando) return;
  const cap = Object.assign({}, f.cap); Reflect.deleteProperty(cap, k);
  f.cap = cap;
  if(c && c.blobKey){
    liberarPreviewKey(c.blobKey);
    copiasCache.delete(c.blobKey);
  }
  render();
  conColaPausada(async () => {
    if(!f || f.cerrando) return;
    const deletedBlobKeys = [];
    if(c && c.blobKey) deletedBlobKeys.push(c.blobKey);
    const genAntes = borradorGen;
    let fParaKv = null;
    await idb(['cola', 'kv'], 'readwrite', tx => {
      const stCola = tx.objectStore('cola');
      const stKv = tx.objectStore('kv');
      const g = stCola.getAll();
      g.onsuccess = () => {
        const todos = g.result || [];
        todos.forEach(x => {
          if(!x || x.id !== f.id || x.tipo !== 'archivo' || !x.payload || x.payload.clave !== k) return;
          stCola.delete(x.k);
          if(x.blobKey) deletedBlobKeys.push(x.blobKey);
        });
        const enviadas = Object.assign({}, f.enviadas || {});
        if(c && enviadas[k] === c.hora) delete enviadas[k];
        fParaKv = Object.assign({}, f, {enviadas});
        fParaKv.resumen = calcularResumen(fParaKv);
        stKv.put(fParaKv, 'caso:' + f.id);
      };
    }).catch(() => {});
    if(fParaKv){
      if(borradorGen === genAntes) clearTimeout(borradorT);
      f.enviadas = fParaKv.enviadas;
      f.resumen = fParaKv.resumen;
      S.avisoEspacio = false;
      upsertCasoMemoria(casoATarjeta(f));
    }
    if(deletedBlobKeys.length) await borrarBlobsSiLibres(deletedBlobKeys, f.id, false).catch(() => {});
    await contarCola();
  });
}

/* ---------- Guardar ---------- */
// Observaciones que se envían: las del técnico y, si las cargó, las otras fallas detectadas.
const obsEnvio = f => [(f.obs || '').trim(), (f.otrasFallas || '').trim() && 'Otras fallas detectadas: ' + f.otrasFallas.trim()].filter(Boolean).join('\n');
function clavesEsperadas(f = S.form){
  if(!f) return [];
  const ks = [];
  if(v2(f) || (f.cap && f.cap.info)) ks.push('info');
  itemsDe(f.tipo).forEach(it => {
    const r = f.r[it.k];
    if(r === 'NA') return fotosDe(it, f).forEach(([k]) => ks.push(k));
    if(it.opcional && r !== 'OK' && r !== 'FALLA') return;
    fotosDe(it, f).forEach(([k]) => ks.push(k)); extrasDe(it.k, f).forEach(k => ks.push(k));
    if(it.antes && f[it.antes.campo] === 'SI') ks.push(it.antes.video); if(it.video) ks.push(it.video);
    if(it.videoFin && r === 'FALLA' && (v2(f) || (f.cap && f.cap[it.videoFin.video]))) ks.push(it.videoFin.video);
  });
  ks.push('firma');
  return ks;
}
function armarPayloadChecklist(f, parcial, claves, falta){
  const faltantesArr = Array.isArray(falta) ? falta : (falta ? String(falta).split('\n').filter(Boolean) : []);
  return {
    id:f.id, tipo:f.tipo, bth:f.bth, inicio:f.inicio, gps:f.gps, r:Object.fromEntries(itemsDe(f.tipo).map(it => [it.k, f.r[it.k] || ''])),
    sellado:f.sellado || '', conecMovia:f.conecMovia || '', adulterado:f.adulterado || '', adultDesc:f.adulterado === 'SI' ? (f.adultDesc || '') : '', polaridad:f.polaridad || '', pines:f.pines || '', pulsador:f.pulsador || '', noVerif:itemsDe(f.tipo).filter(it => !it.na && f.r[it.k] === 'NA').map(it => it.t + ': ' + (f['nv_' + it.k] || '').trim()).join('\n'), limpia:f.limpia || '', cjsell:f.cjsell || '', tension:medidaNum(f.tension) ?? '', sensAuto:f.sensAuto || '', sensFirme:f.sensFirme || '', sensLuz:f.sensLuz || '', sensDist:medidaNum(f.sensDist) ?? '', kgFantasma:f.kgFantasma ?? '',
    tensionFin:f.r.alim === 'FALLA' ? medidaNum(f.tensionFin) ?? '' : '', sensDistFin:f.r.sens === 'FALLA' ? medidaNum(f.sensDistFin) ?? '' : '', kgFantasmaFin:f.r.fant === 'FALLA' ? f.kgFantasmaFin ?? '' : '', hora:horaPrueba(f), repuestos:f.repuestos, obs:obsEnvio(f), recibe:f.recibe || '',
    claves, parcial, faltantes: faltantesArr,
  };
}
async function actualizarBthEnCola(f){
  if(!f || S.form !== f || f.cerrando || !bthListo(f)) return;
  await conColaPausada(async () => {
    if(!f || S.form !== f || f.cerrando || !bthListo(f)) return;
    await idb('cola', 'readwrite', st => {
      const g = st.getAll();
      g.onsuccess = () => {
        (g.result || []).forEach(x => {
          if(x && x.id === f.id && x.tipo === 'checklist' && x.payload && x.payload.bth !== f.bth){
            st.put(Object.assign({}, x, {payload: Object.assign({}, x.payload, {bth: f.bth})}));
          }
        });
      };
    }).catch(() => {});
  });
}
function programarEncoladoBth(f, inmediato = false){
  clearTimeout(bthEncolarTimer);
  bthEncolarTimer = null;
  if(!f || S.form !== f || f.cerrando || !bthListo(f)) return;
  const correr = () => {
    bthEncolarTimer = null;
    if(!f || S.form !== f || f.cerrando || !bthListo(f)) return;
    actualizarBthEnCola(f);
    encolarCapturasPendientes(f);
  };
  if(inmediato) correr();
  else bthEncolarTimer = setTimeout(correr, 800);
}
async function encolarCapturaInmediata(f, clave){
  return await conColaPausada(async () => {
    if(!f || S.form !== f || f.cerrando || !bthListo(f) || !f.tipo) return false;
    const c = f.cap && f.cap[clave];
    if(!c || !c.blobKey || (f.enviadas && f.enviadas[clave] === c.hora)) return false;
    const blob = await blobLeer(c.blobKey).catch(() => null);
    if(!blob) return false;
    if(S.form !== f || f.cerrando || !bthListo(f) || !f.tipo || !f.cap || f.cap[clave] !== c) return false;
    const claves = clavesEsperadas(f);
    const yaConocido = Object.keys(f.enviadas || {}).length > 0 || S.mios.some(x => x.id === f.id);
    const deletedBlobKeys = [];
    let fParaKv = null;
    let genAntes = borradorGen;
    await idb(['cola', 'kv'], 'readwrite', tx => {
      const stCola = tx.objectStore('cola');
      const stKv = tx.objectStore('kv');
      const g = stCola.getAll();
      g.onsuccess = () => {
        if(S.form !== f || f.cerrando || !bthListo(f) || !f.tipo || !f.cap || f.cap[clave] !== c) return;
        const todos = g.result || [];
        let chExistente = false;
        let yaEnCola = false;
        todos.forEach(x => {
          if(!x || x.id !== f.id) return;
          if(x.tipo === 'archivo' && x.payload && x.payload.clave === clave){
            if(x.payload.capturado !== c.hora){
              stCola.delete(x.k);
              if(x.blobKey) deletedBlobKeys.push(x.blobKey);
            } else {
              yaEnCola = true;
            }
          } else if(x.tipo === 'checklist'){
            chExistente = true;
            if(x.payload && x.payload.bth !== f.bth){
              stCola.put(Object.assign({}, x, {payload: Object.assign({}, x.payload, {bth: f.bth})}));
            }
          }
        });
        if(!yaConocido && !chExistente){
          stCola.add({
            tipo: 'checklist',
            id: f.id,
            payload: armarPayloadChecklist(f, true, claves, faltantes(f)),
            kb: 2,
          });
        }
        if(!yaEnCola){
          stCola.add({
            tipo: 'archivo',
            id: f.id,
            kb: Math.max(1, Math.round(blob.size / 1024)),
            bytes: blob.size,
            blobKey: c.blobKey,
            offset: 0,
            sesionSubida: null,
            chunkBytes: CHUNK_INIT,
            payload: {id: f.id, clave, item: c.item, tipo: c.tipo, mime: c.mime, capturado: c.hora},
          });
        }
        genAntes = borradorGen;
        const enviadas = Object.assign({}, f.enviadas || {}, {[clave]: c.hora});
        fParaKv = Object.assign({}, f, {enviadas});
        fParaKv.resumen = calcularResumen(fParaKv, 'INCOMPLETO');
        stKv.put(fParaKv, 'caso:' + f.id);
      };
    });
    if(!fParaKv) return false;
    if(borradorGen === genAntes) clearTimeout(borradorT);
    f.enviadas = fParaKv.enviadas;
    f.resumen = fParaKv.resumen;
    mutarMios(mios => {
      let m = mios.find(x => x.id === f.id);
      if(!m){
        m = {id: f.id, bth: f.bth, tipo: f.tipo, inicio: f.inicio, estado: 'INCOMPLETO', subidas: [], subidasHora: {}};
        mios.push(m);
      }
      m.bth = f.bth; m.tipo = f.tipo; m.esperados = claves.length; m.claves = claves;
      if(!m.estado) m.estado = 'INCOMPLETO';
    });
    upsertCasoMemoria(casoATarjeta(f));
    if(deletedBlobKeys.length){
      deletedBlobKeys.forEach(bk => copiasCache.delete(bk));
      await borrarBlobsSiLibres(deletedBlobKeys, f.id, false).catch(() => {});
    }
    await contarCola();
    const btnQuitar = document.querySelector(`[data-quitar="${clave}"]`);
    if(btnQuitar) btnQuitar.remove();
    return true;
  });
}
function encolarCapturasPendientes(f){
  if(!f || S.form !== f || f.cerrando || !bthListo(f) || !f.tipo) return;
  Object.keys(f.cap || {}).forEach(clave => {
    const c = f.cap[clave];
    if(c && c.blobKey && (!f.enviadas || f.enviadas[clave] !== c.hora)){
      encolarCapturaInmediata(f, clave).catch(() => {});
    }
  });
}
let guardando = false;
async function guardar(){
  if(guardando || !S.form) return;
  guardando = true;
  clearTimeout(borradorT);
  try{
    await conColaPausada(async () => {
      await guardarCaso();
    });
  }
  catch(e){
    if(e && e.faltaBlob) await mostrarAviso(e.message);
    else avisoAlmacenamiento(e);
  }
  finally { guardando = false; }
  await contarCola();
}
async function guardarCaso(){
  const f = S.form;
  if(!f || f.cerrando) return;
  const falta = faltantes(f), parcial = falta.length > 0;
  if(parcial && !(await pedirConfirm(resumenFalta(f) + '\n\n- ' + falta.join('\n- ') + '\n\n¿Guardar incompleto? Queda en Inconclusos para terminarlo después.', 'Guardar incompleto', 'Cancelar'))) return;
  f.cerrando = true;
  clearTimeout(borradorT);
  clearTimeout(bthTimer);
  bthSeq++;
  // Solo se manda lo nuevo o lo que se volvió a capturar desde el último guardado.
  const archivos = Object.entries(f.cap).map(([clave, c]) => ({clave, c}));
  if(f.firma) archivos.push({clave:'firma', c:{tipo:'firma', mime:'image/png', b64:f.firma, kb:kbDe(f.firma), hora:f.firmaHora || f.inicio, item:'conformidad'}});
  const claves = clavesEsperadas(f);
  const clavesSet = new Set(claves);
  const vigenteHora = {};
  claves.forEach(cl => {
    if(cl === 'firma'){ if(f.firma) vigenteHora.firma = f.firmaHora || f.inicio; }
    else if(f.cap[cl]) vigenteHora[cl] = f.cap[cl].hora;
  });
  // Solo sube lo esperado (un ítem pasado a No aplica no manda sus fotos) y lo nuevo o vuelto a capturar.
  const nuevos = archivos.filter(a => clavesSet.has(a.clave) && f.enviadas[a.clave] !== a.c.hora);
  // Verificar Blobs en store `blobs` y guardar los que solo tengan b64 (firma/legacy) ANTES de abrir la transacción `['cola', 'kv']`.
  // El ítem de `cola` guarda solo `blobKey` (liviano, ~500 bytes) y nunca duplica el Blob entero.
  const arItems = [], blobsCreados = [], borrados = [];
  const checklist = armarPayloadChecklist(f, parcial, claves, falta);
  const mPrev = S.mios.find(x => x.id === f.id);
  const yaConocido = Object.keys(f.enviadas).length > 0 || !!mPrev;
  const informe = parcial ? null : formAInforme(f);
  let fParaKv = null;
  try{
    for(const a of nuevos){
      let blob = null, bk = a.c.blobKey || '';
      if(bk) blob = await blobLeer(bk).catch(() => null);
      if(!blob && a.c.b64){
        blob = b64ABlob(a.c.b64, a.c.mime || 'application/octet-stream');
        bk = blobKeyDe(f.id, a.clave);
        await blobGuardar(bk, blob);
        blobsCreados.push(bk);
      }
      if(!blob){ const err = new Error('Falta el archivo "' + rotuloFoto(a.clave) + '" en este celular. Volvé a capturarlo.'); err.faltaBlob = true; throw err; }
      const bytes = blob.size, kb = Math.max(1, Math.round(bytes / 1024));
      arItems.push({
        tipo:'archivo', id:f.id, kb, bytes, blobKey:bk, offset:0, sesionSubida:null, chunkBytes:CHUNK_INIT,
        payload:{id:f.id, clave:a.clave, item:a.c.item, tipo:a.c.tipo, mime:a.c.mime, capturado:a.c.hora}
      });
    }
    // Transacción atómica ['cola', 'kv']: encola archivos + checklist y actualiza/borra caso:<id> (o guarda informe:<id>) juntos.
    await idb(['cola', 'kv'], 'readwrite', tx => {
      const st = tx.objectStore('cola');
      const kv = tx.objectStore('kv');
      const g = st.getAll();
      g.onsuccess = () => {
        const todos = g.result || [];
        let chExistente = null;
        let quedanArchivos = arItems.length > 0;
        todos.forEach(x => {
          if(!x || x.id !== f.id) return;
          if(x.tipo === 'archivo'){
            const cl = x.payload && x.payload.clave;
            const cap = x.payload && x.payload.capturado;
            if(!clavesSet.has(cl) || cap !== vigenteHora[cl]){
              st.delete(x.k);
              borrados.push(x);
            } else {
              quedanArchivos = true;
            }
          } else if(x.tipo === 'checklist'){
            if(!chExistente) chExistente = x;
            else st.delete(x.k);
          }
        });
        const chItem = {tipo:'checklist', id:f.id, payload:checklist, kb:2};
        if(chExistente){
          if(!parcial && quedanArchivos){
            // Mantener el checklist previo como parcial delante de los archivos (asegura creación/actualización en servidor
            // sin cerrar prematuramente a COMPLETO antes de subir recapturas) y agregar el cierre definitivo al final.
            const chParcial = Object.assign({}, checklist, {parcial: true});
            st.put(Object.assign({}, chExistente, {payload: chParcial, kb: 2, intentos: 0, proximo: 0, error: ''}));
            arItems.forEach(x => st.add(x));
            st.add(chItem);
          } else {
            // Reescribir in-place sobre la misma k para conservar su lugar adelante de los archivos.
            st.put(Object.assign({}, chExistente, {payload: checklist, kb: 2, intentos: 0, proximo: 0, error: ''}));
            arItems.forEach(x => st.add(x));
          }
        } else {
          const items = !parcial && yaConocido ? arItems.concat([chItem]) : [chItem].concat(arItems);
          items.forEach(x => st.add(x));
        }
        if(parcial){
          const enviadas = Object.assign({}, f.enviadas);
          borrados.forEach(x => {
            const cl = x.payload && x.payload.clave, cap = x.payload && x.payload.capturado;
            if(cl && cap && enviadas[cl] === cap && !(mPrev && mPrev.subidasHora && mPrev.subidasHora[cl] === cap)){
              delete enviadas[cl];
            }
          });
          nuevos.forEach(a => { enviadas[a.clave] = a.c.hora; });
          fParaKv = Object.assign({}, f, {enviadas});
          delete fParaKv.cerrando;
          fParaKv.resumen = calcularResumen(fParaKv, 'INCOMPLETO');
          kv.put(fParaKv, 'caso:' + f.id);
        } else {
          kv.put(informe, 'informe:' + f.id);
          kv.delete('caso:' + f.id);
        }
      };
    });
  }catch(e){
    f.cerrando = false;
    if(blobsCreados.length) await idb('blobs', 'readwrite', st => { blobsCreados.forEach(k => st.delete(k)); }).catch(() => {});
    throw e;
  }
  const deletedBlobKeys = borrados.map(x => x.blobKey).filter(Boolean);
  deletedBlobKeys.forEach(bk => copiasCache.delete(bk));
  mutarMios(mios => {
    let m = mios.find(x => x.id === f.id);
    if(!m){ m = {id:f.id, bth:f.bth, inicio:f.inicio, subidas:[], subidasHora:{}}; mios.push(m); }
    m.bth = f.bth; m.tipo = f.tipo; m.esperados = claves.length; m.claves = claves;
    m.estado = parcial ? 'INCOMPLETO' : 'EN EL CELULAR';
    if(!parcial) m.tieneInforme = true;
  });
  if(parcial){
    f.enviadas = fParaKv.enviadas;
    upsertCasoMemoria(casoATarjeta(fParaKv));
    if(deletedBlobKeys.length) await borrarBlobsSiLibres(deletedBlobKeys, f.id, false).catch(() => {});
  } else {
    S.casos = S.casos.filter(c => c.id !== f.id);
    await borrarBlobsSiLibres(Object.values(f.cap).map(c => c && c.blobKey).concat(deletedBlobKeys), f.id, true).catch(() => {});
  }
  const huerfanos = await leerHuerfanos();
  if(huerfanos.some(x => x.id === f.id)) await guardarHuerfanos(huerfanos.filter(x => x.id !== f.id));
  liberarPreviews();
  marcarCasoAbierto(null);
  S.form = null; S.err = []; S.pant = 'lista'; render(); window.scrollTo(0, 0);
  if(parcial) mostrarToast('Guardado como inconcluso', 'ok');
  else mostrarToast(navigator.onLine ? 'Trabajo cerrado — enviando…' : 'Trabajo cerrado — se envía al volver la señal', 'ok');
}

/* ---------- Soporte ---------- */
async function cargarSoporte(){
  S.sop.cargando = true; S.sop.error = ''; render();
  try{ const r = await api('listar'); S.sop.lista = r.checklists; S.red = true; if(!S.sop.sel && r.checklists[0]) S.sop.sel = r.checklists[0].ID; }
  catch(e){ if(e.sesionVencida){ cerrarSesion(); return; } S.sop.error = e.servidor ? e.message : 'Sin conexión: Soporte necesita señal.'; }
  S.sop.cargando = false; render();
}
function soporteHTML(){
  const L = S.sop.lista, sel = L.find(c => c.ID === S.sop.sel);
  let h = `<div class="appbar"><img class="marca" src="logo-corvus-blanco.png" alt="Corvus"><div class="titles"><div class="app-name">Preventivo AGDP · ${esc(S.sesion.usuario)} · Soporte</div><div class="view-name">Validación de preventivos e instalaciones</div></div>
    <button class="iconbtn" data-act="recargar">Actualizar</button><button class="iconbtn" data-act="salir">Salir</button></div>`;
  if(S.sop.error) h += `<div class="errors">${esc(S.sop.error)}</div>`;
  if(S.sop.cargando) h += '<p class="hint" style="padding:10px 14px">Cargando…</p>';
  h += '<div class="valgrid"><div class="list">';
  ['COMPLETO','RECIBIDO','INCOMPLETO','OBSERVADO','VALIDADO'].forEach(est => {
    const g = L.filter(c => c.ESTADO === est); if(!g.length) return;
    h += `<div class="group"><span>${est}</span><span>${g.length}</span></div>`;
    g.forEach(c => { h += `<button class="row" data-sel="${esc(c.ID)}" style="${sel && sel.ID === c.ID ? 'background:var(--accent-soft)' : ''}"><div class="avatar">${esc(c.BTH)}</div><div class="txt"><div class="t1">B-T-H-${esc(c.BTH)}${c.BTH_VALIDO === 'NO' ? ' <span class="tag bad">no existe</span>' : ''}</div><div class="t2">${TIPOS[c.TIPO_TRABAJO] || 'Preventivo'} · ${esc(c.USUARIO_AGDP || '—')} · ${esc(c.TECNICO)}</div><div class="t2">Prueba del ${diaCorto(c.INICIO)} · ${c.ARCHIVOS_RECIBIDOS} de ${c.ARCHIVOS_ESPERADOS} archivos</div></div></button>`; });
  });
  if(!L.length && !S.sop.cargando) h += '<p class="hint" style="padding:12px 14px">No hay checklists.</p>';
  h += '</div><div class="det">';
  if(sel){
    h += `<div class="dethead"><h3 style="margin-top:0">B-T-H-${esc(sel.BTH)} ${tag(sel.ESTADO)} <span class="tag info">${TIPOS[sel.TIPO_TRABAJO] || 'Preventivo'}</span></h3>
      <button class="btn" style="background:var(--brand)" data-act="imprimir" ${S.sop.imprimiendo ? 'disabled' : ''}>${S.sop.imprimiendo ? 'Preparando PDF…' : 'Imprimir / PDF para cliente'}</button></div><p class="hint">${esc(sel.USUARIO_AGDP || 'BTH no encontrado en TABLET')} · ${esc(sel.TIPO_TOLVA || '—')} · técnico ${esc(sel.TECNICO)} · inicio ${fechaCorta(sel.INICIO)} · GPS ${esc(sel.GPS)} · ${esc(sel.ID)}</p>`;
    h += `<div class="obsbox"><div class="ot">Observaciones del técnico</div>${sel.OBS ? esc(sel.OBS).replace(/\n/g, '<br>') : '<span class="muted">Sin observaciones.</span>'}</div>`;
    // Cada punto con su resultado, sus respuestas y su evidencia, en el orden del checklist.
    const siNo = (v, bien, mal) => v === 'SI' ? `<span class="tag ok">${bien}</span>` : v === 'NO' ? `<span class="tag bad">${mal}</span>` : '';
    const vacio = v => v === '' || v === undefined || v === null;
    const tagNum = (v, bien, u) => vacio(v) ? '' : `<span class="tag ${bien(Number(v)) ? 'ok' : 'bad'}">${esc(fmtNum(v))} ${u}</span>`;
    // Medición al llegar y, si se arregló, la de después: muestra si el arreglo quedó verificado.
    const llegFin = (v0, v1, bien, u) => vacio(v1) ? tagNum(v0, bien, u) : `Al llegar ${tagNum(v0, bien, u) || '—'} · Después del arreglo ${tagNum(v1, bien, u)}`;
    const enRango = k => { const m = ITEMS.find(x => x.k === k).medida; return x => x >= m.min && x <= m.max; };
    const camPadron = sel.TIENE_CAMARA === true ? 'Tiene cámara' : sel.TIENE_CAMARA === false ? 'No tiene cámara' : '';
    const camDistinta = (sel.R_CAMARA === 'NO_TIENE' && sel.TIENE_CAMARA === true) || (['OK', 'FALLA'].includes(sel.R_CAMARA) && sel.TIENE_CAMARA === false);
    const DATOS = {
      otras: [['Algo adulterado, puenteado o mal puesto', sel.ADULTERADO === 'SI' ? '<span class="tag bad">Sí</span>' : sel.ADULTERADO === 'NO' ? 'No' : ''], ['Qué encontró', sel.ADULTERADO === 'SI' ? esc(sel.DETALLE_ADULTERADO || '').replace(/\n/g, '<br>') : '']],
      alim: [['Polaridad en la bornera', siNo(sel.POLARIDAD_OK, 'Bien', 'Invertida')], ['Tensión en la entrada a la caja', llegFin(sel.TENSION_V, sel.TENSION_V_FINAL, enRango('alim'), 'V')]],
      conec: [['Pulsador hundido y con luz verde', siNo(sel.PULSADOR_OK, 'Sí', 'No')], ['Pines de la entrada de celdas', siNo(sel.PINES_CELDAS_OK, 'Parejos y firmes', 'Hundidos o con juego')],
        ['Limpiacontactos', sel.LIMPIACONTACTOS === 'SI' ? 'Sí' : ''], ['Kg se movían al mover el cable azul', sel.CONEC_KG_SE_MOVIAN === 'SI' ? '<span class="tag warn">Sí: hay video antes y después</span>' : esc(sel.CONEC_KG_SE_MOVIAN || '')],
        ['Caja sellada al cerrar', sel.CAJA_SELLADA === 'SI' ? 'Sí' : '']],
      deriv: [['Se selló', esc(sel.SELLADO || '')]],
      fant: [['Neto de descarga en vacío', llegFin(sel.KG_FANTASMA, sel.KG_FANTASMA_FINAL, x => x < 40, 'kg')]],
      sens: [['Automática al abrir el tubo al llegar', siNo(sel.SENSOR_AUTO_INICIAL, 'Sí', 'No')], ['Firme, sin juego', siNo(sel.SENSOR_FIRME, 'Sí', 'Con juego')],
        ['Distancia a la chapa testigo', llegFin(sel.SENSOR_DIST_CM, sel.SENSOR_DIST_CM_FINAL, enRango('sens'), 'cm')], ['Luz roja', siNo(sel.SENSOR_LUZ, 'Enciende', 'No enciende')]],
      cam: [['Padrón', camPadron ? esc(camPadron) + (camDistinta ? ' <span class="tag bad">No coincide con el padrón</span>' : '') : '']],
    };
    const tipoSel = sel.TIPO_TRABAJO || 'PREVENTIVO', motivos = motivosDe(sel);
    const porHora = xs => xs.slice().sort((x, y) => String(x.capturado || '').localeCompare(String(y.capturado || '')));
    const galeria = xs => !xs.length ? '' : `<div class="galeria">${porHora(xs).map(archivoSopHTML).join('')}</div>` + (xs.some(a => !S.sop.vistos[a.fileId]) ? `<button class="textbtn" data-verpunto="${esc(xs.map(a => a.fileId).join(','))}">Ver las ${xs.length} fotos y videos de este punto</button>` : '');
    const usados = new Set();
    const evrows = filas => filas.filter(d => d[1]).map(d => `<div class="evrow"><span>${d[0]}</span><span>${d[1]}</span></div>`).join('');
    // Equipo: BTH contra el padrón y la foto de la pantalla INFO.
    const archEq = sel.archivos.filter(a => a.item === 'equipo'); archEq.forEach(a => usados.add(a.fileId));
    h += `<div class="sopitem ${sel.BTH_VALIDO === 'NO' ? 'mal' : ''}"><div class="sih"><span>Equipo</span>${sel.BTH_VALIDO === 'SI' ? '<span class="tag ok">BTH en el padrón</span>' : sel.BTH_VALIDO === 'NO' ? '<span class="tag bad">BTH no figura en TABLET</span>' : ''}</div>
      ${evrows([['Tipo de tolva', esc(sel.TIPO_TOLVA || '—')], ['Cámara según el padrón', esc(camPadron || '—')]])}${galeria(archEq)}</div>`;
    itemsDe(tipoSel).forEach((it, n) => {
      const v = sel[MAP_RES[it.k]] || '', sinRevisar = it.opcional && v !== 'OK' && v !== 'FALLA' && v !== 'NO_TIENE';
      const tg = it.sinRes ? '' : it.opcional ? (v === 'OK' ? '<span class="tag ok">Bien</span>' : v === 'FALLA' ? '<span class="tag bad">Con falla</span>' : v === 'NO_TIENE' ? '<span class="tag">No tiene cámara</span>' : '<span class="tag">Sin revisar (opcional)</span>')
        : v === 'OK' ? '<span class="tag ok">Bien al llegar</span>' : v === 'FALLA' ? '<span class="tag bad">Con falla al llegar</span>' : v === 'NA' ? `<span class="tag ${it.na ? 'bad' : 'warn'}">${it.na ? 'Sin verificar: el cliente no tenía el tractor' : 'No verificado'}</span>` : '<span class="tag warn">sin responder</span>';
      const arch = sel.archivos.filter(a => a.item === it.k || (it.k === 'conec' && a.item === 'lleg')); arch.forEach(a => usados.add(a.fileId));
      const filas = (DATOS[it.k] || []).slice();
      if(it.otras && !arch.length && !filas.some(d => d[1])) return;
      if(motivos[it.k]) filas.push(['Motivo', esc(motivos[it.k])]);
      h += `<div class="sopitem ${v === 'FALLA' || (it.otras && sel.ADULTERADO === 'SI') || (it.opcional && camDistinta) ? 'mal' : v === 'NA' && !it.opcional ? 'nv' : ''}"><div class="sih"><span>${n + 1}. ${it.t}</span>${tg}</div>
        ${evrows(filas)}${galeria(arch)}${!arch.length && v !== 'NA' && v !== 'NO_TIENE' && !sinRevisar ? '<p class="hint">Sin fotos ni videos.</p>' : ''}</div>`;
    });
    const firma = sel.archivos.filter(a => a.item === 'conformidad'); firma.forEach(a => usados.add(a.fileId));
    h += `<div class="sopitem"><div class="sih"><span>Repuestos y conformidad</span></div>
      <div class="evrow"><span>Repuestos</span><span>${esc(sel.REPUESTOS || 'ninguno')}</span></div>
      <div class="evrow"><span>Recibe</span><span>${esc(sel.RECIBE)}</span></div>${galeria(firma)}</div>`;
    const otros = sel.archivos.filter(a => !usados.has(a.fileId));
    if(otros.length) h += `<div class="sopitem"><div class="sih"><span>Otros archivos</span></div>${galeria(otros)}</div>`;
    if(sel.ESTADO === 'INCOMPLETO' && sel.FALTANTES) h += `<div class="errors" style="margin:10px 0"><b>Guardado incompleto. Falta:</b><br>${esc(sel.FALTANTES).replace(/\n/g, '<br>')}</div>`;
    if(sel.CARPETA_URL) h += `<p class="hint"><a href="${esc(sel.CARPETA_URL)}" target="_blank" rel="noopener">Abrir la carpeta en Drive</a> (necesita acceso con la cuenta dueña)</p>`;
    h += `<div class="webbox"><div class="wt">Paso de Soporte en AGDP Web</div><ol style="font-size:.9rem;margin:0;padding-left:20px">
      <li>Abrir las descargas de ${esc(sel.USUARIO_AGDP || 'el usuario del BTH')} y filtrar por el día ${diaCorto(sel.INICIO)}.</li>
      <li>Buscar la descarga con destino MANTENIMIENTO de ese día y del BTH ${esc(sel.BTH)}. Puede haber más de una (la de la prueba en vacío): tomar la que dice Descarga automática.</li>
      <li>Confirmar el ícono de TIPO: Descarga automatica. (estado 3). Si dice Descarga manual en balanza. (28), el sensor no disparó.</li>
      <li>Confirmar que la posición coincide con el GPS del checklist.</li></ol></div>`;
    if(sel.MOTIVO_OBS) h += `<div class="errors" style="margin:10px 0">Observado: ${esc(sel.MOTIVO_OBS)}</div>`;
    if(sel.ESTADO === 'VALIDADO') h += `<div class="okmsg">Validado por ${esc(sel.VALIDO)}${sel.ID_DESCARGA_WEB ? ': descarga ' + esc(sel.ID_DESCARGA_WEB) : ' (sin descarga sincronizada al validar)'}.</div>`;
    else if(sel.ESTADO === 'INCOMPLETO') h += '<p class="hint">El técnico todavía no cerró el caso: se valida cuando lo complete.</p>';
    else {
      const completo = sel.ESTADO === 'COMPLETO' || (sel.ESTADO === 'OBSERVADO' && Number(sel.ARCHIVOS_RECIBIDOS) >= Number(sel.ARCHIVOS_ESPERADOS));
      h += `<div class="field"><label>ID de la descarga en AGDP Web (opcional)</label><input type="text" id="idDesc" placeholder="Si todavía no sincronizó, dejalo vacío"></div>
        <div class="field"><label>Motivo, si se observa</label><textarea id="motivo"></textarea></div>
        <div class="btnrow"><button class="btn ok" data-act="validar" ${completo ? '' : 'disabled'}>Validar</button><button class="btn bad" data-act="observar">Observar</button></div>
        <p class="hint">${completo ? 'El ID de descarga es opcional si la tablet todavía no sincronizó.' : 'Faltan archivos por llegar: se valida cuando esté COMPLETO.'}</p>`;
    }
  }
  return h + '</div></div>';
}
// Columna de la planilla con el resultado de cada punto.
const MAP_RES = {icaja:'R_INST_CAJA',itab:'R_INST_TABLET',isens:'R_INST_SENSOR',icabl:'R_INST_CABLEADO',alim:'R_ALIMENTACION',conec:'R_CONECTORES',deriv:'R_DERIVADORA',bal:'R_BALANZA',fant:'R_FANTASMA',sens:'R_SENSOR',desc:'R_DESCARGA',cam:'R_CAMARA',carga:'R_CARGA'};
// Motivo de cada punto no verificado: NO_VERIFICADO guarda una línea "<título>: <motivo>" por punto.
function motivosDe(sel){
  const motivos = {};
  String(sel.NO_VERIFICADO || '').split('\n').forEach(l => { const it = ITEMS.find(x => l.startsWith(x.t + ': ')); if(it) motivos[it.k] = l.slice(it.t.length + 2); });
  return motivos;
}

/* ---------- Informe imprimible para el cliente ---------- */
const fechaInforme = iso => { const d = new Date(iso); return !iso || isNaN(d) ? '—' : d.toLocaleDateString('es-AR', {day:'2-digit', month:'2-digit', year:'numeric', timeZone:'America/Argentina/Buenos_Aires'}); };
// Datos técnicos de un punto en texto llano, para el cliente.
function detalleInforme(sel, k, v, motivos){
  const vacio = x => x === '' || x === undefined || x === null;
  const med = (v0, v1, u) => vacio(v0) && vacio(v1) ? '' : vacio(v1) ? `${fmtNum(v0)} ${u}` : `al llegar ${vacio(v0) ? '—' : fmtNum(v0) + ' ' + u}; después del arreglo ${fmtNum(v1)} ${u}`;
  const con = (txt, x) => x ? txt + ': ' + x : '';
  if(v === 'NA') return [k === 'alim' ? 'Sin tractor: el equipo se probó con otra fuente de 12 V' : con('Motivo', motivos[k] || 'sin motivo cargado')];
  const d = {
    alim: [sel.POLARIDAD_OK === 'SI' ? 'Polaridad correcta' : sel.POLARIDAD_OK === 'NO' ? 'Polaridad invertida' : '', con('Tensión en la entrada a la caja', med(sel.TENSION_V, sel.TENSION_V_FINAL, 'V'))],
    conec: [sel.PULSADOR_OK === 'NO' ? 'Pulsador de encendido sin hundir o sin luz' : '', sel.PINES_CELDAS_OK === 'SI' ? 'Pines de celdas parejos y firmes' : sel.PINES_CELDAS_OK === 'NO' ? 'Pines de celdas hundidos o con juego' : '',
      sel.CONEC_KG_SE_MOVIAN === 'SI' ? 'Los kg se movían al mover el cable azul' : '', sel.LIMPIACONTACTOS === 'SI' ? 'Limpiacontactos aplicado' : '', sel.CAJA_SELLADA === 'SI' ? 'Caja cerrada y sellada' : ''],
    deriv: [sel.SELLADO === 'Sí' ? 'Caja sellada' : sel.SELLADO === 'No hizo falta' ? 'Sellado en buen estado' : ''],
    fant: [con('Neto de descarga en vacío', med(sel.KG_FANTASMA, sel.KG_FANTASMA_FINAL, 'kg'))],
    sens: [sel.SENSOR_FIRME === 'SI' ? 'Sensor firme' : sel.SENSOR_FIRME === 'NO' ? 'Sensor con juego' : '', con('Distancia a la chapa testigo', med(sel.SENSOR_DIST_CM, sel.SENSOR_DIST_CM_FINAL, 'cm')),
      sel.SENSOR_LUZ === 'NO' ? 'Sin luz roja del sensor' : ''],
  }[k] || [];
  return d.filter(Boolean);
}
// Convierte un formulario local del técnico al formato de informe, para imprimirlo/guardarlo como PDF incluso sin señal.
function formAInforme(f){
  const sel = {
    TIPO_TRABAJO: f.tipo || 'PREVENTIVO', BTH: f.bth || '', INICIO: f.inicio || '',
    TIPO_TOLVA: f.bthInfo && typeof f.bthInfo === 'object' ? (f.bthInfo.tolva || '') : '',
    TECNICO: S.sesion ? S.sesion.usuario : '', TECNICO_NOMBRE: S.sesion ? (S.sesion.nombre || S.sesion.usuario) : '',
    ESTADO: 'PRELIMINAR', REPUESTOS: (f.repuestos || []).join(', '), OBS: obsEnvio(f), RECIBE: f.recibe || '',
    ADULTERADO: f.adulterado || '', DETALLE_ADULTERADO: f.adulterado === 'SI' ? (f.adultDesc || '') : '',
    POLARIDAD_OK: f.polaridad || '', TENSION_V: medidaNum(f.tension) ?? '', TENSION_V_FINAL: f.r.alim === 'FALLA' ? (medidaNum(f.tensionFin) ?? '') : '',
    PULSADOR_OK: f.pulsador || '', PINES_CELDAS_OK: f.pines || '', CONEC_KG_SE_MOVIAN: f.conecMovia || '',
    LIMPIACONTACTOS: f.limpia || '', CAJA_SELLADA: f.cjsell || '', SELLADO: f.sellado || '',
    KG_FANTASMA: f.kgFantasma ?? '', KG_FANTASMA_FINAL: f.r.fant === 'FALLA' ? (f.kgFantasmaFin ?? '') : '',
    SENSOR_FIRME: f.sensFirme || '', SENSOR_DIST_CM: medidaNum(f.sensDist) ?? '', SENSOR_DIST_CM_FINAL: f.r.sens === 'FALLA' ? (medidaNum(f.sensDistFin) ?? '') : '',
    SENSOR_LUZ: f.sensLuz || '',
    NO_VERIFICADO: itemsDe(f.tipo).filter(it => !it.na && f.r[it.k] === 'NA').map(it => it.t + ': ' + (f['nv_' + it.k] || '').trim()).join('\n'),
    archivos: [],
  };
  itemsDe(f.tipo).forEach(it => { if(MAP_RES[it.k]) sel[MAP_RES[it.k]] = f.r[it.k] || ''; });
  const firma = f.firma ? {mime: 'image/png', datos: f.firma} : null;
  return {sel, firma};
}
function datosInforme(sel){
  const tipoSel = sel.TIPO_TRABAJO || 'PREVENTIVO', motivos = motivosDe(sel), filas = [], salv = [];
  const RES = {OK:['Bien', 'ok'], FALLA:['Con falla — resuelto en campo', 'bad'], NA:['Sin verificar', 'nv']}, CAM = {OK:['Bien', 'ok'], FALLA:['Con falla', 'bad'], NO_TIENE:['No tiene cámara', '']};
  itemsDe(tipoSel).forEach((it, i) => {
    const n = i + 1, v = sel[MAP_RES[it.k]] || '';
    if(it.otras){ if(sel.ADULTERADO === 'SI') filas.push([n, it.t, ['Se encontró algo adulterado o mal puesto', 'bad'], [sel.DETALLE_ADULTERADO || '']]); return; }
    if(it.sinRes) return;
    if(it.opcional){ if(CAM[v]) filas.push([n, it.t, CAM[v], []]); return; }
    if(v === 'NA') salv.push({k: it.k, n, t: it.t, motivo: motivos[it.k] || ''});
    filas.push([n, it.t, RES[v] || ['Sin dato', ''], detalleInforme(sel, it.k, v, motivos)]);
  });
  return {tipoSel, filas, salv};
}
function informeHTML(sel, firmaLocal){
  const {tipoSel, filas, salv} = datosInforme(sel);
  const vis = S.sop.vistos, firma = (sel.archivos || []).find(a => a.item === 'conformidad'), fv = firmaLocal || (firma && vis[firma.fileId]);
  const img = fv && fv.datos && /^image\/[a-z0-9.+-]+$/.test(fv.mime || '') ? `<img class="pi-firma" src="data:${fv.mime};base64,${fv.datos}" alt="Firma del cliente">` : '<div class="pi-sinfirma">Firma no disponible</div>';
  const dato = (l, v) => `<div><span>${l}</span><b>${esc(v || '—')}</b></div>`;
  const sello = sel.ESTADO === 'VALIDADO' ? '<div class="pi-sello">Validado por Soporte Corvus</div>' : '<div class="pi-sello pi-prelim">Informe preliminar · pendiente de validación</div>';
  return `<div class="pi-head"><img src="logo-corvus.png" alt="Corvus"><div><div class="pi-tit">${tipoSel === 'INSTALACION' ? 'Informe de Instalación AGDP' : 'Informe de Mantenimiento Preventivo'}</div>
      <div class="pi-sub">B-T-H-${esc(sel.BTH)} · ${fechaInforme(sel.INICIO)}</div></div>${sello}</div>
    <div class="pi-datos">${dato('Fecha', fechaInforme(sel.INICIO))}${dato('Equipo', 'B-T-H-' + sel.BTH)}${dato('Tipo de tolva', sel.TIPO_TOLVA)}${sel.USUARIO_AGDP ? dato('Cliente', sel.USUARIO_AGDP) : ''}${dato('Técnico', sel.TECNICO_NOMBRE || sel.TECNICO)}</div>
    <h2 class="pi-h">Puntos revisados</h2>
    <table class="pi-tabla"><thead><tr><th>Punto</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>
      ${filas.map(([n, t, [res, cls], det]) => `<tr><td>${n}. ${esc(t)}</td><td class="pi-r ${cls}">${esc(res)}</td><td>${det.map(esc).join('<br>')}</td></tr>`).join('')}
    </tbody></table>
    <h2 class="pi-h">Repuestos Corvus utilizados</h2><p>${esc(sel.REPUESTOS || 'Ninguno')}</p>
    ${sel.OBS ? `<h2 class="pi-h">Observaciones del técnico</h2><p>${esc(sel.OBS).replace(/\n/g, '<br>')}</p>` : ''}
    ${salv.length ? nvboxHTML(salv) : ''}
    <h2 class="pi-h">Conformidad del cliente</h2><div class="pi-conf"><div>Recibió: <b>${esc(sel.RECIBE || '—')}</b></div>${img}</div>`;
}

/* ---------- Generador PDF 1.4 offline (para iOS PWA instalada donde window.print() falla) ---------- */
const WIN_ANSI_MAP = {
  '\u20AC':0x80, '\u201A':0x82, '\u0192':0x83, '\u201E':0x84, '\u2026':0x85,
  '\u2020':0x86, '\u2021':0x87, '\u02C6':0x88, '\u2030':0x89, '\u0160':0x8A,
  '\u2039':0x8B, '\u0152':0x8C, '\u017D':0x8E, '\u2018':0x91, '\u2019':0x92,
  '\u201C':0x93, '\u201D':0x94, '\u2022':0x95, '\u2013':0x96, '\u2014':0x97,
  '\u02DC':0x98, '\u2122':0x99, '\u0161':0x9A, '\u203A':0x9B, '\u0153':0x9C,
  '\u017E':0x9E, '\u0178':0x9F,
};
function winAnsiBytes(s){
  const txt = String(s ?? '').replace(/\u2192/g, '->').replace(/\u2212/g, '-').replace(/\r/g, '');
  const out = new Uint8Array(txt.length);
  for(let i = 0; i < txt.length; i++){
    const ch = txt[i], code = txt.charCodeAt(i);
    if(code >= 32 && code <= 126) out[i] = code;
    else if(WIN_ANSI_MAP[ch] !== undefined) out[i] = WIN_ANSI_MAP[ch];
    else if(code >= 160 && code <= 255) out[i] = code;
    else out[i] = 63;
  }
  return out;
}
function pdfStr(s){
  const bytes = winAnsiBytes(s);
  let out = '(';
  for(let i = 0; i < bytes.length; i++){
    const b = bytes[i];
    if(b === 92 || b === 40 || b === 41){ out += '\\' + String.fromCharCode(b); continue; }
    if(b >= 32 && b <= 126){ out += String.fromCharCode(b); continue; }
    out += '\\' + b.toString(8).padStart(3, '0');
  }
  return out + ')';
}
function pdfWrap(txt, maxPt, sz, bold){
  const ancho = Math.max(8, Math.floor(maxPt / (sz * (bold ? 0.56 : 0.52))));
  const out = [];
  String(txt ?? '').replace(/\r/g, '').split('\n').forEach(par => {
    const words = par.split(/\s+/).filter(Boolean);
    if(!words.length){ out.push(''); return; }
    let lin = '';
    for(const w of words){
      if(!lin){
        if(w.length <= ancho){ lin = w; }
        else { for(let i = 0; i < w.length; i += ancho) out.push(w.slice(i, i + ancho)); }
      } else if(lin.length + 1 + w.length <= ancho){
        lin += ' ' + w;
      } else {
        out.push(lin);
        if(w.length <= ancho){ lin = w; }
        else { for(let i = 0; i < w.length; i += ancho) out.push(w.slice(i, i + ancho)); lin = ''; }
      }
    }
    if(lin) out.push(lin);
  });
  return out.length ? out : [''];
}
async function firmaAJpegPdf(fv){
  if(!fv || !fv.datos || !/^image\/[a-z0-9.+-]+$/.test(fv.mime || '')) return null;
  let c = null;
  try{
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = `data:${fv.mime};base64,${fv.datos}`; });
    const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height;
    if(!w0 || !h0) return null;
    const k = Math.min(1, 520 / Math.max(w0, h0));
    c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
    const b64 = c.toDataURL('image/jpeg', 0.85).split(',')[1] || '';
    if(!b64) return null;
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return {w: c.width, h: c.height, bytes};
  }catch(e){ return null; }
  finally { if(c){ c.width = 0; c.height = 0; } }
}
async function generarInformePDF(sel, firmaLocal){
  const {tipoSel, filas, salv} = datosInforme(sel);
  const vis = S.sop.vistos, firmaArch = (sel.archivos || []).find(a => a.item === 'conformidad');
  const fv = firmaLocal || (firmaArch && vis[firmaArch.fileId]);
  const jpg = await firmaAJpegPdf(fv);

  const PW = 595, PH = 842, ML = 42, MR = 42, W = PW - ML - MR, TOP = PH - 42, BOT = 48;
  const pags = []; let ops = [], y = TOP;
  const nuevaPag = () => { if(ops.length) pags.push(ops.join('\n')); ops = []; y = TOP; };
  const asegurar = h => { if(y - h < BOT) nuevaPag(); };
  const txt = (x, yy, s, sz = 9.5, bold = false, rgb = '0.12 0.14 0.16') => {
    ops.push(`BT ${rgb} rg /${bold ? 'F2' : 'F1'} ${sz} Tf 1 0 0 1 ${x.toFixed(1)} ${yy.toFixed(1)} Tm ${pdfStr(s)} Tj ET`);
  };
  const linea = (x1, y1, x2, y2, w = 0.6, rgb = '0.85 0.87 0.89') => {
    ops.push(`${w} w ${rgb} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
  };
  const rect = (x, yy, w, h, rgb) => { ops.push(`${rgb} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`); };
  const secTit = t => { asegurar(26); y -= 10; txt(ML, y, t, 11.5, true, '0.125 0.294 0.259'); y -= 14; };

  // Encabezado
  const tit = tipoSel === 'INSTALACION' ? 'Informe de Instalación AGDP' : 'Informe de Mantenimiento Preventivo';
  txt(ML, y - 4, tit, 15, true, '0.125 0.294 0.259');
  const selloTxt = sel.ESTADO === 'VALIDADO' ? 'Validado por Soporte Corvus' : 'Informe preliminar';
  const selloCol = sel.ESTADO === 'VALIDADO' ? '0.12 0.48 0.27' : '0.54 0.35 0';
  txt(ML, y - 20, `B-T-H-${sel.BTH || '—'} · ${fechaInforme(sel.INICIO)} · ${selloTxt}`, 9.5, true, selloCol);
  y -= 28;
  linea(ML, y, PW - MR, y, 1.5, '0.125 0.294 0.259');
  y -= 14;

  // Datos del equipo (2 columnas)
  const datos = [['Fecha', fechaInforme(sel.INICIO)], ['Equipo', 'B-T-H-' + (sel.BTH || '—')], ['Tipo de tolva', sel.TIPO_TOLVA || '—']];
  if(sel.USUARIO_AGDP) datos.push(['Cliente', sel.USUARIO_AGDP]);
  datos.push(['Técnico', sel.TECNICO_NOMBRE || sel.TECNICO || '—']);
  for(let i = 0; i < datos.length; i += 2){
    asegurar(16);
    const [l1, v1] = datos[i];
    txt(ML, y, l1 + ': ', 9, true, '0.36 0.39 0.44'); txt(ML + 72, y, v1, 9.5, false);
    if(datos[i + 1]){
      const [l2, v2] = datos[i + 1];
      txt(ML + 260, y, l2 + ': ', 9, true, '0.36 0.39 0.44'); txt(ML + 332, y, v2, 9.5, false);
    }
    y -= 15;
  }

  // Tabla de puntos revisados
  const COL = [ML, ML + 178, ML + 298];
  const cabTabla = () => {
    txt(COL[0], y, 'PUNTO', 8, true, '0.36 0.39 0.44');
    txt(COL[1], y, 'RESULTADO', 8, true, '0.36 0.39 0.44');
    txt(COL[2], y, 'DETALLE', 8, true, '0.36 0.39 0.44');
    y -= 5; linea(ML, y, PW - MR, y, 0.8, '0.12 0.14 0.16'); y -= 12;
  };
  secTit('Puntos revisados');
  cabTabla();
  const RGB_RES = {ok:'0.12 0.48 0.27', bad:'0.63 0.15 0.17', nv:'0.54 0.35 0', '':'0.12 0.14 0.16'};
  for(const [n, t, [resTxt, cls], det] of filas){
    const c1 = pdfWrap(`${n}. ${t}`, 170, 9, false);
    const c2 = pdfWrap(resTxt, 112, 9, true);
    const c3 = det.length ? det.flatMap(d => pdfWrap(d, W - 302, 8.8, false)) : [''];
    const nLin = Math.max(c1.length, c2.length, c3.length);
    const alto = nLin * 11.5 + 7;
    if(y - alto < BOT){ nuevaPag(); cabTabla(); }
    for(let i = 0; i < nLin; i++){
      const yy = y - i * 11.5;
      if(c1[i]) txt(COL[0], yy, c1[i], 9, false);
      if(c2[i]) txt(COL[1], yy, c2[i], 9, true, RGB_RES[cls] || RGB_RES['']);
      if(c3[i]) txt(COL[2], yy, c3[i], 8.8, false);
    }
    y -= nLin * 11.5 + 2;
    linea(ML, y, PW - MR, y, 0.4, '0.85 0.87 0.89');
    y -= 10;
  }

  // Repuestos
  secTit('Repuestos Corvus utilizados');
  for(const l of pdfWrap(sel.REPUESTOS || 'Ninguno', W, 9.5, false)){ asegurar(13); txt(ML, y, l, 9.5, false); y -= 12.5; }

  // Observaciones
  if(sel.OBS){
    secTit('Observaciones del técnico');
    for(const l of pdfWrap(sel.OBS, W, 9.5, false)){ asegurar(13); txt(ML, y, l, 9.5, false); y -= 12.5; }
  }

  // Salvedades
  if(salv.length){
    const lins = [];
    salv.forEach(x => {
      const m = x.k === 'alim' ? TXT_TRACTOR : (x.motivo || 'sin motivo cargado');
      pdfWrap(`• ${x.n}. ${x.t}: ${m}`, W - 20, 9, false).forEach(l => lins.push(l));
    });
    const pie = pdfWrap('Con su firma, el cliente toma conocimiento de que estos puntos no se verificaron.', W - 20, 9, true);
    const altoBox = 24 + lins.length * 11.5 + pie.length * 11.5 + 10;
    asegurar(altoBox + 8);
    y -= 6;
    rect(ML, y - altoBox, W, altoBox, '0.984 0.937 0.835');
    rect(ML, y - altoBox, 3.5, altoBox, '0.541 0.353 0');
    let by = y - 14;
    txt(ML + 10, by, 'QUEDÓ SIN VERIFICAR', 8.5, true, '0.541 0.353 0'); by -= 14;
    lins.forEach(l => { txt(ML + 10, by, l, 9, false); by -= 11.5; });
    by -= 3;
    pie.forEach(l => { txt(ML + 10, by, l, 9, true); by -= 11.5; });
    y -= altoBox + 10;
  }

  // Conformidad + firma embebida
  asegurar(105);
  secTit('Conformidad del cliente');
  txt(ML, y - 4, 'Recibió: ' + (sel.RECIBE || '—'), 10, true);
  if(jpg){
    const maxW = 190, maxH = 74, escImg = Math.min(maxW / jpg.w, maxH / jpg.h);
    const dw = jpg.w * escImg, dh = jpg.h * escImg, ix = PW - MR - dw, iy = y - dh - 2;
    ops.push(`q ${dw.toFixed(1)} 0 0 ${dh.toFixed(1)} ${ix.toFixed(1)} ${iy.toFixed(1)} cm /Im1 Do Q`);
    linea(ix, iy - 2, ix + dw, iy - 2, 0.8, '0.12 0.14 0.16');
    y = iy - 12;
  } else {
    txt(PW - MR - 110, y - 4, 'Firma no disponible', 9, false, '0.45 0.48 0.52');
    y -= 20;
  }
  pags.push(ops.join('\n'));

  // Armado binario del archivo PDF 1.4 con tabla xref exacta en bytes
  const enc = new TextEncoder(), chunks = [], offsets = [0];
  let len = 0;
  const pushBytes = u8 => { chunks.push(u8); len += u8.length; };
  const pushStr = s => pushBytes(enc.encode(s));
  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const nextId = () => offsets.length;
  const addObj = (id, body) => {
    offsets[id] = len;
    pushStr(`${id} 0 obj\n${body}\nendobj\n`);
  };
  const imgObjId = jpg ? 5 : 0;
  const firstPageObj = jpg ? 6 : 5;
  const pageIds = pags.map((_, i) => firstPageObj + i * 2 + 1);
  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  addObj(2, `<< /Type /Pages /Kids [${pageIds.map(id => id + ' 0 R').join(' ')}] /Count ${pageIds.length} >>`);
  addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  if(jpg){
    offsets[imgObjId] = len;
    pushStr(`${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${jpg.w} /Height ${jpg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.bytes.length} >>\nstream\n`);
    pushBytes(jpg.bytes);
    pushStr('\nendstream\nendobj\n');
  }
  pags.forEach((stream, i) => {
    const cId = firstPageObj + i * 2, pId = cId + 1;
    const sBytes = enc.encode(stream);
    addObj(cId, `<< /Length ${sBytes.length} >>\nstream\n${stream}\nendstream`);
    const res = `<< /Font << /F1 3 0 R /F2 4 0 R >>${imgObjId ? ` /XObject << /Im1 ${imgObjId} 0 R >>` : ''} >>`;
    addObj(pId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources ${res} /Contents ${cId} 0 R >>`);
  });
  const xrefPos = len, totalObj = nextId();
  let xref = `xref\n0 ${totalObj}\n0000000000 65535 f \n`;
  for(let i = 1; i < totalObj; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  xref += `trailer\n<< /Size ${totalObj} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  pushStr(xref);
  return new Blob(chunks, {type:'application/pdf'});
}

function mostrarModalPdf(pdfBlob, pdfFile, nombre){
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'modalov';
    const puedeShare = !!(navigator.canShare && navigator.canShare({files:[pdfFile]}));
    ov.innerHTML = `<div class="modalcaja" role="dialog" aria-modal="true"><div class="modaltxt">El informe PDF está listo (${esc(nombre)}.pdf). Elegí cómo guardarlo o compartirlo.</div><div class="modalbtns">${puedeShare ? '<button class="btn ok" data-pdfop="share">Compartir / Guardar PDF</button>' : ''}<button class="btn sec2" data-pdfop="abrir">Abrir PDF</button><button class="textbtn" data-pdfop="cerrar">Cerrar</button></div></div>`;
    const abrirBlob = () => { descargarBlob(pdfBlob, nombre + '.pdf'); };
    const cerrar = () => {
      ov.remove();
      res();
    };
    ov.onclick = ev => {
      if(ev.target === ov || ev.target.closest('[data-pdfop="cerrar"]')){ cerrar(); return; }
      if(ev.target.closest('[data-pdfop="abrir"]')){ abrirBlob(); cerrar(); return; }
      if(ev.target.closest('[data-pdfop="share"]')){
        // Se dispara de forma síncrona dentro del clic para que iOS acepte el gesto táctil.
        navigator.share({files:[pdfFile], title:nombre}).then(() => cerrar(), err => {
          if(err && err.name === 'AbortError') return;
          abrirBlob();
          cerrar();
        });
      }
    };
    document.body.appendChild(ov);
    const b = ov.querySelector('[data-pdfop="share"], [data-pdfop="abrir"]');
    if(b) b.focus();
  });
}

async function imprimirHtml(html, bth, inicio, sel, firmaLocal){
  const nombre = 'Informe B-T-H-' + bth + ' ' + fechaInforme(inicio).replace(/\//g, '-');
  if(esIOS() && esStandalone() && sel){
    try{
      const pdfBlob = await generarInformePDF(sel, firmaLocal);
      const pdfFile = new File([pdfBlob], nombre + '.pdf', {type:'application/pdf'});
      if(navigator.canShare && navigator.canShare({files:[pdfFile]})){
        try{ await navigator.share({files:[pdfFile], title:nombre}); return; }
        catch(e){
          if(e && e.name === 'AbortError') return;
          await mostrarModalPdf(pdfBlob, pdfFile, nombre);
          return;
        }
      }
      descargarBlob(pdfBlob, nombre + '.pdf');
      return;
    }catch(e){
      await mostrarAviso('No se pudo generar el PDF (' + (e && e.message || 'error') + ').');
      return;
    }
  }
  const prev = $('#printInforme'); if(prev) prev.remove();
  const div = document.createElement('div'); div.id = 'printInforme'; div.className = 'print-only';
  div.innerHTML = html; document.body.appendChild(div);
  // Las imágenes (logo y firma) tienen que estar cargadas antes de abrir el diálogo de impresión.
  await Promise.all([...div.querySelectorAll('img')].map(im => im.decode ? im.decode().catch(() => {}) : null));
  const titulo = document.title;
  document.title = nombre;
  // El bloque queda oculto en pantalla hasta la próxima impresión: algunos navegadores móviles disparan afterprint antes de terminar.
  let restaurado = false;
  const restaurar = () => { if(!restaurado){ restaurado = true; document.title = titulo; } };
  window.addEventListener('afterprint', restaurar, {once:true});
  setTimeout(restaurar, 60000);
  window.print();
}
async function imprimirInforme(){
  const sel = S.sop.lista.find(c => c.ID === S.sop.sel); if(!sel || S.sop.imprimiendo) return;
  const id = sel.ID, firma = sel.archivos.find(a => a.item === 'conformidad');
  // La firma tiene que estar descargada para ir embebida en el informe.
  if(firma && !(S.sop.vistos[firma.fileId] && S.sop.vistos[firma.fileId].datos)){
    S.sop.imprimiendo = true; S.sop.error = '';
    try{ await verArchivo(firma.fileId); } finally { S.sop.imprimiendo = false; render(); }
    if(S.sop.sel !== id) return;
    if(!(S.sop.vistos[firma.fileId] && S.sop.vistos[firma.fileId].datos)){ S.sop.error = S.sop.error || 'No se pudo cargar la firma: probá de nuevo.'; return render(); }
  }
  await imprimirHtml(informeHTML(sel), sel.BTH, sel.INICIO, sel, firma && S.sop.vistos[firma.fileId]);
}
async function imprimirForm(){
  if(!S.form || !bthListo(S.form) || !S.form.tipo) return;
  const {sel, firma} = formAInforme(S.form);
  await imprimirHtml(informeHTML(sel, firma), sel.BTH, sel.INICIO, sel, firma);
}
async function imprimirCerrado(id){
  const guardado = await kvLeer('informe:' + id).catch(() => null);
  if(!guardado){ await mostrarAviso('El informe de este trabajo no está guardado en este celular.'); return; }
  const m = S.mios.find(x => x.id === id);
  const sel = Object.assign({}, guardado.sel, m ? {ESTADO: m.estado} : {});
  await imprimirHtml(informeHTML(sel, guardado.firma), sel.BTH, sel.INICIO, sel, guardado.firma);
}
function agregarNotaCerrado(id){
  const m = S.mios.find(x => x.id === id);
  if(!m || m.estado === 'VALIDADO') return;
  const ov = document.createElement('div'); ov.className = 'ejov';
  ov.innerHTML = `<div class="ejcaja" style="max-width:440px;width:100%"><div class="ejt">Agregar nota · B-T-H-${esc(m.bth)}</div>
    <p class="hint" style="margin:0 0 8px">Se agrega al final de Observaciones con fecha y hora, sin borrar lo anterior. Disponible hasta que Soporte valide el caso.</p>
    <textarea id="notaTxt" rows="4" placeholder="Escribí la aclaración o el dato que faltó…"></textarea>
    <div class="btnrow" style="margin-top:10px"><button class="btn ok" id="notaOk">Guardar nota</button><button class="btn" style="background:var(--muted)" id="notaCancel">Cancelar</button></div></div>`;
  ov.onclick = e => { if(e.target === ov) ov.remove(); };
  ov.querySelector('#notaCancel').onclick = () => ov.remove();
  ov.querySelector('#notaOk').onclick = async () => {
    const texto = (ov.querySelector('#notaTxt').value || '').trim();
    if(!texto){ await mostrarAviso('Escribí la nota antes de guardar.'); return; }
    const creado = ahora(), nombre = (S.sesion && (S.sesion.nombre || S.sesion.usuario)) || '';
    const linea = `[Nota ${fechaCorta(creado)} · ${nombre}] ${texto}`;
    ov.remove();
    await colaAgregar({tipo:'nota', id, kb:1, payload:{id, texto, creado}});
    // Actualiza la copia local del informe para que el PDF ya incluya la nota aunque no haya señal.
    const guardado = await kvLeer('informe:' + id).catch(() => null);
    if(guardado && guardado.sel){
      guardado.sel.OBS = guardado.sel.OBS ? guardado.sel.OBS + '\n' + linea : linea;
      await kvGuardar('informe:' + id, guardado).catch(() => {});
    }
    await contarCola(); procesarCola();
  };
  document.body.appendChild(ov);
  ov.querySelector('#notaTxt').focus();
}
function liberarSopVistos(){
  Object.values(S.sop.vistos || {}).forEach(v => { if(v && v.urlBlob) URL.revokeObjectURL(v.urlBlob); });
  S.sop.vistos = {};
}
const VER_PARTE_BYTES = 6 * 1024 * 1024;
const VER_MAX_GRANDE = 80 * 1024 * 1024;
function archivoSopHTML(a){
  const v = S.sop.vistos[a.fileId];
  const urlDrive = (v && typeof v === 'object' && v.urlDrive) || a.urlDrive || '';
  const linkDrive = urlDrive ? `<a class="drivelink" target="_blank" rel="noopener" href="${esc(urlDrive)}">Abrir en Drive</a>` : '';
  const esVid = a.tipo === 'video' || (v && typeof v === 'object' && String(v.mime || '').startsWith('video'));
  let cont;
  if(!v){
    cont = `<button data-ver="${esc(a.fileId)}">Ver ${esc(a.tipo)} (${Math.round((a.bytes || 0) / 1024)} KB)</button>${esVid ? linkDrive : ''}`;
  } else if(v === 'cargando'){
    cont = '<button disabled>Cargando…</button>';
  } else if(v.cargandoGrande){
    const pct = Math.min(99, Math.max(0, Math.round(v.progreso || 0)));
    cont = `<button disabled>Cargando… ${pct}%</button>${linkDrive}`;
  } else if(v.muyGrande){
    const bytes = Number(v.bytes) || 0;
    const mb = bytes ? (bytes / 1048576).toFixed(1) : '';
    const puedeCargar = bytes > 0 && bytes <= VER_MAX_GRANDE;
    cont = (puedeCargar
      ? `<button data-vergrande="${esc(a.fileId)}">Cargar video acá (${mb} MB)</button>`
      : `<p class="hint">Video grande${mb ? ' (' + mb + ' MB)' : ''}: se reproduce desde Drive.</p>`)
      + (linkDrive || (!puedeCargar ? '<p class="hint">Sin enlace a Drive disponible.</p>' : ''));
  } else if(!/^(image|video)\/[a-z0-9.+-]+$/.test(v.mime || '')){
    cont = `<p class="hint">Formato no previsualizable.</p>${linkDrive}`;
  } else if(v.mime.startsWith('video')){
    const src = v.urlBlob || (v.datos ? `data:${v.mime};base64,${v.datos}` : '');
    cont = `<video controls playsinline src="${src}" data-vidfile="${esc(a.fileId)}"></video><div class="hint warn" data-viderr="${esc(a.fileId)}" style="display:none">Este navegador no puede reproducir este códec de video. Abrilo en Drive.</div>${linkDrive}`;
  } else {
    cont = `<img src="data:${v.mime};base64,${v.datos}" alt="">`;
  }
  return `<div class="ga">${cont}${esc(rotuloFoto(a.clave.replace(/x[0-9]+$/, '')))}${/x[0-9]+$/.test(a.clave) ? ' (adicional)' : ''}${a.capturado ? ' · ' + fechaCorta(a.capturado) : ''}</div>`;
}
async function verVarios(ids){ for(const id of ids) if(!S.sop.vistos[id]) await verArchivo(id); }
async function verArchivo(fileId){
  const prev = S.sop.vistos[fileId];
  if(prev && prev.urlBlob) URL.revokeObjectURL(prev.urlBlob);
  S.sop.vistos[fileId] = 'cargando'; render();
  try{
    const r = await api('ver', {fileId});
    if(r.muyGrande){
      S.sop.vistos[fileId] = {muyGrande:true, mime:r.mime || '', urlDrive:r.urlDrive || '', bytes:r.bytes || 0};
    } else if(r.datos && String(r.mime || '').startsWith('video')){
      const urlBlob = URL.createObjectURL(b64ABlob(r.datos, r.mime));
      S.sop.vistos[fileId] = {mime:r.mime, urlBlob, urlDrive:r.urlDrive || '', bytes:r.bytes || 0};
    } else {
      S.sop.vistos[fileId] = {mime:r.mime, datos:r.datos, urlDrive:r.urlDrive || '', bytes:r.bytes || 0};
    }
  }catch(e){ delete S.sop.vistos[fileId]; if(e.sesionVencida) return cerrarSesion(); S.sop.error = e.message; }
  render();
}
async function verArchivoGrande(fileId){
  const actual = S.sop.vistos[fileId];
  if(!actual || typeof actual !== 'object' || actual.cargandoGrande) return;
  const totalIni = Number(actual.bytes) || 0;
  if(totalIni > VER_MAX_GRANDE){
    S.sop.error = 'El video supera los 80 MB: abrilo en Drive.';
    render(); return;
  }
  const meta = {muyGrande:true, cargandoGrande:true, progreso:0, mime:actual.mime || 'video/mp4', urlDrive:actual.urlDrive || '', bytes:totalIni};
  S.sop.vistos[fileId] = meta;
  S.sop.error = '';
  render();
  try{
    const partes = [];
    let inicio = 0, total = totalIni, mime = meta.mime || 'video/mp4', urlDrive = meta.urlDrive || '';
    while(total === 0 || inicio < total){
      const largo = total ? Math.min(VER_PARTE_BYTES, total - inicio) : VER_PARTE_BYTES;
      const r = await api('ver', {fileId, inicio, largo}, 90000);
      if(S.sop.vistos[fileId] !== meta) return;
      if(r.mime) mime = r.mime;
      if(r.urlDrive) urlDrive = r.urlDrive;
      if(r.bytes) total = Number(r.bytes);
      if(!r.datos) throw new Error('El servidor no devolvió los datos de esta parte del video.');
      const parte = b64ABlob(r.datos, mime);
      if(!parte.size) throw new Error('La parte descargada del video llegó vacía.');
      partes.push(parte);
      inicio += parte.size;
      if(r.completo || (total && inicio >= total) || parte.size < largo) break;
      meta.progreso = total ? Math.min(99, Math.round(100 * inicio / total)) : 0;
      meta.bytes = total;
      render();
    }
    if(S.sop.vistos[fileId] !== meta) return;
    const mimeFinal = String(mime || '').startsWith('video/') ? mime : 'video/mp4';
    const blob = new Blob(partes, {type: mimeFinal});
    const urlBlob = URL.createObjectURL(blob);
    S.sop.vistos[fileId] = {mime:mimeFinal, urlBlob, urlDrive, bytes:total || blob.size};
  }catch(e){
    if(e && e.sesionVencida) return cerrarSesion();
    if(S.sop.vistos[fileId] === meta){
      S.sop.vistos[fileId] = {muyGrande:true, mime:meta.mime, urlDrive:meta.urlDrive, bytes:meta.bytes};
    }
    S.sop.error = (e && e.message) || 'No se pudo cargar el video.';
  }
  render();
}
async function resolver(resultado){
  const id = S.sop.sel, idDescarga = ($('#idDesc') || {}).value || '', motivo = ($('#motivo') || {}).value || '';
  try{ await api('validar', {id, resultado, idDescarga, motivo}); await cargarSoporte(); }
  catch(e){ if(e.sesionVencida) return cerrarSesion(); S.sop.error = e.message; render(); }
}

/* ---------- Eventos ---------- */
function bind(){
  $$('[data-act]').forEach(b => b.onclick = ev => { ev.preventDefault(); accion(b.dataset.act, b); });
  const pin = $('#lgPin'); if(pin) pin.onkeydown = e => { if(e.key === 'Enter') ingresar(); };
  $$('[data-sel]').forEach(b => b.onclick = () => {
    S.sop.sel = b.dataset.sel; S.sop.error = ''; render();
    if(window.innerWidth <= 760){ const det = $('.valgrid .det'); if(det) det.scrollIntoView({behavior:'smooth', block:'start'}); }
  });
  $$('[data-ver]').forEach(b => b.onclick = () => verArchivo(b.dataset.ver));
  $$('[data-vergrande]').forEach(b => b.onclick = () => verArchivoGrande(b.dataset.vergrande));
  $$('[data-verpunto]').forEach(b => b.onclick = () => verVarios(b.dataset.verpunto.split(',')));
  $$('video[data-vidfile]').forEach(v => v.onerror = () => { const err = document.querySelector(`[data-viderr="${v.dataset.vidfile}"]`); if(err) err.style.display = 'block'; });
  $$('[data-abrir]').forEach(b => b.onclick = () => abrirCaso(b.dataset.abrir));
  $$('[data-pdf]').forEach(b => b.onclick = () => imprimirCerrado(b.dataset.pdf));
  $$('[data-nota]').forEach(b => b.onclick = () => agregarNotaCerrado(b.dataset.nota));
  $$('[data-descartar]').forEach(b => b.onclick = async () => {
    if(!(await pedirConfirm('¿Descartar este trabajo? Nunca se guardó: se pierde lo cargado en el celular.', 'Descartar', 'Cancelar'))) return;
    const id = b.dataset.descartar;
    const viejo = await kvLeer('caso:' + id).catch(() => null);
    await kvBorrar('caso:' + id);
    if(viejo && viejo.cap) await borrarBlobsSiLibres(Object.values(viejo.cap).map(c => c && c.blobKey), id, false);
    const huerfanos = await leerHuerfanos();
    if(huerfanos.some(x => x.id === id)) await guardarHuerfanos(huerfanos.filter(x => x.id !== id));
    S.casos = S.casos.filter(c => c.id !== id); render();
  });
  $$('button[data-extra]').forEach(b => b.onclick = () => elegirFoto(nuevaExtra(b.dataset.extra), b.dataset.extra));
  $$('[data-quitar]').forEach(b => b.onclick = () => quitarExtra(b.dataset.quitar));
  $$('.pills[data-campo]').forEach(p => p.querySelectorAll('button').forEach(b => b.onclick = () => { S.form[p.dataset.campo] = b.dataset.v; render(); guardarBorrador(); }));
  $$('.pills[data-tipo]').forEach(p => p.querySelectorAll('button').forEach(b => b.onclick = () => { S.form.tipo = b.dataset.v; render(); guardarBorrador(); }));
  $$('.pills[data-item]').forEach(p => p.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = p.dataset.item, it = ITEMS.find(x => x.k === k);
    // En un punto opcional, tocar la opción marcada la desmarca: queda sin revisar.
    if(it && it.opcional && S.form.r[k] === b.dataset.v) Reflect.deleteProperty(S.form.r, k); else S.form.r[k] = b.dataset.v;
    render(); guardarBorrador(); }));
  $$('button[data-foto]').forEach(b => b.onclick = () => elegirFoto(b.dataset.foto, b.dataset.item));
  $$('[data-ej]').forEach(b => b.onclick = ev => { ev.preventDefault(); verEjemplo(b.dataset.ej, b.dataset.ejt); });
  $$('button[data-video]').forEach(b => b.onclick = () => elegirVideo(b.dataset.video, b.dataset.item));
  $$('[data-direct-foto]').forEach(inp => inp.onchange = () => {
    const file = inp.files && inp.files[0]; inp.value = '';
    if(file) procesarFotoArchivo(inp.dataset.directFoto, inp.dataset.item, file, false);
  });
  $$('[data-direct-video]').forEach(inp => inp.onchange = () => {
    const file = inp.files && inp.files[0]; inp.value = '';
    if(file) procesarVideoArchivo(inp.dataset.directVideo, inp.dataset.item, file);
  });
  $$('[data-direct-extra]').forEach(inp => inp.onchange = () => {
    const file = inp.files && inp.files[0]; inp.value = '';
    if(file) procesarFotoArchivo(nuevaExtra(inp.dataset.directExtra), inp.dataset.directExtra, file, false);
  });
  $$('[data-rep]').forEach(i => i.onchange = () => {
    const s = new Set(S.form.repuestos); i.checked ? s.add(i.dataset.rep) : s.delete(i.dataset.rep);
    S.form.repuestos = REPUESTOS.filter(x => s.has(x)); refrescarProgreso();
  });
  $$('[data-f]').forEach(i => {
    const k = i.dataset.f;
    i.oninput = () => {
      if(k === 'kgFantasma' || k === 'kgFantasmaFin'){
        const v = i.value.replace(/\D/g, '');
        if(i.value !== v) i.value = v;
        S.form[k] = v; return refrescarProgreso();
      }
      if(k !== 'bth'){ S.form[k] = i.value; return refrescarProgreso(); }
      const antes = bthListo(S.form), v = i.value.replace(/\D/g, '');
      if(v === S.form.bth){ i.value = v; return; }
      S.form.bth = v; i.value = v; S.form.bthInfo = undefined; programarBusqueda();
      clearTimeout(bthEncolarTimer); bthEncolarTimer = null;
      if(antes !== bthListo(S.form)){
        render(); const n = $('#bth'); if(n){ n.focus(); n.setSelectionRange(v.length, v.length); }
      }
      else { pintarBthEstado(); refrescarProgreso(); }
      if(bthListo(S.form)) programarEncoladoBth(S.form, false);
    };
    if(i.tagName === 'SELECT') i.onchange = () => { S.form[k] = i.value; render(); guardarBorrador(); };
  });
}
async function accion(a, el){
  if(a === 'ver-video'){
    const f = S.form, clave = el && el.dataset && el.dataset.clave;
    const c = f && clave && f.cap && f.cap[clave];
    if(c && c.blobKey) verVideoLocal(c.blobKey, rotuloFoto(clave));
    return;
  }
  if(a === 'guardar-copia'){
    const f = S.form, clave = el && el.dataset && el.dataset.clave;
    const c = f && clave && f.cap && f.cap[clave];
    if(c && c.blobKey) compartirCopiaSync(c.blobKey, nombreArchivoCopia(f.bth, clave, c.hora, c.mime), c.mime, el);
    return;
  }
  if(a === 'pendientes') return abrirPanelPendientes();
  if(a === 'login') return ingresar();
  if(a === 'salir'){ if(S.pendientes && !(await pedirConfirm('Hay envíos pendientes. Se envían cuando vuelvas a ingresar. ¿Cerrar sesión?', 'Cerrar sesión', 'Cancelar'))) return; return cerrarSesion(); }
  if(a === 'nuevoPrev' || a === 'nuevoInst'){ nuevoForm(a === 'nuevoPrev' ? 'PREVENTIVO' : 'INSTALACION'); render(); window.scrollTo(0, 0); return; }
  if(a === 'volver'){
    clearTimeout(borradorT); clearTimeout(bthTimer); clearTimeout(bthEncolarTimer); bthSeq++;
    const f = S.form;
    if(f && !f.cerrando){
      f.resumen = calcularResumen(f);
      await kvGuardar('caso:' + f.id, f).catch(avisoAlmacenamiento);
    }
    liberarPreviews(); marcarCasoAbierto(null); S.pant = 'lista'; S.form = null;
    await cargarCasosDeKv();
    return render();
  }
  if(a === 'buscarbth'){ clearTimeout(bthTimer); return buscarBth(); }
  if(a === 'reintentargps'){ tomarGps(); return; }
  if(a === 'cerrariosbanner'){ S.iosBannerOculto = true; guardarJSON('iosBannerOculto', true); return render(); }
  if(a === 'verfalta'){ S.err = faltantes(); render(); const e = $('.errors'); if(e) e.scrollIntoView({block:'center'}); return; }
  if(a === 'bthnuevo'){ S.form.bthInfo = {tolva:'', cam:false, nuevo:true}; pintarBthEstado(); guardarBorrador(); return; }
  if(a === 'borrarfirma'){ Object.assign(S.form, {firma:null, firmaHora:null, firmaNA:null, firmaAviso:false}); render(); guardarBorrador(); return; }
  if(a === 'imprimir') return imprimirInforme();
  if(a === 'imprimirForm') return imprimirForm();
  if(a === 'guardar') return guardar();
  if(a === 'reintentar'){ S.colaError = ''; return procesarCola(true); }
  if(a === 'recargar') return cargarSoporte();
  if(a === 'validar') return resolver('VALIDADO');
  if(a === 'observar') return resolver('OBSERVADO');
}

/* ---------- Arranque ---------- */
function pintarRed(){
  if(S.sesion && S.sesion.rol === 'TECNICO' && S.pant === 'lista' && !S.form) return render();
  const n = $('.appbar .net'); if(n) n.outerHTML = S.red ? '<span class="net">con datos</span>' : '<span class="net off">sin señal</span>';
  if(S.sesion && S.sesion.rol === 'TECNICO') contarCola();
}
window.addEventListener('online', () => { S.red = true; procesarCola(true); sincronizar(); pintarRed(); });
window.addEventListener('offline', () => { S.red = false; pintarRed(); });
window.addEventListener('storage', async ev => {
  if(ev.key === 'mios'){
    const m = leerJSON('mios');
    if(Array.isArray(m)) S.mios = m;
    await cargarCasosDeKv();
    if(S.pant === 'lista') render();
  } else if(ev.key === 'sesion'){
    S.sesion = leerJSON('sesion');
    render();
  }
});
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState === 'visible'){
    S.red = navigator.onLine;
    if(procesando && subiendoChunked) pedirWakeLock();
    const m = leerJSON('mios'); if(Array.isArray(m)) S.mios = m;
    if(S.pant === 'lista') cargarCasosDeKv().then(() => { if(S.pant === 'lista') render(); });
    procesarCola(); sincronizar(); pintarRed();
  }
});
window.addEventListener('pageshow', () => {
  S.red = navigator.onLine;
  const m = leerJSON('mios'); if(Array.isArray(m)) S.mios = m;
  if(S.pant === 'lista') cargarCasosDeKv().then(() => { if(S.pant === 'lista') render(); });
  procesarCola(); sincronizar(); pintarRed();
});
window.addEventListener('resize', () => { clearTimeout(sigResizeT); sigResizeT = setTimeout(reajustarFirma, 150); });
window.addEventListener('orientationchange', () => { clearTimeout(sigResizeT); sigResizeT = setTimeout(reajustarFirma, 250); });
// Pide que el sistema no borre lo guardado en el celular (iOS puede vaciarlo si no se usa).
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
setInterval(() => { if(navigator.onLine) procesarCola(); }, 30000);
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
(async () => {
  const b = await kvLeer('borrador').catch(() => null);
  if(b && b.id){
    b.enviadas = b.enviadas || {};
    b.resumen = b.resumen || calcularResumen(b, 'SIN GUARDAR');
    await kvGuardar('caso:' + b.id, b).catch(() => {});
    await kvBorrar('borrador').catch(() => {});
  }
  await migrarCasosLegacy();
  const okKv = await cargarCasosDeKv();
  if(!okKv) S.colaError = S.colaError || 'No se pudo abrir el almacenamiento del celular.';
  render(); await contarCola();
  if(S.sesion && S.sesion.rol === 'TECNICO'){ procesarCola(); sincronizar(); }
  if(S.sesion && S.sesion.rol === 'SOPORTE') cargarSoporte();
})();
