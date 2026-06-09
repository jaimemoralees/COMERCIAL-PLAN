'use strict';

// ============================================================
// CONSTANTS
// ============================================================
const STORAGE_KEY = 'cp_v1';

const ETAPAS = [
  { id: 'identificado',  label: 'Identificado',       color: '#64748b' },
  { id: 'solicitud',     label: 'Solicitud enviada',   color: '#3b82f6' },
  { id: 'conectado',     label: 'Conectado',            color: '#8b5cf6' },
  { id: 'conversacion',  label: 'En conversación',     color: '#f59e0b' },
  { id: 'reunion',       label: 'Reunión agendada',    color: '#ef4444' },
  { id: 'propuesta',     label: 'Propuesta enviada',   color: '#ec4899' },
  { id: 'cliente',       label: 'Cliente',              color: '#10b981' },
  { id: 'perdido',       label: 'Perdido',              color: '#94a3b8' },
];

const DEFAULT_TEMPLATES = [
  {
    id: 'dt1',
    nombre: 'Conexión inicial',
    etapa: 'identificado',
    mensaje: `Hola {{nombre}},

He visto tu perfil y me ha parecido muy interesante tu trayectoria en {{empresa}}. Trabajo ayudando a empresas a [beneficio concreto] y creo que podría aportarte valor.

¿Conectamos?

Un saludo,
{{mi_nombre}}`
  },
  {
    id: 'dt2',
    nombre: 'Post-conexión — apertura',
    etapa: 'conectado',
    mensaje: `Hola {{nombre}},

Gracias por conectar, me alegra que estemos en red.

Trabajo con empresas como {{empresa}} ayudándoles a [beneficio principal]. Cuéntame, ¿cuál es tu mayor reto ahora mismo en [área relevante]?

Saludos,
{{mi_nombre}}`
  },
  {
    id: 'dt3',
    nombre: 'Propuesta de llamada',
    etapa: 'conversacion',
    mensaje: `Hola {{nombre}},

Basándome en lo que me has comentado, creo que merece la pena que hablemos.

¿Te encajan 20 minutos esta semana o la próxima? Dime cuándo tienes hueco y lo organizamos enseguida.

Saludos,
{{mi_nombre}}`
  },
  {
    id: 'dt4',
    nombre: 'Follow-up sin respuesta',
    etapa: 'conversacion',
    mensaje: `Hola {{nombre}},

Te escribía para retomar nuestra conversación. Sé que el día a día no deja mucho tiempo.

¿Sigue siendo relevante para ti [tema]? Si no es el momento, dímelo sin problema y lo dejamos para más adelante.

Saludos,
{{mi_nombre}}`
  },
  {
    id: 'dt5',
    nombre: 'Confirmación de reunión',
    etapa: 'reunion',
    mensaje: `Hola {{nombre}},

Perfecto, queda anotado.

📅 {{fecha}}
⏰ {{hora}}
📍 {{formato}}

Si necesitas cambiar algo, avísame. ¡Hasta pronto!

{{mi_nombre}}`
  },
  {
    id: 'dt6',
    nombre: 'Envío de propuesta',
    etapa: 'propuesta',
    mensaje: `Hola {{nombre}},

Tal y como acordamos, te comparto la propuesta. He intentado reflejar todo lo que hablamos.

Si quieres ajustar algo o tienes dudas, estoy disponible. ¿Cuándo podemos hablar para revisarla juntos?

Saludos,
{{mi_nombre}}`
  },
];

// ============================================================
// STATE
// ============================================================
const state = {
  prospects: [],
  activities: [],
  templates: [],
  view: 'dashboard',
  search: '',
  filterEtapa: 'all',
  filterPrio: 'all',
  editProspectId: null,
  editTemplateId: null,
};

// ============================================================
// STORAGE
// ============================================================
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      state.prospects  = d.prospects  || [];
      state.activities = d.activities || [];
      state.templates  = d.templates  && d.templates.length ? d.templates : [...DEFAULT_TEMPLATES];
    } else {
      state.templates = [...DEFAULT_TEMPLATES];
      seedSamples();
    }
  } catch (e) {
    state.templates = [...DEFAULT_TEMPLATES];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    prospects:  state.prospects,
    activities: state.activities,
    templates:  state.templates,
  }));
}

function seedSamples() {
  const now = new Date().toISOString();
  const add = (d) => { d.id = uid(); d.created_at = now; d.updated_at = now; state.prospects.push(d); };
  add({ nombre:'María García',  empresa:'TechStartup SL',  cargo:'CEO',               etapa:'conectado',    prioridad:'alta',  linkedin_url:'', email:'', telefono:'', notas:'Interesada en optimizar su proceso comercial.', proximo_paso:'Enviar propuesta de reunión', fecha_proximo_paso: daysFromNow(1) });
  add({ nombre:'Carlos López',  empresa:'Innovación SA',   cargo:'Dir. de Marketing', etapa:'conversacion', prioridad:'alta',  linkedin_url:'', email:'', telefono:'', notas:'Tiene presupuesto disponible para Q3.',         proximo_paso:'Follow-up el jueves',         fecha_proximo_paso: daysFromNow(3) });
  add({ nombre:'Ana Martínez',  empresa:'Digital Corp',    cargo:'CTO',               etapa:'solicitud',    prioridad:'media', linkedin_url:'', email:'', telefono:'', notas:'',                                              proximo_paso:'',                            fecha_proximo_paso:'' });
  add({ nombre:'Pedro Sánchez', empresa:'Consulting Group',cargo:'Socio Director',    etapa:'reunion',      prioridad:'alta',  linkedin_url:'', email:'', telefono:'', notas:'Reunión acordada para el martes.',              proximo_paso:'Preparar presentación',       fecha_proximo_paso: daysFromNow(5) });
  add({ nombre:'Laura Fdez.',   empresa:'Retail Plus',     cargo:'Dir. Comercial',    etapa:'identificado', prioridad:'baja',  linkedin_url:'', email:'', telefono:'', notas:'',                                              proximo_paso:'',                            fecha_proximo_paso:'' });
  save();
}

// ============================================================
// UTILS
// ============================================================
function uid() { return crypto.randomUUID(); }

function daysFromNow(n) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s + (s.length === 10 ? 'T00:00:00' : ''));
  return d.toLocaleDateString('es-ES', { day:'2-digit', month:'2-digit', year:'numeric' });
}

function isOverdue(s) {
  if (!s) return false;
  return new Date(s + 'T23:59:59') < new Date();
}

function getEtapa(id) { return ETAPAS.find(e => e.id === id) || ETAPAS[0]; }

function esc(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

// ============================================================
// PROSPECTS CRUD
// ============================================================
function addProspect(data) {
  const now = new Date().toISOString();
  const p = { id: uid(), ...data, created_at: now, updated_at: now };
  state.prospects.push(p); save(); return p;
}

function updateProspect(id, data) {
  const i = state.prospects.findIndex(p => p.id === id);
  if (i < 0) return;
  state.prospects[i] = { ...state.prospects[i], ...data, updated_at: new Date().toISOString() };
  save(); return state.prospects[i];
}

function deleteProspect(id) {
  state.prospects  = state.prospects.filter(p => p.id !== id);
  state.activities = state.activities.filter(a => a.prospect_id !== id);
  save();
}

function moveProspect(id, etapa) {
  updateProspect(id, { etapa });
  logActivity(id, `Movido a: ${getEtapa(etapa).label}`);
}

// ============================================================
// ACTIVITIES
// ============================================================
function logActivity(prospect_id, desc) {
  state.activities.push({ id: uid(), prospect_id, desc, fecha: new Date().toISOString() });
  save();
}

function prospectActivities(id) {
  return state.activities.filter(a => a.prospect_id === id)
    .sort((a,b) => new Date(b.fecha) - new Date(a.fecha));
}

// ============================================================
// TEMPLATES CRUD
// ============================================================
function addTemplate(data)     { const t={id:uid(),...data}; state.templates.push(t); save(); return t; }
function updateTemplate(id,d)  { const i=state.templates.findIndex(t=>t.id===id); if(i>=0){state.templates[i]={...state.templates[i],...d}; save();} }
function deleteTemplate(id)    { state.templates=state.templates.filter(t=>t.id!==id); save(); }

// ============================================================
// ROUTING
// ============================================================
function navigate(view) {
  state.view = view;
  document.querySelectorAll('.nav-item').forEach(el =>
    el.classList.toggle('active', el.dataset.view === view));
  renderMain();
  closeSidebar();
}

// ============================================================
// RENDER DISPATCHER
// ============================================================
function renderMain() {
  const el = document.getElementById('main-content');
  const map = { dashboard: renderDashboard, prospectos: renderProspectos, pipeline: renderPipeline, plantillas: renderPlantillas };
  el.innerHTML = (map[state.view] || renderDashboard)();
}

// ============================================================
// VIEW: DASHBOARD
// ============================================================
function renderDashboard() {
  const total = state.prospects.length;
  const byEt = {};
  ETAPAS.forEach(e => byEt[e.id] = 0);
  state.prospects.forEach(p => byEt[p.etapa] = (byEt[p.etapa]||0)+1);
  const clientes   = byEt['cliente']  || 0;
  const reuniones  = byEt['reunion']  || 0;
  const activos    = state.prospects.filter(p => !['cliente','perdido'].includes(p.etapa)).length;
  const conv       = total > 0 ? ((clientes/total)*100).toFixed(1) : 0;

  const upcoming = state.prospects
    .filter(p => p.fecha_proximo_paso && !['cliente','perdido'].includes(p.etapa))
    .sort((a,b) => new Date(a.fecha_proximo_paso)-new Date(b.fecha_proximo_paso))
    .slice(0,6);

  const hot = state.prospects
    .filter(p => p.prioridad==='alta' && !['cliente','perdido'].includes(p.etapa))
    .slice(0,6);

  return `
    <div class="view-header">
      <h1>Dashboard</h1>
      <span class="date-badge">${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</span>
    </div>

    <div class="stats-grid">
      ${statCard('#dbeafe','#1d4ed8',iconPeople(),'Total prospectos',total)}
      ${statCard('#dcfce7','#15803d',iconCheck(),'Clientes cerrados',clientes)}
      ${statCard('#fef3c7','#d97706',iconCal(),'Reuniones agendadas',reuniones)}
      ${statCard('#ede9fe','#7c3aed',iconTrend(),'En activo',activos)}
    </div>

    <div class="pipeline-mini" onclick="navigate('pipeline')" title="Ver pipeline completo">
      ${ETAPAS.filter(e=>e.id!=='perdido').map(e=>`
        <div class="pmi-item">
          <div class="pmi-bar" style="background:${e.color}"><span>${byEt[e.id]||0}</span></div>
          <span class="pmi-label">${e.label}</span>
        </div>
      `).join('')}
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <div class="card-header">
          <h2>Próximas acciones</h2>
          <button class="btn btn-sm btn-secondary" onclick="navigate('prospectos')">Ver todos</button>
        </div>
        ${upcoming.length===0
          ? '<p class="empty-msg">Sin acciones próximas pendientes</p>'
          : `<ul class="action-list">${upcoming.map(p=>`
            <li class="action-item${isOverdue(p.fecha_proximo_paso)?' overdue':''}">
              <div class="action-info">
                <strong>${esc(p.nombre)}</strong>
                <span>${esc(p.proximo_paso)||'—'}</span>
              </div>
              <div class="action-meta">
                <span class="etapa-badge" style="background:${getEtapa(p.etapa).color}">${getEtapa(p.etapa).label}</span>
                <span class="date-small${isOverdue(p.fecha_proximo_paso)?' overdue-text':''}">${fmtDate(p.fecha_proximo_paso)}</span>
              </div>
            </li>`).join('')}</ul>`}
      </div>

      <div class="card">
        <div class="card-header">
          <h2>Prospectos calientes 🔥</h2>
        </div>
        ${hot.length===0
          ? '<p class="empty-msg">No hay prospectos de prioridad alta</p>'
          : `<ul class="action-list">${hot.map(p=>`
            <li class="action-item">
              <div class="action-info">
                <strong>${esc(p.nombre)}</strong>
                <span>${esc(p.empresa)} · ${esc(p.cargo)}</span>
              </div>
              <div class="action-meta">
                <span class="etapa-badge" style="background:${getEtapa(p.etapa).color}">${getEtapa(p.etapa).label}</span>
                <button class="btn btn-xs btn-secondary" onclick="openDetail('${p.id}')">Ver</button>
              </div>
            </li>`).join('')}</ul>`}
      </div>
    </div>`;
}

function statCard(bg,color,icon,label,val) {
  return `<div class="stat-card">
    <div class="stat-icon" style="background:${bg};color:${color}">${icon}</div>
    <div><span class="stat-value">${val}</span><span class="stat-label">${label}</span></div>
  </div>`;
}

// ============================================================
// VIEW: PROSPECTOS
// ============================================================
function renderProspectos() {
  const q = state.search.toLowerCase();
  const filtered = state.prospects.filter(p => {
    const matchS = !q || [p.nombre,p.empresa,p.cargo].some(f=>f&&f.toLowerCase().includes(q));
    const matchE = state.filterEtapa==='all'||p.etapa===state.filterEtapa;
    const matchP = state.filterPrio==='all'||p.prioridad===state.filterPrio;
    return matchS&&matchE&&matchP;
  });

  return `
    <div class="view-header">
      <h1>Prospectos</h1>
      <button class="btn btn-primary" onclick="openAddProspect()">+ Nuevo prospecto</button>
    </div>

    <div class="filters-bar">
      <input class="search-input" type="text" placeholder="Buscar por nombre, empresa, cargo…"
        value="${esc(state.search)}" oninput="state.search=this.value;renderMain()">
      <select class="filter-select" onchange="state.filterEtapa=this.value;renderMain()">
        <option value="all">Todas las etapas</option>
        ${ETAPAS.map(e=>`<option value="${e.id}"${state.filterEtapa===e.id?' selected':''}>${e.label}</option>`).join('')}
      </select>
      <select class="filter-select" onchange="state.filterPrio=this.value;renderMain()">
        <option value="all">Toda prioridad</option>
        <option value="alta"${state.filterPrio==='alta'?' selected':''}>Alta</option>
        <option value="media"${state.filterPrio==='media'?' selected':''}>Media</option>
        <option value="baja"${state.filterPrio==='baja'?' selected':''}>Baja</option>
      </select>
      <span class="count-badge">${filtered.length} prospecto${filtered.length!==1?'s':''}</span>
    </div>

    ${filtered.length===0
      ? `<div class="empty-state">
           ${iconPeople()}
           <p>No hay prospectos que coincidan</p>
           <button class="btn btn-primary" onclick="openAddProspect()">Añadir primer prospecto</button>
         </div>`
      : `<div class="table-wrapper"><table class="prospect-table">
          <thead><tr>
            <th>Nombre</th><th>Empresa</th><th>Cargo</th>
            <th>Etapa</th><th>Prioridad</th>
            <th>Próximo paso</th><th>Fecha</th><th></th>
          </tr></thead>
          <tbody>
            ${filtered.map(p=>`
              <tr class="prospect-row" onclick="openDetail('${p.id}')">
                <td>
                  <div class="prospect-name">
                    <div class="avatar">${(p.nombre||'?')[0].toUpperCase()}</div>
                    <span>${esc(p.nombre)}</span>
                    ${p.linkedin_url?`<a href="${esc(p.linkedin_url)}" target="_blank" onclick="event.stopPropagation()" class="linkedin-link" title="Ver en LinkedIn">${iconLI()}</a>`:''}
                  </div>
                </td>
                <td>${esc(p.empresa)||'—'}</td>
                <td>${esc(p.cargo)||'—'}</td>
                <td><span class="etapa-badge" style="background:${getEtapa(p.etapa).color}">${getEtapa(p.etapa).label}</span></td>
                <td><span class="prioridad-badge prioridad-${p.prioridad}">${p.prioridad||'—'}</span></td>
                <td class="truncate">${esc(p.proximo_paso)||'—'}</td>
                <td class="${isOverdue(p.fecha_proximo_paso)?'overdue-text':''}">${fmtDate(p.fecha_proximo_paso)}</td>
                <td onclick="event.stopPropagation()">
                  <div class="action-btns">
                    <button class="btn btn-xs btn-primary" onclick="openEditProspect('${p.id}')">Editar</button>
                    <button class="btn btn-xs btn-danger"  onclick="confirmDeleteProspect('${p.id}')">Borrar</button>
                  </div>
                </td>
              </tr>`).join('')}
          </tbody>
        </table></div>`}`;
}

// ============================================================
// VIEW: PIPELINE (Kanban)
// ============================================================
function renderPipeline() {
  const byEt = {};
  ETAPAS.forEach(e => byEt[e.id] = []);
  state.prospects.forEach(p => { if (byEt[p.etapa]) byEt[p.etapa].push(p); });

  return `
    <div class="view-header">
      <h1>Pipeline</h1>
      <button class="btn btn-primary" onclick="openAddProspect()">+ Nuevo prospecto</button>
    </div>
    <div class="kanban-board">
      ${ETAPAS.map(et=>`
        <div class="kanban-col">
          <div class="kanban-col-header" style="border-top:3px solid ${et.color}">
            <span class="kanban-col-title">${et.label}</span>
            <span class="kanban-count">${byEt[et.id].length}</span>
          </div>
          <div class="kanban-cards"
               ondragover="event.preventDefault()"
               ondrop="handleDrop(event,'${et.id}')">
            ${byEt[et.id].length===0
              ? '<div class="kanban-empty">Arrastra aquí</div>'
              : byEt[et.id].map(p=>`
                <div class="kanban-card"
                     draggable="true"
                     data-id="${p.id}"
                     ondragstart="handleDragStart(event,'${p.id}')"
                     onclick="openDetail('${p.id}')">
                  <div class="kanban-card-header">
                    <div class="avatar-sm">${(p.nombre||'?')[0].toUpperCase()}</div>
                    <div>
                      <strong>${esc(p.nombre)}</strong>
                      <small>${esc(p.empresa)}</small>
                    </div>
                    <div class="prioridad-dot prioridad-${p.prioridad}" style="background:${p.prioridad==='alta'?'#ef4444':p.prioridad==='media'?'#f59e0b':'#10b981'}"></div>
                  </div>
                  ${p.proximo_paso?`<div class="kanban-next">${esc(p.proximo_paso)}</div>`:''}
                  ${p.fecha_proximo_paso?`<div class="kanban-date${isOverdue(p.fecha_proximo_paso)?' overdue-text':''}">${iconCalSm()} ${fmtDate(p.fecha_proximo_paso)}</div>`:''}
                  ${et.id!=='cliente'&&et.id!=='perdido'?`
                    <div class="kanban-actions">
                      <button class="btn btn-xs btn-secondary" onclick="event.stopPropagation();advanceProspect('${p.id}')">Avanzar →</button>
                    </div>`:''
                  }
                </div>`).join('')}
          </div>
        </div>`).join('')}
    </div>`;
}

// ============================================================
// VIEW: PLANTILLAS
// ============================================================
function renderPlantillas() {
  return `
    <div class="view-header">
      <h1>Plantillas de mensajes</h1>
      <button class="btn btn-primary" onclick="openAddTemplate()">+ Nueva plantilla</button>
    </div>
    <p class="view-subtitle">Mensajes listos para LinkedIn. Personaliza con <code>{{nombre}}</code>, <code>{{empresa}}</code>, etc.</p>
    <div class="templates-grid">
      ${state.templates.map(t=>`
        <div class="template-card">
          <div class="template-card-header">
            <div>
              <h3>${esc(t.nombre)}</h3>
              <span class="etapa-badge" style="background:${getEtapa(t.etapa).color}">${getEtapa(t.etapa).label}</span>
            </div>
            <div class="template-actions">
              <button class="btn btn-xs btn-primary" onclick="copyTemplate('${t.id}')">Copiar</button>
              <button class="btn btn-xs btn-secondary" onclick="openEditTemplate('${t.id}')">Editar</button>
              <button class="btn btn-xs btn-danger"  onclick="confirmDeleteTemplate('${t.id}')">Borrar</button>
            </div>
          </div>
          <pre class="template-body">${esc(t.mensaje)}</pre>
        </div>`).join('')}
    </div>`;
}

// ============================================================
// MODALS
// ============================================================
function showModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  state.editProspectId = null;
  state.editTemplateId = null;
}

// --- Prospect form ---
function openAddProspect()     { state.editProspectId=null; showModal(prospectForm(null)); }
function openEditProspect(id)  { state.editProspectId=id;   showModal(prospectForm(state.prospects.find(p=>p.id===id))); }

function prospectForm(p) {
  const isEdit = !!p;
  return `
    <div class="modal-header">
      <h2>${isEdit?'Editar prospecto':'Nuevo prospecto'}</h2>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <form onsubmit="submitProspect(event)">
      <div class="form-grid">
        <div class="form-group">
          <label>Nombre *</label>
          <input type="text" name="nombre" required value="${esc(p?.nombre||'')}" placeholder="Ej: María García">
        </div>
        <div class="form-group">
          <label>Empresa</label>
          <input type="text" name="empresa" value="${esc(p?.empresa||'')}" placeholder="Ej: TechStartup SL">
        </div>
        <div class="form-group">
          <label>Cargo</label>
          <input type="text" name="cargo" value="${esc(p?.cargo||'')}" placeholder="Ej: CEO">
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" name="email" value="${esc(p?.email||'')}" placeholder="correo@empresa.com">
        </div>
        <div class="form-group">
          <label>Teléfono</label>
          <input type="tel" name="telefono" value="${esc(p?.telefono||'')}" placeholder="+34 600 000 000">
        </div>
        <div class="form-group">
          <label>LinkedIn URL</label>
          <input type="url" name="linkedin_url" value="${esc(p?.linkedin_url||'')}" placeholder="https://linkedin.com/in/…">
        </div>
        <div class="form-group">
          <label>Etapa</label>
          <select name="etapa">
            ${ETAPAS.map(e=>`<option value="${e.id}"${(p?.etapa||'identificado')===e.id?' selected':''}>${e.label}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Prioridad</label>
          <select name="prioridad">
            <option value="alta"${(p?.prioridad||'')  ==='alta'  ?' selected':''}>Alta</option>
            <option value="media"${(p?.prioridad||'media')==='media'?' selected':''}>Media</option>
            <option value="baja"${(p?.prioridad||'')  ==='baja'  ?' selected':''}>Baja</option>
          </select>
        </div>
        <div class="form-group form-full">
          <label>Próximo paso</label>
          <input type="text" name="proximo_paso" value="${esc(p?.proximo_paso||'')}" placeholder="Ej: Enviar propuesta de reunión">
        </div>
        <div class="form-group">
          <label>Fecha del próximo paso</label>
          <input type="date" name="fecha_proximo_paso" value="${esc(p?.fecha_proximo_paso||'')}">
        </div>
        <div class="form-group form-full">
          <label>Notas</label>
          <textarea name="notas" rows="3" placeholder="Notas sobre este prospecto…">${esc(p?.notas||'')}</textarea>
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">${isEdit?'Guardar cambios':'Añadir prospecto'}</button>
      </div>
    </form>`;
}

function submitProspect(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  if (state.editProspectId) updateProspect(state.editProspectId, data);
  else addProspect(data);
  closeModal(); renderMain();
}

// --- Prospect detail ---
function openDetail(id) {
  const p = state.prospects.find(x=>x.id===id);
  if (!p) return;
  const acts = prospectActivities(id);
  const nextIdx = ETAPAS.findIndex(e=>e.id===p.etapa);
  const nextEt  = ETAPAS[nextIdx+1];

  showModal(`
    <div class="modal-header">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="avatar-lg">${(p.nombre||'?')[0].toUpperCase()}</div>
        <div>
          <h2>${esc(p.nombre)}</h2>
          <p style="color:var(--muted);margin:0;font-size:13px">${esc(p.cargo)}${p.cargo&&p.empresa?' · ':''}${esc(p.empresa)}</p>
        </div>
      </div>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
          <span class="etapa-badge" style="background:${getEtapa(p.etapa).color}">${getEtapa(p.etapa).label}</span>
          <span class="prioridad-badge prioridad-${p.prioridad}">Prioridad ${p.prioridad}</span>
        </div>
        <div class="detail-fields">
          ${p.email    ?`<div class="detail-field"><span>Email</span><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`:''}
          ${p.telefono ?`<div class="detail-field"><span>Teléfono</span><a href="tel:${esc(p.telefono)}">${esc(p.telefono)}</a></div>`:''}
          ${p.linkedin_url?`<div class="detail-field"><span>LinkedIn</span><a href="${esc(p.linkedin_url)}" target="_blank">Ver perfil →</a></div>`:''}
          ${p.proximo_paso?`<div class="detail-field"><span>Próximo paso</span><span>${esc(p.proximo_paso)}</span></div>`:''}
          ${p.fecha_proximo_paso?`<div class="detail-field"><span>Fecha</span><span class="${isOverdue(p.fecha_proximo_paso)?'overdue-text':''}">${fmtDate(p.fecha_proximo_paso)}</span></div>`:''}
          ${p.notas?`<div class="detail-field"><span>Notas</span><p>${esc(p.notas)}</p></div>`:''}
        </div>
        <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" onclick="closeModal();openEditProspect('${id}')">Editar</button>
          ${nextEt?`<button class="btn btn-secondary btn-sm" onclick="moveProspect('${id}','${nextEt.id}');closeModal();renderMain()">→ ${nextEt.label}</button>`:''}
          <button class="btn btn-secondary btn-sm" onclick="closeModal();navigate('plantillas')">Ver plantillas</button>
        </div>
      </div>

      <div class="detail-section">
        <h3>Registrar actividad</h3>
        <form onsubmit="submitActivity(event,'${id}')">
          <div class="form-group" style="margin-bottom:8px">
            <textarea name="desc" rows="2" required placeholder="Ej: Llamada realizada, mensaje enviado…"></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Registrar</button>
        </form>
        <h3 style="margin-top:18px">Historial</h3>
        ${acts.length===0
          ? '<p class="empty-msg">Sin actividad registrada</p>'
          : `<ul class="activity-list">${acts.map(a=>`
              <li class="activity-item">
                <span class="activity-date">${fmtDate(a.fecha)}</span>
                <span>${esc(a.desc)}</span>
              </li>`).join('')}</ul>`}
      </div>
    </div>`);
}

function submitActivity(e, id) {
  e.preventDefault();
  const desc = new FormData(e.target).get('desc');
  logActivity(id, desc);
  openDetail(id);
}

// --- Delete prospect ---
function confirmDeleteProspect(id) {
  const p = state.prospects.find(x=>x.id===id);
  if (!p) return;
  showModal(`
    <div class="modal-header">
      <h2>Confirmar eliminación</h2>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <p style="margin-bottom:20px">¿Seguro que quieres eliminar a <strong>${esc(p.nombre)}</strong>? Esta acción no se puede deshacer.</p>
    <div class="form-actions">
      <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-danger" onclick="deleteProspect('${id}');closeModal();renderMain()">Eliminar</button>
    </div>`);
}

// --- Template modals ---
function openAddTemplate()    { state.editTemplateId=null; showModal(templateForm(null)); }
function openEditTemplate(id) { state.editTemplateId=id;   showModal(templateForm(state.templates.find(t=>t.id===id))); }

function templateForm(t) {
  const isEdit = !!t;
  return `
    <div class="modal-header">
      <h2>${isEdit?'Editar plantilla':'Nueva plantilla'}</h2>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <form onsubmit="submitTemplate(event)">
      <div class="form-group" style="margin-bottom:12px">
        <label>Nombre *</label>
        <input type="text" name="nombre" required value="${esc(t?.nombre||'')}" placeholder="Ej: Primer contacto">
      </div>
      <div class="form-group" style="margin-bottom:12px">
        <label>Etapa</label>
        <select name="etapa">
          ${ETAPAS.map(e=>`<option value="${e.id}"${(t?.etapa||'identificado')===e.id?' selected':''}>${e.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group" style="margin-bottom:16px">
        <label>Mensaje *</label>
        <textarea name="mensaje" rows="10" required placeholder="Escribe tu plantilla…&#10;Usa {{nombre}}, {{empresa}}, {{mi_nombre}}">${esc(t?.mensaje||'')}</textarea>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">${isEdit?'Guardar':'Crear plantilla'}</button>
      </div>
    </form>`;
}

function submitTemplate(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  if (state.editTemplateId) updateTemplate(state.editTemplateId, data);
  else addTemplate(data);
  closeModal(); renderMain();
}

function copyTemplate(id) {
  const t = state.templates.find(x=>x.id===id);
  if (!t) return;
  navigator.clipboard.writeText(t.mensaje)
    .then(()=>toast('Plantilla copiada al portapapeles ✓'))
    .catch(()=>{
      showModal(`
        <div class="modal-header">
          <h2>Copiar plantilla</h2>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <textarea style="width:100%;height:220px;font-family:inherit;padding:10px;border:1px solid var(--border);border-radius:var(--radius)">${esc(t.mensaje)}</textarea>
        <div class="form-actions" style="margin-top:12px">
          <button class="btn btn-primary" onclick="closeModal()">Cerrar</button>
        </div>`);
    });
}

function confirmDeleteTemplate(id) {
  const t = state.templates.find(x=>x.id===id);
  if (!t) return;
  showModal(`
    <div class="modal-header">
      <h2>Confirmar eliminación</h2>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <p style="margin-bottom:20px">¿Eliminar la plantilla <strong>${esc(t.nombre)}</strong>?</p>
    <div class="form-actions">
      <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-danger" onclick="deleteTemplate('${id}');closeModal();renderMain()">Eliminar</button>
    </div>`);
}

// ============================================================
// DRAG & DROP (Pipeline)
// ============================================================
let dragId = null;

function handleDragStart(e, id) {
  dragId = id;
  e.dataTransfer.effectAllowed = 'move';
}

function handleDrop(e, etapa) {
  e.preventDefault();
  if (dragId) { moveProspect(dragId, etapa); dragId=null; renderMain(); }
}

function advanceProspect(id) {
  const p = state.prospects.find(x=>x.id===id);
  if (!p) return;
  const i = ETAPAS.findIndex(e=>e.id===p.etapa);
  if (i < ETAPAS.length-1) { moveProspect(id, ETAPAS[i+1].id); renderMain(); }
}

// ============================================================
// EXPORT CSV
// ============================================================
function exportCSV() {
  const cols = ['nombre','empresa','cargo','etapa','prioridad','email','telefono','proximo_paso','fecha_proximo_paso','notas','created_at'];
  const hdr  = cols.join(',');
  const rows = state.prospects.map(p =>
    cols.map(c => `"${String(p[c]||'').replace(/"/g,'""')}"`).join(',')
  );
  const csv  = [hdr,...rows].join('\n');
  const a    = document.createElement('a');
  a.href     = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = `prospectos_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  toast('CSV exportado ✓');
}

// ============================================================
// TOAST
// ============================================================
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'), 2600);
}

// ============================================================
// MOBILE SIDEBAR
// ============================================================
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.add('hidden');
}

// ============================================================
// SVG ICONS
// ============================================================
function iconPeople() { return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>`; }
function iconCheck()  { return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>`; }
function iconCal()    { return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>`; }
function iconTrend()  { return `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>`; }
function iconLI()     { return `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="#0A66C2"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>`; }
function iconCalSm()  { return `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>`; }

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  load();

  document.querySelectorAll('.nav-item').forEach(el =>
    el.addEventListener('click', () => navigate(el.dataset.view)));

  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  const hamburger = document.getElementById('hamburger');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebar-overlay');

  hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('hidden');
  });

  overlay.addEventListener('click', closeSidebar);

  renderMain();
});
