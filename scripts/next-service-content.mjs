import fs from 'node:fs';
import { loadDoctors, renderCard } from './next-doctors.mjs';
import { serviceControls, nextServiceRoutes } from './next-service-components.mjs';
const services = JSON.parse(fs.readFileSync(new URL('../data/services.json', import.meta.url), 'utf8')).services;
// Only personal procedure/method evidence is eligible. Never infer from a job title
// or propagate the clinic-wide review carousel to a service.
export function serviceDoctors(service) {
  const groups = new Set(service.priceSections.map(p => p.group).filter(g => g !== 'consultations'));
  return loadDoctors().filter(d => d.publication.catalog && d.directions.some(g => g.items.some(item => {
    if (item.kind === 'consultation') return false;
    const [file, anchor] = item.href.split('#');
    if (file === service.slug) return true;
    if (file !== 'uslugi-i-ceny.html') return false;
    if (service.id === 'adaptation') return /адаптац/i.test(item.label);
    // Shared price categories do not prove every procedure in those categories.
    if (service.id === 'aesthetics') return /отбелив|винир|люминир|эстетическ/i.test(item.label);
    if (service.id === 'prosthetics') return anchor === 'dentures' || anchor === 'crowns' && !/винир|люминир/i.test(item.label);
    if (service.id === 'therapy' && anchor === 'restoration') return /восстановлен|реставрац|травм/i.test(item.label);
    return groups.has(anchor);
  })));
}
export function serviceDoctorDeck(id, ids) {
  const service = services.find(s => s.id === id);
  const catalog = ids && loadDoctors();
  const doctors = ids ? ids.map(key=>{
    const doctor = catalog.find(d=>d.id===key && d.publication.catalog);
    if (!doctor) throw new Error('Missing service doctor: '+key);
    return doctor;
  }) : serviceDoctors(service);
  if (!doctors.length) return '';
  return nextServiceRoutes(`<section class="section deck section-shell" id="doctors" aria-labelledby="doctors-title" data-carousel><div class="section-heading"><h2 id="doctors-title">Стоматологи направления</h2>${serviceControls('врачей')}</div><div class="carousel doctor-track" id="doctors-track" tabindex="0" aria-label="Карточки врачей">${doctors.map(renderCard).join('\n')}</div><div class="home-deck-footer"><a class="text-link" href="doctors.html">Все врачи</a></div></section>`);
}
