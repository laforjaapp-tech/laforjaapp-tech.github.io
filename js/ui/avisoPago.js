// 📅 Aviso de pago y cita de seguimiento (pedido del dueño, 9 dic 2026).
// A la clienta se le muestra una vez al día desde 3 días antes de que venza su mensualidad y mientras esté vencida
// (hasta 60 días): la invita a reservar su cita de seguimiento con su médico por WhatsApp. Al reservar, su médico le
// agenda la cita y le registra el pago. Las mismas etapas llegan como notificación al teléfono (supabase/avisos-pago.sql).
import { esc } from './componentes.js';

const VISTO = 'laforja-aviso-pago-visto';
const fecha = iso => new Date(iso.slice(0, 10) + 'T12:00').toLocaleDateString('es-DO', { day: 'numeric', month: 'long' });
const whatsapp = (tel, texto) => {
  let n = String(tel || '').replace(/\D/g, '');
  if (n.length === 10 && /^8[024]9/.test(n)) n = '1' + n;
  return n.length >= 10 ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : null;
};

// Días que faltan (negativo = días vencida), o null si no toca avisar
function diasParaVencer(cuenta, hoy) {
  if (cuenta?.rol !== 'clienta' || !cuenta.hasta) return null;
  const dias = Math.round((Date.parse(cuenta.hasta.slice(0, 10)) - Date.parse(hoy)) / 864e5);
  return dias <= 3 && dias >= -60 ? dias : null;
}

export function revisarAvisoPago(cuenta, hoy) {
  const dias = diasParaVencer(cuenta, hoy);
  if (dias === null || document.querySelector('.modal-fondo')) return;
  const marca = `${cuenta.cuenta}:${hoy}`;
  try { if (localStorage.getItem(VISTO) === marca) return; } catch {}
  mostrar(cuenta, dias, () => { try { localStorage.setItem(VISTO, marca); } catch {} });
}

function mostrar(cuenta, dias, alCerrar) {
  const nombre = (cuenta.nombre || '').trim().split(/\s+/)[0] || '';
  const medico = String(cuenta.doctora || '').replace(/\s+/g, ' ').trim() || 'tu médico';
  const vencida = dias < 0;
  const titulo = vencida ? '📅 Es momento de tu cita de seguimiento'
    : dias === 0 ? '🌿 Hoy es el último día de tu mensualidad'
    : dias === 1 ? '🌿 Tu mensualidad vence mañana' : `🌿 Tu mensualidad vence en ${dias} días`;
  const texto = vencida
    ? `Tu periodo terminó el <strong>${esc(fecha(cuenta.hasta))}</strong> y tus avances te están esperando.`
    : `Tu periodo en LA FORJA vence el <strong>${esc(fecha(cuenta.hasta))}</strong>. ¡Vas muy bien, no te detengas ahora!`;
  const wa = whatsapp(cuenta.doctora_tel, `Hola, ${medico}. Quiero reservar mi cita de seguimiento de LA FORJA.`);
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal aviso-pago" role="dialog" aria-modal="true" aria-labelledby="ap-titulo">
    <h2 id="ap-titulo">${titulo}</h2>
    <p>Hola${nombre ? ', ' + esc(nombre) : ''}. ${texto}</p>
    <ol class="aviso-pago-pasos">
      <li><span>1</span><div><strong>Reserva tu cita</strong> con ${esc(medico)}.</div></li>
      <li><span>2</span><div>Al recibir tu reservación, <strong>${esc(medico)} te agenda la cita</strong> de seguimiento.</div></li>
      <li><span>3</span><div>${vencida ? 'LA FORJA <strong>vuelve a guardar</strong> todo lo que anotes.' : 'Sigues <strong>sin pausa</strong> y sin perder nada.'}</div></li>
    </ol>
    ${vencida ? '<p class="ayuda">Mientras tanto puedes mirar todo, pero lo nuevo (comidas, agua, entrenos) no se guarda.</p>' : ''}
    <p class="aviso-pago-frase">${vencida ? 'Tu salud vale cada paso. 💚' : 'Cada día cuenta. 💪'}</p>
    <div class="acciones">
      <button type="button" class="btn sec" data-r="no">Más tarde</button>
      ${wa ? `<a class="btn" data-r="si" href="${wa}" target="_blank" rel="noopener">💬 Reservar mi cita</a>` : ''}
    </div>
  </div>`;
  fondo.addEventListener('click', e => {
    if (!e.target.closest('[data-r]')) return;
    alCerrar();
    fondo.remove();
  });
  document.body.appendChild(fondo);
}
