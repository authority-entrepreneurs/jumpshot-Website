import { useEffect, useMemo, useRef, useState } from 'react';
import { CONTACT, img } from '../data/site';
import {
  ADD_ONS,
  ADULT_COUNTS,
  ADULT_FOOD,
  ADULT_MENUS,
  BIRTHDAY_SOURCE,
  BIRTHDAY_ENDPOINT,
  CAKE_TYPES,
  CAKE_YES,
  EQUIPMENT_PRICE,
  GYM_PACKAGES,
  PIZZA_PER_PLAYER,
  PLAYER_COUNTS,
  priceBreakdown,
  specialistPackage,
} from '../data/birthdayParty';
import usePageTitle from '../components/usePageTitle';
import PageHero from '../components/PageHero';
import { ArrowIcon } from '../components/Icons';
import '../styles/birthday.css';

const INITIAL_FORM = {
  parentName: '',
  phoneNumber: '',
  email: '',
  childName: '',
  childDob: '',
  partyDate: '',
  startTimeHH: '12',
  startTimeMM: '00',
  startTimeAmpm: 'PM',
  numberOfPlayers: '20',
  gymSpace: GYM_PACKAGES[0].value,
  equipmentRental: 'Yes',
  customCake: 'No',
  cakeOption: '',
  numberOfAdults: '20',
  adultFoodOption: ADULT_FOOD.none,
  adultFoodList1: '',
  adultFoodList2: '',
  adultFoodList3: '',
  goodieBags: false,
  tShirts: false,
  jerseys: false,
  pinata: false,
  rubberBasketballs: false,
  notes: '',
};

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES = ['00', '15', '30', '45'];

// Today as YYYY-MM-DD in the visitor's time zone (what <input type="date"> uses).
const todayIso = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const money = (n) => `$${n.toLocaleString('en-US')}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const THIS_YEAR = new Date().getFullYear();
const pad2 = (n) => String(n).padStart(2, '0');
// Days in a month (1-12). With no year picked yet, use a leap year so 29 Feb stays available.
const daysIn = (year, month) => new Date(year || 2024, month, 0).getDate();
const yearRange = (from, to) => {
  const step = from <= to ? 1 : -1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step);
};

// Day / Month / Year dropdowns. `value` and onChange use YYYY-MM-DD, or '' until
// all three are picked. Picking a shorter month (or a non-leap year) clears a day
// that no longer exists.
function DateSelect({ id, label, value, years, onChange }) {
  const [parts, setParts] = useState(() => {
    const [y, m, d] = (value || '').split('-');
    return { d: d ? String(Number(d)) : '', m: m ? String(Number(m)) : '', y: y || '' };
  });

  // The form clears the value after a successful submit: clear the dropdowns too.
  useEffect(() => {
    if (!value) setParts((p) => (p.d && p.m && p.y ? { d: '', m: '', y: '' } : p));
  }, [value]);

  const update = (key, v) => {
    const next = { ...parts, [key]: v };
    if (next.d && next.m && Number(next.d) > daysIn(Number(next.y), Number(next.m))) next.d = '';
    setParts(next);
    onChange(next.d && next.m && next.y ? `${next.y}-${pad2(next.m)}-${pad2(next.d)}` : '');
  };

  const dayCount = parts.m ? daysIn(Number(parts.y), Number(parts.m)) : 31;

  return (
    <div className="bp-date" role="group" aria-label={label}>
      <select id={id} className="bp-input" value={parts.d} onChange={(e) => update('d', e.target.value)} aria-label={`${label} day`}>
        <option value="">Day</option>
        {Array.from({ length: dayCount }, (_, i) => (
          <option key={i + 1} value={String(i + 1)}>
            {i + 1}
          </option>
        ))}
      </select>
      <select className="bp-input" value={parts.m} onChange={(e) => update('m', e.target.value)} aria-label={`${label} month`}>
        <option value="">Month</option>
        {MONTHS.map((name, i) => (
          <option key={name} value={String(i + 1)}>
            {name}
          </option>
        ))}
      </select>
      <select className="bp-input" value={parts.y} onChange={(e) => update('y', e.target.value)} aria-label={`${label} year`}>
        <option value="">Year</option>
        {years.map((y) => (
          <option key={y} value={String(y)}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

function Field({ label, required, hint, htmlFor, children, wide }) {
  return (
    <div className={`bp-field ${wide ? 'bp-field--wide' : ''}`}>
      <label className="bp-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="bp-req"> *</span>}
      </label>
      {children}
      {hint && <p className="bp-hint">{hint}</p>}
    </div>
  );
}

function Section({ step, title, children }) {
  const id = `bp-step-${step}`;
  return (
    <section className="bp-section" role="group" aria-labelledby={id}>
      <h2 className="bp-section__title" id={id}>
        <span className="bp-section__step" aria-hidden="true">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function BirthdayParties() {
  usePageTitle('Birthday Parties');
  const honeypotRef = useRef(null); // hidden field only bots fill in
  const thanksRef = useRef(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  const { lines, total } = useMemo(() => priceBreakdown(form), [form]);
  const specialists = specialistPackage(form.numberOfPlayers);
  const startTime = `${form.startTimeHH}:${form.startTimeMM} ${form.startTimeAmpm}`;
  const today = todayIso();

  useEffect(() => {
    if (submitted && thanksRef.current) {
      thanksRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [submitted]);

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'phoneNumber') {
      // Digits only, at most 10.
      if (value === '' || (/^[0-9]+$/.test(value) && value.length <= 10)) set(name, value);
      return;
    }
    set(name, type === 'checkbox' ? checked : value);
  };

  const validate = () => {
    if (!form.parentName.trim()) return 'Please enter the parent’s name.';
    if (!form.childName.trim()) return 'Please enter the birthday child’s name.';
    if (form.phoneNumber.length !== 10) return 'Please enter a valid 10-digit phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Please enter a valid email address.';
    if (!form.childDob) return 'Please enter the birthday child’s date of birth.';
    if (form.childDob > today) return 'Date of birth cannot be in the future.';
    if (!form.partyDate) return 'Please choose a party date.';
    if (form.partyDate < today) return 'Party date cannot be in the past.';
    if (form.customCake === CAKE_YES && !form.cakeOption) return 'Please select a cake type.';
    if (form.adultFoodOption === ADULT_FOOD.ours && ADULT_MENUS.some((m) => !form[m.key])) {
      return 'Please select one item from each adult menu list.';
    }
    if (!policyAgreed) return 'Please agree to the Cancellation & Refund Policy before submitting.';
    return '';
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const ours = form.adultFoodOption === ADULT_FOOD.ours;
    const favors = ADD_ONS.filter((a) => form[a.key]).map((a) => a.label);
    // Same fields as the Shootin' School form, plus `source`.
    const payload = {
      source: BIRTHDAY_SOURCE,
      parent_name: form.parentName,
      parent_phone: form.phoneNumber,
      parent_email: form.email,
      child_name: form.childName,
      child_dob: form.childDob,
      party_date: form.partyDate,
      start_time: startTime,
      player_count: String(form.numberOfPlayers),
      gym_package: form.gymSpace,
      equipment_rental: form.equipmentRental,
      specialists_package: `${specialists.count} Specialists - $${specialists.price}`,
      pizza_package: `$${PIZZA_PER_PLAYER} Per Player`,
      custom_cake: form.customCake,
      cake_option: form.customCake === CAKE_YES ? form.cakeOption : '-',
      adult_count: String(form.numberOfAdults),
      adult_food_option: form.adultFoodOption,
      menu_list_1: ours ? form.adultFoodList1 : '-',
      menu_list_2: ours ? form.adultFoodList2 : '-',
      menu_list_3: ours ? form.adultFoodList3 : '-',
      party_favors: favors.length ? favors : '-',
      total_price: total,
      notes: form.notes || '-',
    };

    setSending(true);
    try {
      // A bot filled the hidden field: show success but send nothing.
      if (!honeypotRef.current?.value) {
        const res = await fetch(BIRTHDAY_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          // 400 (missing answers) and 429 (too many tries) carry a message for the parent.
          const err = new Error(`Birthday request responded ${res.status}`);
          err.userMessage = [400, 429].includes(res.status) ? body.error : '';
          throw err;
        }
      }
      setSubmitted({
        parentName: form.parentName,
        email: form.email,
        childName: form.childName,
        partyDate: form.partyDate,
        startTime,
        players: form.numberOfPlayers,
        total,
      });
      setForm(INITIAL_FORM);
      setPolicyAgreed(false);
    } catch (err) {
      console.error('Birthday party request failed:', err);
      setError(
        err.userMessage ||
          `Something went wrong sending your request. Please try again, or call us at ${CONTACT.phoneDisplay}.`
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHero image={img('MG_1451_Edited.jpg')} eyebrow="Party at JumpShotz" title="Birthday Parties">
        <p className="bp-hero__lead">
          A full gym, coach-run games and pizza for the whole team. Build your party below and see the estimate as you
          go.
        </p>
      </PageHero>

      <section className="section section--tint bp-video-section" aria-labelledby="bp-video-title">
        <div className="container container--narrow">
          <h2 className="section-title bp-video__title" id="bp-video-title">
            See a JumpShotz party
          </h2>
          <div className="bp-video">
            <iframe
              src="https://www.youtube-nocookie.com/embed/UqSDiboxWdk?rel=0"
              title="BWC Jumpshotz Birthday Parties video"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      <section className="section section--tint bp">
        <div className="container">
          {submitted ? (
            <div className="bp-thanks card" ref={thanksRef} role="status" aria-live="polite">
              <div className="bp-thanks__icon" aria-hidden="true">
                ✓
              </div>
              <h2 className="bp-thanks__title">
                Thank you{submitted.parentName ? `, ${submitted.parentName.split(' ')[0]}` : ''}!
              </h2>
              <p className="bp-thanks__lead">
                We’ve received the birthday party request{submitted.childName ? ` for ${submitted.childName}` : ''}.
                Our team will review it and contact you{submitted.email ? ` at ${submitted.email}` : ''} to confirm the
                date and details.
              </p>
              <dl className="bp-thanks__summary">
                <div>
                  <dt>Requested date</dt>
                  <dd>
                    {new Date(`${submitted.partyDate}T00:00:00`).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
                <div>
                  <dt>Start time</dt>
                  <dd>{submitted.startTime}</dd>
                </div>
                <div>
                  <dt>Players</dt>
                  <dd>{submitted.players}</dd>
                </div>
                <div>
                  <dt>Estimated total</dt>
                  <dd>{money(submitted.total)}</dd>
                </div>
              </dl>
              <p className="bp-hint">
                This is a request, not a confirmed booking. Final price may vary based on actual attendance and options.
              </p>
              <div className="btn-row btn-row--center">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setSubmitted(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Submit another request</span>
                  <ArrowIcon />
                </button>
              </div>
            </div>
          ) : (
            <form className="bp-grid" onSubmit={onSubmit} noValidate>
              <div className="bp-form card">
                <Section step="01" title="You & the birthday child">
                  <div className="bp-row">
                    <Field label="Parent name" required htmlFor="bp-parent" wide>
                      <input
                        id="bp-parent"
                        className="bp-input"
                        name="parentName"
                        value={form.parentName}
                        onChange={onChange}
                        placeholder="Full name"
                        autoComplete="name"
                        required
                      />
                    </Field>
                    <Field label="Phone number" required htmlFor="bp-phone" hint="10 digits, numbers only">
                      <input
                        id="bp-phone"
                        className="bp-input"
                        type="tel"
                        inputMode="numeric"
                        name="phoneNumber"
                        value={form.phoneNumber}
                        onChange={onChange}
                        placeholder="3471234567"
                        autoComplete="tel-national"
                        required
                      />
                    </Field>
                    <Field label="Email address" required htmlFor="bp-email">
                      <input
                        id="bp-email"
                        className="bp-input"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={onChange}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                      />
                    </Field>
                    <Field label="Birthday boy / girl name" required htmlFor="bp-child">
                      <input
                        id="bp-child"
                        className="bp-input"
                        name="childName"
                        value={form.childName}
                        onChange={onChange}
                        placeholder="Full name"
                        required
                      />
                    </Field>
                    <Field label="Child’s date of birth" required htmlFor="bp-dob">
                      <DateSelect
                        id="bp-dob"
                        label="Date of birth"
                        value={form.childDob}
                        years={yearRange(THIS_YEAR, THIS_YEAR - 25)}
                        onChange={(v) => set('childDob', v)}
                      />
                    </Field>
                    <Field label="Party date request" required htmlFor="bp-date">
                      <DateSelect
                        id="bp-date"
                        label="Party date"
                        value={form.partyDate}
                        years={yearRange(THIS_YEAR, THIS_YEAR + 1)}
                        onChange={(v) => set('partyDate', v)}
                      />
                    </Field>
                    <Field label="Preferred start time" required htmlFor="bp-hh">
                      <div className="bp-time">
                        <select id="bp-hh" className="bp-input" name="startTimeHH" value={form.startTimeHH} onChange={onChange} aria-label="Hour">
                          {HOURS.map((h) => (
                            <option key={h}>{h}</option>
                          ))}
                        </select>
                        <select className="bp-input" name="startTimeMM" value={form.startTimeMM} onChange={onChange} aria-label="Minutes">
                          {MINUTES.map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </select>
                        <select className="bp-input" name="startTimeAmpm" value={form.startTimeAmpm} onChange={onChange} aria-label="AM or PM">
                          <option>AM</option>
                          <option>PM</option>
                        </select>
                      </div>
                    </Field>
                  </div>
                </Section>

                <Section step="02" title="Party details">
                  <div className="bp-row">
                    <Field label="How many players will be at the event?" required htmlFor="bp-players">
                      <select id="bp-players" className="bp-input" name="numberOfPlayers" value={form.numberOfPlayers} onChange={onChange}>
                        {PLAYER_COUNTS.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Gym space ($150 per hour)" required htmlFor="bp-gym">
                      <select id="bp-gym" className="bp-input" name="gymSpace" value={form.gymSpace} onChange={onChange}>
                        {GYM_PACKAGES.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.value}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div className="bp-field">
                    <span className="bp-label">
                      Equipment rental ({money(EQUIPMENT_PRICE)})<span className="bp-req"> *</span>
                    </span>
                    <div className="bp-pills" role="radiogroup" aria-label="Equipment rental">
                      {['Yes', 'No'].map((v) => (
                        <label key={v} className={`bp-pill ${form.equipmentRental === v ? 'is-on' : ''}`}>
                          <input type="radio" name="equipmentRental" value={v} checked={form.equipmentRental === v} onChange={onChange} />
                          {v}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="bp-included">
                    <div className="bp-included__item">
                      <strong>
                        {specialists.count} activity specialists · {money(specialists.price)}
                      </strong>
                      <span>Included. Set by the number of players: 2 up to 20, 3 up to 30, 4 above 30.</span>
                    </div>
                    <div className="bp-included__item">
                      <strong>Pizza & drinks · {money(PIZZA_PER_PLAYER)} per player</strong>
                      <span>Included. 2 slices of pizza and a soda or water for each player.</span>
                    </div>
                  </div>
                </Section>

                <Section step="03" title="Cake & adult food">
                  <div className="bp-row">
                    <Field label="Custom basketball birthday cake?" htmlFor="bp-cake">
                      <select id="bp-cake" className="bp-input" name="customCake" value={form.customCake} onChange={onChange}>
                        <option value="No">No</option>
                        <option value={CAKE_YES}>Yes (+$3 per player)</option>
                      </select>
                    </Field>
                    {form.customCake === CAKE_YES ? (
                      <Field label="Cake flavor" required htmlFor="bp-cake-type">
                        <select id="bp-cake-type" className="bp-input" name="cakeOption" value={form.cakeOption} onChange={onChange}>
                          <option value="">Select cake type</option>
                          {CAKE_TYPES.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </Field>
                    ) : (
                      <div className="bp-field bp-field--spacer" aria-hidden="true" />
                    )}
                    <Field label="Number of adults attending" required htmlFor="bp-adults">
                      <select id="bp-adults" className="bp-input" name="numberOfAdults" value={form.numberOfAdults} onChange={onChange}>
                        {ADULT_COUNTS.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Would you like to purchase food for adults?" required htmlFor="bp-adult-food">
                      <select id="bp-adult-food" className="bp-input" name="adultFoodOption" value={form.adultFoodOption} onChange={onChange}>
                        <option value={ADULT_FOOD.none}>No</option>
                        <option value={ADULT_FOOD.ours}>Yes, from our menu (+$18 per adult)</option>
                        <option value={ADULT_FOOD.own}>Yes, we’ll bring our own (+$150 fee)</option>
                      </select>
                    </Field>
                  </div>

                  {form.adultFoodOption === ADULT_FOOD.own && (
                    <p className="bp-note">An outside food vendor fee of $150 will be added to your total.</p>
                  )}

                  {form.adultFoodOption === ADULT_FOOD.ours && (
                    <div className="bp-menus">
                      {ADULT_MENUS.map((menu) => (
                        <div key={menu.key} className="bp-menu" role="radiogroup" aria-label={menu.label}>
                          <span className="bp-label">
                            {menu.label}
                            <span className="bp-req"> *</span>
                          </span>
                          {menu.items.map((item) => (
                            <label key={item} className={`bp-option ${form[menu.key] === item ? 'is-on' : ''}`}>
                              <input type="radio" name={menu.key} value={item} checked={form[menu.key] === item} onChange={onChange} />
                              <span>{item}</span>
                            </label>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                <Section step="04" title="Add-ons">
                  <p className="bp-hint bp-hint--top">Party favors (select all that apply). “Each” is per player.</p>
                  <div className="bp-addons">
                    {ADD_ONS.map((a) => (
                      <label key={a.key} className={`bp-addon ${form[a.key] ? 'is-on' : ''}`}>
                        <input type="checkbox" name={a.key} checked={form[a.key]} onChange={onChange} />
                        <span className="bp-addon__body">
                          <strong>{a.title}</strong>
                          {a.detail && <span>{a.detail}</span>}
                        </span>
                        <span className="bp-addon__price">
                          {money(a.price)}
                          {a.perPlayer ? ' each' : ''}
                        </span>
                      </label>
                    ))}
                  </div>

                  <Field label="Any special notes or requests?" htmlFor="bp-notes">
                    <textarea
                      id="bp-notes"
                      className="bp-input bp-textarea"
                      name="notes"
                      rows={4}
                      value={form.notes}
                      onChange={onChange}
                      placeholder="Anything else we should know?"
                    />
                  </Field>
                </Section>

                {/* Honeypot: hidden from people, filled in by bots. */}
                <input ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="bp-honeypot" />
              </div>

              <aside className="bp-summary">
                <div className="bp-summary__card">
                  <p className="eyebrow">Your estimate</p>
                  <ul className="bp-summary__lines">
                    {lines.map((l) => (
                      <li key={l.label}>
                        <span>{l.label}</span>
                        <span>{money(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="bp-summary__total">
                    <span>Estimated total</span>
                    <strong>{money(total)}</strong>
                  </div>
                  <p className="bp-summary__fine">*Final price may vary based on actual attendance and options.</p>

                  <label className="bp-agree">
                    <input type="checkbox" checked={policyAgreed} onChange={(e) => setPolicyAgreed(e.target.checked)} />
                    <span>
                      I agree to the Cancellation &amp;{' '}
                      <span className="bp-nowrap">
                        Refund Policy<span className="bp-req"> *</span>
                      </span>
                    </span>
                  </label>

                  {error && (
                    <p className="bp-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button type="submit" className="btn btn--lg bp-submit" disabled={sending}>
                    <span>{sending ? 'Sending…' : 'Submit request'}</span>
                    {!sending && <ArrowIcon />}
                  </button>
                  <p className="bp-summary__fine">
                    Questions? Call <a href={CONTACT.phoneHref}>{CONTACT.phoneDisplay}</a>
                  </p>
                </div>
              </aside>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
