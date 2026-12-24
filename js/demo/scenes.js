// Une scène par métier : son propre écran côté client, son propre logiciel côté gérant.
// Les actions (acts) ne touchent pas à la page : elles changent l'état et renvoient ce que le logiciel fait tout seul.

import { addToCart, cartLines, cartTotal, checkout, createState, removeFromCart, restock, status, StockError } from './logic.js';
import { button, el } from './view.js';

const box = (cls, ...kids) => el('div', { class: cls }, ...kids);
const h4 = (text) => el('h4', {}, text);
const note = (text) => el('p', { class: 'sc-empty' }, text);
const tap = (key, label, onClick, attrs = {}) => button(label, onClick, { 'data-key': key, ...attrs });
const cta = (key, label, onClick, attrs = {}) => tap(key, label, onClick, { class: 'sc-cta', ...attrs });
const ring = (value, label) => el('div', { class: 'sc-ring', style: `--p:${value}` }, el('strong', {}, `${value}%`), el('span', {}, label));
const chips = (key, list, active, pick) => box('sc-chips', ...list.map(([value, label, off]) =>
  tap(`${key}-${value}`, label, () => pick(value), { 'aria-pressed': String(value === active), disabled: Boolean(off) })));
const bubble = (text, from) => el('p', { class: 'sc-bubble' }, el('small', {}, from), text);
const toggle = (list, value) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
const sum = (list) => list.reduce((total, value) => total + value, 0);

// ------------------------------------------------------------ Boutique : rayons qui se vident, ticket de caisse
const commerce = {
  roles: [['Votre client achète', 'Your customer shops'], ['Vos rayons et votre caisse', 'Your shelves and till']],
  pain: ['Cahier de stock faux, ruptures découvertes devant le client.', 'Wrong stock book, shortages found in front of the customer.'],
  steps: [['Mettez deux articles au panier', 'Add two items to the cart'], ['Payez par mobile money', 'Pay by mobile money'], ['Réapprovisionnez un rayon', 'Restock a shelf']],
  init: (t, preset) => ({ shop: createState(preset.items), receipt: null }),
  acts: {
    add(s, t, id) {
      try {
        s.shop = addToCart(s.shop, id);
      } catch (error) {
        if (!(error instanceof StockError)) throw error;
        return { warn: t('Plus assez de stock pour cet article.', 'Not enough stock for this item.') };
      }
      if (sum(Object.values(s.shop.cart)) >= 2) s.done.add(0);
      return [];
    },
    remove(s, t, id) { s.shop = removeFromCart(s.shop, id); return []; },
    pay(s, t, money) {
      const lines = cartLines(s.shop);
      if (!lines.length) return [];
      const total = cartTotal(s.shop);
      s.shop = checkout(s.shop);
      s.receipt = { lines, total };
      s.done.add(1);
      const low = s.shop.items.find((item) => status(item) !== 'ok');
      return [
        `${t('Stock mis à jour', 'Stock updated')} : −${sum(lines.map((line) => line.qty))}`,
        `${t('Reçu envoyé au client', 'Receipt sent to the customer')} : ${money(total)}`,
        ...(low ? [`${t('Commande fournisseur préparée', 'Supplier order drafted')} : ${low.name}`] : []),
      ];
    },
    restock(s, t, id) {
      const before = s.shop;
      s.shop = restock(s.shop, id);
      if (s.shop === before) return [];
      s.done.add(2);
      return [`${t('Entrée en stock notée', 'Stock entry recorded')} : ${s.shop.items[id].name}`];
    },
  },
  client({ s, t, money, run }) {
    const count = sum(Object.values(s.shop.cart));
    return [
      box('sc-tiles', ...s.shop.items.map((item) => box('sc-tile',
        el('span', { class: `sc-art art-${item.id % 4}`, 'aria-hidden': 'true' }, item.name.slice(0, 1)),
        el('strong', {}, item.name), el('span', {}, money(item.price)),
        tap(`add-${item.id}`, t('Ajouter', 'Add'), () => run('add', item.id), { disabled: (s.shop.cart[item.id] ?? 0) >= item.qty, 'aria-label': `${t('Ajouter', 'Add')} : ${item.name}` }),
        s.shop.cart[item.id] ? tap(`rm-${item.id}`, `${t('Retirer', 'Remove')} (${s.shop.cart[item.id]})`, () => run('remove', item.id), { class: 'sc-undo', 'aria-label': `${t('Retirer', 'Remove')} : ${item.name}` }) : null))),
      box('sc-bar', el('span', {}, `${count} ${t('au panier', 'in cart')}`), el('strong', {}, money(cartTotal(s.shop))),
        cta('pay', t('Payer par mobile money', 'Pay by mobile money'), () => run('pay'), { disabled: !count })),
    ];
  },
  manager({ s, t, money, run }) {
    return [
      box('sc-shelves', ...s.shop.items.map((item) => box(`sc-shelf is-${status(item)}`,
        el('span', { class: 'sc-shelf__name' }, item.name),
        el('span', { class: 'sc-units', 'aria-label': `${item.qty} / ${item.capacity}` },
          ...Array.from({ length: item.capacity }, (_, i) => el('i', { class: i < item.qty ? 'on' : '' }))),
        item.qty < item.capacity ? tap(`re-${item.id}`, t('Réappro.', 'Restock'), () => run('restock', item.id), { class: 'sc-mini' }) : null))),
      h4(t('Dernier ticket de caisse', 'Last receipt')),
      s.receipt
        ? box('sc-receipt', ...s.receipt.lines.map((line) => box('', el('span', {}, `${line.qty} × ${line.name}`), el('span', {}, money(line.amount)))),
          box('sc-receipt__total', el('span', {}, t('Ventes du jour', 'Sales today')), el('strong', {}, money(s.shop.sales))))
        : note(t('La caisse attend la première vente.', 'The till is waiting for the first sale.')),
    ];
  },
};

// ------------------------------------------------------------ Restaurant : plan de salle et tickets de cuisine
const STAGES = ['kitchen', 'ready', 'served', 'paid'];
const restaurant = {
  roles: [['Table 4 : le client commande', 'Table 4: the guest orders'], ['Votre salle et votre cuisine', 'Your floor and kitchen']],
  pain: ['Commandes oubliées, serveurs qui courent, addition recomptée à la main.', 'Forgotten orders, waiters running, bills added up by hand.'],
  steps: [['Commandez depuis la table', 'Order from the table'], ['Faites servir le plat', 'Get the food served'], ['Encaissez la table', 'Take the payment']],
  init: (t, preset) => ({ menu: preset.items.map((item) => ({ ...item })), picked: {}, ticket: null, takings: 0 }),
  acts: {
    pick(s, t, i) {
      if ((s.picked[i] ?? 0) >= s.menu[i].qty) return { warn: t('Plus de portions.', 'No portions left.') };
      s.picked[i] = (s.picked[i] ?? 0) + 1;
      return [];
    },
    send(s, t) {
      const lines = Object.entries(s.picked).map(([i, qty]) => ({ name: s.menu[i].name, qty, amount: s.menu[i].price * qty, i }));
      if (!lines.length || (s.ticket && s.ticket.stage !== 'paid')) return [];
      lines.forEach((line) => { s.menu[line.i].qty -= line.qty; });
      s.ticket = { lines, total: sum(lines.map((line) => line.amount)), stage: 'kitchen' };
      s.picked = {};
      s.done.add(0);
      return [t('Ticket affiché en cuisine', 'Ticket shown in the kitchen'), t('Portions restantes recalculées', 'Remaining portions updated')];
    },
    advance(s, t, money) {
      if (!s.ticket || s.ticket.stage === 'paid') return [];
      s.ticket.stage = STAGES[STAGES.indexOf(s.ticket.stage) + 1];
      if (s.ticket.stage === 'ready') return [t('Serveur prévenu : table 4 prête', 'Waiter alerted: table 4 is ready')];
      if (s.ticket.stage === 'served') { s.done.add(1); return [t('Addition préparée', 'Bill prepared')]; }
      s.done.add(2);
      s.takings += s.ticket.total;
      return [`${t('Recette du jour', 'Takings today')} : ${money(s.takings)}`, `${t('Ajouté aux courses de demain', 'Added to tomorrow’s shopping')} : ${s.ticket.lines[0].name}`];
    },
  },
  client({ s, t, money, run }) {
    const busy = s.ticket && s.ticket.stage !== 'paid';
    const total = sum(Object.entries(s.picked).map(([i, qty]) => s.menu[i].price * qty));
    return [
      box('sc-menu', ...s.menu.map((dish, i) => box('sc-dish',
        el('span', {}, el('strong', {}, dish.name), el('small', {}, `${money(dish.price)} · ${dish.qty} ${t('portions', 'portions')}`)),
        s.picked[i] ? el('b', {}, `×${s.picked[i]}`) : null,
        tap(`pick-${i}`, '+', () => run('pick', i), { class: 'sc-plus', 'aria-label': `${t('Ajouter', 'Add')} : ${dish.name}` })))),
      busy ? note(t('Votre commande est en route.', 'Your order is on its way.'))
        : cta('send', `${t('Envoyer en cuisine', 'Send to kitchen')}${total ? ` · ${money(total)}` : ''}`, () => run('send'), { disabled: !total }),
    ];
  },
  manager({ s, t, money, run }) {
    const stage = s.ticket?.stage;
    const four = !stage || stage === 'paid' ? 'free' : stage;
    const tables = ['served', 'free', 'free', four, 'kitchen', 'free'];
    const label = { free: t('libre', 'free'), kitchen: t('en cuisine', 'cooking'), ready: t('prêt', 'ready'), served: t('à table', 'eating') };
    const next = { kitchen: t('Plat prêt', 'Food ready'), ready: t('Servi', 'Served'), served: t('Encaisser', 'Take payment') };
    return [
      box('sc-floor', ...tables.map((state, i) => box(`sc-table is-${state}${i === 3 ? ' is-mine' : ''}`, el('strong', {}, `T${i + 1}`), el('span', {}, label[state])))),
      h4(t('Ticket de la table 4', 'Table 4 ticket')),
      s.ticket ? box(`sc-ticket is-${stage}`,
        el('ul', {}, ...s.ticket.lines.map((line) => el('li', {}, `${line.qty} × ${line.name}`))),
        el('strong', {}, money(s.ticket.total)),
        next[stage] ? cta('advance', next[stage], () => run('advance')) : el('em', {}, t('Payé', 'Paid')))
        : note(t('Aucune commande pour le moment.', 'No order yet.')),
    ];
  },
};

// ------------------------------------------------------------ Hôtel : planning des chambres
const ROOMS = [['101', 'std'], ['102', 'std'], ['201', 'comfort'], ['301', 'suite']];
const RATES = { std: 18000, comfort: 28000, suite: 45000 };
const WEEK = [['Lun', 'Mon'], ['Mar', 'Tue'], ['Mer', 'Wed'], ['Jeu', 'Thu'], ['Ven', 'Fri'], ['Sam', 'Sat'], ['Dim', 'Sun']];
const hotel = {
  roles: [['Le voyageur réserve', 'The traveller books'], ['Votre réception', 'Your front desk']],
  pain: ['Double réservation sur une chambre, appels manqués la nuit.', 'Two bookings for one room, calls missed at night.'],
  steps: [['Réservez une chambre', 'Book a room'], ['Réservez encore : jamais la même chambre', 'Book again: never the same room'], ['Faites l’arrivée du client', 'Check the guest in']],
  init: () => ({ type: 'std', day: 1, nights: 2, tries: 0, arrived: false, mine: null,
    stays: [{ room: '101', from: 4, nights: 2, who: 'Koffi' }, { room: '201', from: 2, nights: 3, who: 'Ama' }, { room: '301', from: 0, nights: 2, who: 'Yao' }] }),
  acts: {
    set(s, t, field, value) { s[field] = value; return []; },
    book(s, t, money) {
      const nights = Math.min(s.nights, 7 - s.day);
      const room = ROOMS.find(([id, type]) => type === s.type && !s.stays.some((stay) => stay.room === id && s.day < stay.from + stay.nights && stay.from < s.day + nights));
      s.tries += 1;
      if (s.tries >= 2) s.done.add(1);
      if (!room) return { warn: t('Complet à ces dates : le logiciel refuse la double réservation.', 'Fully booked: the software blocks the double booking.') };
      s.mine = { room: room[0], from: s.day, nights, who: t('Vous', 'You'), own: true };
      s.stays = [...s.stays, s.mine];
      s.arrived = false;
      s.done.add(0);
      return [`${t('Chambre bloquée sur le planning', 'Room blocked on the planner')} : ${room[0]}`, `${t('Acompte reçu', 'Deposit received')} : ${money(Math.round(RATES[s.type] * nights * 0.3))}`, t('Message d’accueil programmé pour la veille', 'Welcome message scheduled for the day before')];
    },
    arrive(s, t) {
      if (!s.mine || s.arrived) return [];
      s.arrived = true;
      s.done.add(2);
      return [`${t('Note ouverte pour la chambre', 'Bill opened for room')} ${s.mine.room}`, t('Ménage inscrit au jour du départ', 'Cleaning booked for checkout day')];
    },
  },
  client({ s, t, money, run }) {
    const pick = (field) => (value) => run('set', field, value);
    return [
      h4(t('Chambre', 'Room')),
      chips('type', [['std', 'Standard'], ['comfort', t('Confort', 'Comfort')], ['suite', 'Suite']], s.type, pick('type')),
      h4(t('Arrivée', 'Arrival')),
      chips('day', WEEK.map((day, i) => [i, t(...day)]), s.day, pick('day')),
      h4(t('Nuits', 'Nights')),
      chips('nights', [[1, '1'], [2, '2'], [3, '3']], s.nights, pick('nights')),
      box('sc-bar', el('span', {}, `${t('Total', 'Total')} · ${Math.min(s.nights, 7 - s.day)} ${t('nuit(s)', 'night(s)')}`), el('strong', {}, money(RATES[s.type] * Math.min(s.nights, 7 - s.day))),
        cta('book', t('Réserver avec acompte', 'Book with a deposit'), () => run('book'))),
    ];
  },
  manager({ s, t, run }) {
    const used = sum(s.stays.map((stay) => stay.nights));
    return [
      box('sc-plan', el('span', {}), ...WEEK.map((day) => el('b', {}, t(...day))),
        ...ROOMS.flatMap(([id], row) => [
          el('b', { style: `grid-area:${row + 2}/1` }, id),
          ...WEEK.map((_, i) => el('i', { style: `grid-area:${row + 2}/${i + 2}` })),
          ...s.stays.filter((stay) => stay.room === id).map((stay) => el('span', { class: stay.own ? 'is-mine' : '', style: `grid-area:${row + 2}/${stay.from + 2}/auto/span ${stay.nights}` }, stay.who)),
        ])),
      box('sc-split', ring(Math.round((used / 28) * 100), t('remplissage', 'occupancy')),
        s.mine ? box('sc-card', el('strong', {}, `${t('Chambre', 'Room')} ${s.mine.room}`), el('span', {}, `${s.mine.nights} ${t('nuit(s)', 'night(s)')}`),
          s.arrived ? el('em', {}, t('Client arrivé', 'Guest checked in')) : cta('arrive', t('Faire l’arrivée', 'Check in'), () => run('arrive')))
          : note(t('Les nouvelles réservations arrivent ici.', 'New bookings land here.'))),
    ];
  },
};

// ------------------------------------------------------------ Salon : agenda à deux coiffeuses
const CARE = [['Tresses', 'Braids', 2, 8000], ['Soin du visage', 'Facial', 1, 6000], ['Manucure', 'Manicure', 1, 3500]];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const STAFF = ['Afi', 'Sena'];
const freeSeat = (s, hour, length) => (hour + length > 18 ? undefined : STAFF.find((name) => !s.slots.some((slot) => slot.staff === name && hour < slot.hour + slot.length && slot.hour < hour + length)));
const beaute = {
  roles: [['La cliente réserve', 'The client books'], ['Votre agenda', 'Your schedule']],
  pain: ['Clientes qui attendent, rendez-vous oubliés, places vides.', 'Clients waiting, forgotten appointments, empty chairs.'],
  steps: [['Choisissez une prestation', 'Pick a service'], ['Prenez un créneau libre', 'Take a free slot'], ['Terminez et encaissez', 'Finish and take payment']],
  init: () => ({ care: null, mine: null, paid: false, takings: 0,
    slots: [{ staff: 'Afi', hour: 9, length: 2, who: 'Esi' }, { staff: 'Sena', hour: 10, length: 1, who: 'Abla' }, { staff: 'Sena', hour: 14, length: 2, who: 'Dédé' }] }),
  acts: {
    care(s, t, i) { s.care = i; s.done.add(0); return []; },
    book(s, t, hour) {
      const [fr, en, length, price] = CARE[s.care ?? 0];
      const staff = freeSeat(s, hour, length);
      if (!staff) return { warn: t('Ce créneau est déjà pris.', 'That slot is taken.') };
      s.mine = { staff, hour, length, price, label: t(fr, en), who: t('Vous', 'You') };
      s.slots = [...s.slots, s.mine];
      s.paid = false;
      s.done.add(1);
      return [`${t('Agenda rempli', 'Schedule filled')} : ${staff}, ${hour} h`, t('Rappel WhatsApp programmé', 'WhatsApp reminder scheduled')];
    },
    finish(s, t, money) {
      if (!s.mine || s.paid) return [];
      s.paid = true;
      s.takings += s.mine.price;
      s.done.add(2);
      return [`${t('Encaissement noté', 'Payment recorded')} : ${money(s.takings)}`, t('Point de fidélité ajouté à la cliente', 'Loyalty point added')];
    },
  },
  client({ s, t, money, run }) {
    return [
      box('sc-care', ...CARE.map(([fr, en, length, price], i) => tap(`care-${i}`, el('span', {}, el('strong', {}, t(fr, en)), el('small', {}, `${length} h · ${money(price)}`)), () => run('care', i), { 'aria-pressed': String(s.care === i) }))),
      h4(t('Heures libres', 'Free times')),
      s.care === null ? note(t('Choisissez d’abord une prestation.', 'Pick a service first.'))
        : chips('hour', HOURS.map((hour) => [hour, `${hour} h`, !freeSeat(s, hour, CARE[s.care][2])]), s.mine?.hour, (hour) => run('book', hour)),
    ];
  },
  manager({ s, t, run }) {
    return [
      box('sc-agenda', el('span', {}), ...STAFF.map((name) => el('b', {}, name)),
        ...HOURS.map((hour, i) => el('small', { style: `grid-area:${i + 2}/1/auto/-1` }, `${hour} h`)),
        ...s.slots.map((slot) => el('span', { class: slot === s.mine ? 'is-mine' : '', style: `grid-area:${slot.hour - 7}/${STAFF.indexOf(slot.staff) + 2}/span ${slot.length}` }, slot.who))),
      ...(s.mine ? [
        bubble(t(`Bonjour, à demain ${s.mine.hour} h pour ${s.mine.label} avec ${s.mine.staff}.`, `Hello, see you tomorrow at ${s.mine.hour} for ${s.mine.label} with ${s.mine.staff}.`), t('Rappel envoyé à la cliente', 'Reminder to the client')),
        s.paid ? note(t('Prestation payée.', 'Service paid.')) : cta('finish', t('Prestation terminée, encaisser', 'Done, take payment'), () => run('finish')),
      ] : []),
    ];
  },
};

// ------------------------------------------------------------ École : appel, message aux parents, bulletins
const PUPILS = ['Kossi', 'Ama', 'Yao', 'Esi', 'Komla', 'Afia'];
const ecole = {
  roles: [['Le professeur fait l’appel', 'The teacher takes attendance'], ['Les parents et la direction', 'Parents and management']],
  pain: ['Parents prévenus trop tard, moyennes calculées à la main.', 'Parents told too late, averages worked out by hand.'],
  steps: [['Marquez un élève absent', 'Mark a pupil absent'], ['Enregistrez l’appel', 'Save attendance'], ['Saisissez les notes', 'Enter the marks']],
  init: () => ({ absent: [], sent: [], marks: [12, 14, 9, 13, 10, 15], graded: false }),
  acts: {
    flip(s, t, name) { s.absent = toggle(s.absent, name); if (s.absent.length) s.done.add(0); return []; },
    save(s, t) {
      s.sent = [...s.absent];
      s.done.add(1);
      return [`${t('Présences enregistrées', 'Attendance saved')} : ${PUPILS.length - s.absent.length}/${PUPILS.length}`, ...s.absent.map((name) => `${t('Message envoyé au parent de', 'Message sent to the parent of')} ${name}`)];
    },
    grade(s, t) {
      if (s.graded) return [];
      s.graded = true;
      s.marks = s.marks.map((mark, i) => (mark + [16, 17, 12, 15, 8, 18][i]) / 2);
      s.done.add(2);
      return [t('Moyennes recalculées', 'Averages recalculated'), t('Bulletins prêts à imprimer', 'Report cards ready to print')];
    },
  },
  client({ s, t, run }) {
    return [
      box('sc-roll', ...PUPILS.map((name) => {
        const away = s.absent.includes(name);
        return tap(`pupil-${name}`, el('span', {}, el('b', {}, name.slice(0, 1)), el('strong', {}, name), el('small', {}, away ? t('absent', 'absent') : t('présent', 'present'))), () => run('flip', name), { 'aria-pressed': String(away) });
      })),
      cta('save', t('Enregistrer l’appel', 'Save attendance'), () => run('save')),
      tap('grade', t('Saisir les notes du contrôle', 'Enter the test marks'), () => run('grade'), { class: 'sc-ghost', disabled: s.graded }),
    ];
  },
  manager({ s, t }) {
    return [
      box('sc-phone', ...(s.sent.length ? s.sent.map((name) => bubble(t(`Bonjour, ${name} est absent ce matin. Merci de nous appeler.`, `Hello, ${name} is absent this morning. Please call us.`), t(`Au parent de ${name}`, `To ${name}’s parent`)))
        : [note(t('Aucun message à envoyer.', 'No message to send.'))])),
      box('sc-split', ring(Math.round(((PUPILS.length - s.sent.length) / PUPILS.length) * 100), t('présents', 'present')),
        box('sc-marks', ...PUPILS.map((name, i) => box('', el('span', {}, name), el('i', { style: `--w:${s.marks[i] * 5}%` }), el('b', {}, s.marks[i].toFixed(1)))))),
    ];
  },
};

// ------------------------------------------------------------ Auto-école : progression et planning des voitures
const DAYS = [['Mardi', 'Tuesday'], ['Jeudi', 'Thursday'], ['Samedi', 'Saturday']];
const auto = {
  roles: [['L’élève suit sa formation', 'The learner follows progress'], ['Vos voitures et moniteurs', 'Your cars and instructors']],
  pain: ['Heures notées sur papier, voitures réservées deux fois.', 'Hours kept on paper, cars double-booked.'],
  steps: [['Réservez une heure de conduite', 'Book a driving hour'], ['Faites un examen blanc', 'Take a mock test'], ['Validez la leçon', 'Sign off the lesson']],
  init: () => ({ day: 0, hours: 12, code: 31, lesson: null, signed: false, taken: ['0-0-8', '1-1-10', '0-2-15'] }),
  acts: {
    set(s, t, field, value) { s[field] = value; return []; },
    book(s, t, hour) {
      const car = [0, 1].find((i) => !s.taken.includes(`${i}-${s.day}-${hour}`));
      if (car === undefined) return { warn: t('Les deux voitures sont prises.', 'Both cars are taken.') };
      s.lesson = { car, day: s.day, hour };
      s.signed = false;
      s.taken = [...s.taken, `${car}-${s.day}-${hour}`];
      s.done.add(0);
      return [`${t('Voiture réservée et moniteur prévenu', 'Car booked and instructor alerted')} : ${t('voiture', 'car')} ${car + 1}, ${hour} h`, t('Rappel envoyé à l’élève', 'Reminder sent to the learner')];
    },
    mock(s, t) {
      s.code = Math.min(40, s.code + 4);
      s.done.add(1);
      return [`${t('Note du code enregistrée', 'Theory score saved')} : ${s.code}/40`];
    },
    sign(s, t) {
      if (!s.lesson || s.signed) return [];
      s.signed = true;
      s.hours += 1;
      s.done.add(2);
      return [`${t('Carnet de l’élève mis à jour', 'Learner record updated')} : ${s.hours}/20 h`, t('Solde de la formation recalculé', 'Course balance updated')];
    },
  },
  client({ s, t, run }) {
    return [
      box('sc-split', ring(Math.round((s.hours / 20) * 100), t('conduite', 'driving')), ring(Math.round((s.code / 40) * 100), t('code', 'theory'))),
      tap('mock', t('Faire un examen blanc de code', 'Take a mock theory test'), () => run('mock'), { class: 'sc-ghost' }),
      h4(t('Prochaine leçon', 'Next lesson')),
      chips('lday', DAYS.map((day, i) => [i, t(...day)]), s.day, (value) => run('set', 'day', value)),
      chips('lhour', [8, 10, 15].map((hour) => [hour, `${hour} h`]), s.lesson?.day === s.day ? s.lesson.hour : null, (hour) => run('book', hour)),
    ];
  },
  manager({ s, t, run }) {
    const ready = Math.round(((s.hours / 20) + (s.code / 40)) * 50);
    return [
      box('sc-cars', el('span', {}), ...DAYS.map((day) => el('b', {}, t(...day).slice(0, 3))),
        ...[0, 1].flatMap((car) => [el('b', {}, `${t('Voiture', 'Car')} ${car + 1}`), ...DAYS.map((_, day) => box('', ...s.taken.filter((key) => key.startsWith(`${car}-${day}-`)).map((key) => {
          const hour = Number(key.split('-')[2]);
          const mine = s.lesson && s.lesson.car === car && s.lesson.day === day && s.lesson.hour === hour;
          return el('span', { class: mine ? 'is-mine' : '' }, `${hour} h`);
        })))])),
      s.lesson && !s.signed ? cta('sign', t('Le moniteur valide la leçon', 'Instructor signs off'), () => run('sign')) : note(s.signed ? t('Leçon validée.', 'Lesson signed off.') : t('Aucune leçon à valider.', 'No lesson to sign off.')),
      box('sc-meter', el('span', {}, t('Prêt pour l’examen', 'Ready for the test')), el('strong', {}, `${ready}%`), el('i', { style: `--w:${ready}%` })),
    ];
  },
};

// ------------------------------------------------------------ Pharmacie : ordonnance, préparation, péremption
const DRUGS = [['Paracétamol', 'Paracetamol', 800], ['Vitamine C', 'Vitamin C', 2500], ['Sérum', 'Saline', 1200], ['Pansements', 'Plasters', 900]];
const sante = {
  roles: [['Le patient envoie son ordonnance', 'The patient sends a prescription'], ['Votre comptoir', 'Your counter']],
  pain: ['File au comptoir, médicaments périmés découverts trop tard.', 'Queues at the counter, expired stock found too late.'],
  steps: [['Envoyez une ordonnance', 'Send a prescription'], ['Préparez la commande', 'Prepare the order'], ['Traitez l’alerte', 'Handle the alert']],
  init: () => ({ picked: [], order: null, stage: 0, alert: true }),
  acts: {
    pick(s, t, i) { s.picked = toggle(s.picked, i); return []; },
    send(s, t) {
      if (!s.picked.length) return [];
      s.order = [...s.picked];
      s.stage = 0;
      s.done.add(0);
      return [t('Ordonnance reçue au comptoir', 'Prescription received at the counter'), t('Disponibilité vérifiée en stock', 'Stock availability checked')];
    },
    advance(s, t) {
      if (!s.order || s.stage === 2) return [];
      s.stage += 1;
      if (s.stage === 1) return [t('Patient informé : préparation en cours', 'Patient told: being prepared')];
      s.done.add(1);
      return [t('Patient prévenu : commande prête', 'Patient told: order ready'), t('Stock déduit', 'Stock deducted')];
    },
    alert(s, t) {
      if (!s.alert) return [];
      s.alert = false;
      s.done.add(2);
      return [t('Lot placé en tête de vente et commande ajustée', 'Batch moved to the front and reorder adjusted')];
    },
  },
  client({ s, t, money, run }) {
    return [
      box('sc-rx', el('strong', {}, t('Ordonnance', 'Prescription')),
        ...DRUGS.map(([fr, en, price], i) => tap(`drug-${i}`, el('span', {}, t(fr, en), el('small', {}, money(price))), () => run('pick', i), { 'aria-pressed': String(s.picked.includes(i)) }))),
      cta('rx', t('Envoyer à la pharmacie', 'Send to the pharmacy'), () => run('send'), { disabled: !s.picked.length }),
      s.order && s.stage === 2 ? bubble(t('Votre commande est prête, vous pouvez passer.', 'Your order is ready, come by.'), t('Message de la pharmacie', 'From the pharmacy')) : null,
    ].filter(Boolean);
  },
  manager({ s, t, money, run }) {
    const columns = [t('Reçue', 'Received'), t('En préparation', 'Preparing'), t('Prête', 'Ready')];
    return [
      box('sc-board', ...columns.map((name, i) => box('sc-col', el('b', {}, name),
        s.order && s.stage === i ? box('sc-card', el('strong', {}, `${s.order.length} ${t('produit(s)', 'item(s)')}`), el('span', {}, money(sum(s.order.map((d) => DRUGS[d][2])))),
          i < 2 ? cta('adv', i ? t('Prête', 'Ready') : t('Préparer', 'Prepare'), () => run('advance')) : null) : null))),
      s.alert ? box('sc-alert', el('strong', {}, t('Vitamine C : lot qui périme dans 30 jours', 'Vitamin C: batch expires in 30 days')), cta('alert', t('Écouler ce lot d’abord', 'Sell this batch first'), () => run('alert')))
        : note(t('Alerte traitée.', 'Alert handled.')),
    ];
  },
};

// ------------------------------------------------------------ Entreprise : du devis à l'argent encaissé
const WORK = [['Installation', 'Installation', 150000], ['Maintenance annuelle', 'Yearly maintenance', 90000], ['Formation', 'Training', 60000]];
const entreprise = {
  roles: [['Votre client demande un devis', 'Your client asks for a quote'], ['Votre suivi des affaires', 'Your deal tracking']],
  pain: ['Devis perdus, factures oubliées, argent jamais relancé.', 'Lost quotes, forgotten invoices, money never chased.'],
  steps: [['Demandez un devis', 'Ask for a quote'], ['Acceptez-le', 'Accept it'], ['Facturez et encaissez', 'Invoice and get paid']],
  init: () => ({ picked: [0], stage: -1, total: 0, month: 320000 }),
  acts: {
    pick(s, t, i) { if (s.stage < 0) s.picked = toggle(s.picked, i); return []; },
    ask(s, t) {
      if (!s.picked.length || s.stage >= 0) return [];
      s.total = sum(s.picked.map((i) => WORK[i][2]));
      s.stage = 0;
      s.done.add(0);
      return [t('Devis PDF créé et envoyé', 'PDF quote created and sent'), t('Relance programmée dans 7 jours', 'Follow-up set in 7 days')];
    },
    accept(s, t) {
      if (s.stage !== 0) return [];
      s.stage = 1;
      s.done.add(1);
      return [t('Équipe prévenue, mission ouverte', 'Team alerted, job opened')];
    },
    advance(s, t, money) {
      if (s.stage === 1) { s.stage = 2; return [t('Facture créée sans rien ressaisir', 'Invoice created with no retyping')]; }
      if (s.stage !== 2) return [];
      s.stage = 3;
      s.month += s.total;
      s.done.add(2);
      return [`${t('Encaissements du mois', 'Cash in this month')} : ${money(s.month)}`];
    },
  },
  client({ s, t, money, run }) {
    return [
      box('sc-rx', el('strong', {}, t('Votre besoin', 'What you need')),
        ...WORK.map(([fr, en, price], i) => tap(`work-${i}`, el('span', {}, t(fr, en), el('small', {}, money(price))), () => run('pick', i), { 'aria-pressed': String(s.picked.includes(i)), disabled: s.stage >= 0 }))),
      s.stage < 0 ? cta('ask', t('Demander le devis', 'Request the quote'), () => run('ask'), { disabled: !s.picked.length })
        : box('sc-quote', el('span', {}, t('Devis D-014', 'Quote Q-014')), el('strong', {}, money(s.total)),
          s.stage === 0 ? cta('accept', t('Accepter le devis', 'Accept the quote'), () => run('accept')) : el('em', {}, t('Accepté', 'Accepted'))),
    ];
  },
  manager({ s, t, money, run }) {
    const flow = [t('Devis', 'Quote'), t('Accepté', 'Accepted'), t('Facturé', 'Invoiced'), t('Payé', 'Paid')];
    const bars = [210000, 260000, 180000, 290000, 340000, s.month];
    return [
      box('sc-flow', ...flow.map((name, i) => el('span', { class: i <= s.stage ? 'on' : '' }, name))),
      s.stage === 1 || s.stage === 2 ? cta('bill', s.stage === 1 ? t('Créer la facture', 'Create the invoice') : t('Marquer comme payé', 'Mark as paid'), () => run('advance'))
        : note(s.stage === 3 ? t('Affaire réglée.', 'Deal closed.') : s.stage === 0 ? t('En attente de la réponse du client.', 'Waiting for the client.') : t('Aucune demande pour le moment.', 'No request yet.')),
      h4(`${t('Ce mois', 'This month')} : ${money(s.month)}`),
      box('sc-chart', ...bars.map((value, i) => el('i', { class: i === 5 ? 'on' : '', style: `--h:${Math.round((value / 650000) * 100)}%` }))),
    ];
  },
};

export const SCENES = { commerce, restaurant, hotel, beaute, ecole, auto, sante, entreprise };
