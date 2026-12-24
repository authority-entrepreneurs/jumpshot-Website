// Birthday party request form: options, prices and the webhook it posts to.
// Pricing and rules mirror the Shootin' School birthday party form
// (shootin-school/src/Pages/BirthdayPartiesRegistration), so change both together.

// Requests go to our backend, which saves them for the admin panel (JumpShotz
// tab under Birthday Parties) and forwards them to the JumpShotz GHL webhook.
// Set VITE_API_BASE_URL (e.g. in Amplify) to point at another backend.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ;
export const BIRTHDAY_ENDPOINT = `${API_BASE_URL}/customer/jumpshotz/birthday-party-registration/`;

export const BIRTHDAY_SOURCE = 'JumpShotz Website';

export const PLAYER_COUNTS = [20, 25, 30, 35, 40];
export const ADULT_COUNTS = [20, 25, 30, 35, 40];

export const GYM_PACKAGES = [
  { value: '3 Hours - $450', hours: 3, price: 450 },
  { value: '4 Hours - $600', hours: 4, price: 600 },
  { value: '5 Hours - $750', hours: 5, price: 750 },
];

export const EQUIPMENT_PRICE = 75;
export const PIZZA_PER_PLAYER = 7;
export const CAKE_PER_PLAYER = 3;
export const ADULT_FOOD_PER_ADULT = 18;
export const OUTSIDE_VENDOR_FEE = 150;

export const CAKE_YES = 'If yes, add $3 per player.';
export const CAKE_TYPES = ['Vanilla', 'Chocolate', 'Red Velvet'];

export const ADULT_FOOD = {
  none: 'No',
  ours: 'Yes, I would like to utilize the options available from JumpShotz. (add $18 per number of Adults selected)',
  own: 'Yes, however, we will bring our own food (add $150 outside food vendor)',
};

export const ADULT_MENUS = [
  { key: 'adultFoodList1', label: 'List 1', items: ['Chicken Parmesan', 'Chicken Marsala', 'Chicken Francese'] },
  {
    key: 'adultFoodList2',
    label: 'List 2',
    items: ['Pasta with Vodka Sauce', 'Tortellini Alfredo', 'Pasta with Broccoli Rabe and Sausage', 'Pasta with Vegetables'],
  },
  { key: 'adultFoodList3', label: 'List 3', items: ['Sausage and Peppers', 'Eggplant Rollatini', 'Eggplant Parmesan'] },
];

// perPlayer: price is multiplied by the number of players; otherwise a flat fee.
export const ADD_ONS = [
  {
    key: 'goodieBags',
    title: 'JumpShotz Goodie Bag Favor',
    detail: 'Custom JumpShotz water bottle with assorted candies wrapped in cellophane packaging',
    label: 'JumpShotz Goodie Bag Favor - Custom JumpShotz Water bottle with assorted candies wrapped in cellophane packaging - $10 each',
    price: 10,
    perPlayer: true,
  },
  { key: 'tShirts', title: 'JumpShotz T-Shirts', label: 'JumpShotz T-Shirts ($12 each)', price: 12, perPlayer: true },
  {
    key: 'jerseys',
    title: 'Official JumpShotz Mesh Practice Jersey',
    label: 'Official JumpShotz Mesh Practice Jersey ($25 each)',
    price: 25,
    perPlayer: true,
  },
  { key: 'pinata', title: 'Basketball Piñata', label: 'Basketball Pinata ($100)', price: 100, perPlayer: false },
  {
    key: 'rubberBasketballs',
    title: 'JumpShotz Rubber Basketballs',
    label: 'JumpShotz Rubber Basketballs ($15 each)',
    price: 15,
    perPlayer: true,
  },
];

// Activity specialists scale with the head count: up to 20 players, 21-30, over 30.
export function specialistPackage(players) {
  const count = parseInt(players, 10) || 0;
  if (count > 30) return { count: 4, price: 600 };
  if (count > 20) return { count: 3, price: 450 };
  return { count: 2, price: 300 };
}

// The estimate as labelled lines plus the total; the same arithmetic as the Shootin' School form.
export function priceBreakdown(form) {
  const players = parseInt(form.numberOfPlayers, 10) || 0;
  const adults = parseInt(form.numberOfAdults, 10) || 0;
  const lines = [];

  const gym = GYM_PACKAGES.find((g) => g.value === form.gymSpace);
  if (gym) lines.push({ label: `Gym space (${gym.hours} hours)`, amount: gym.price });
  if (form.equipmentRental === 'Yes') lines.push({ label: 'Equipment rental', amount: EQUIPMENT_PRICE });

  const spec = specialistPackage(players);
  lines.push({ label: `${spec.count} activity specialists`, amount: spec.price });
  lines.push({ label: `Pizza & drinks (${players} × $${PIZZA_PER_PLAYER})`, amount: players * PIZZA_PER_PLAYER });

  if (form.customCake === CAKE_YES) {
    lines.push({ label: `Birthday cake (${players} × $${CAKE_PER_PLAYER})`, amount: players * CAKE_PER_PLAYER });
  }
  if (form.adultFoodOption === ADULT_FOOD.ours) {
    lines.push({ label: `Adult food (${adults} × $${ADULT_FOOD_PER_ADULT})`, amount: adults * ADULT_FOOD_PER_ADULT });
  } else if (form.adultFoodOption === ADULT_FOOD.own) {
    lines.push({ label: 'Outside food vendor fee', amount: OUTSIDE_VENDOR_FEE });
  }

  ADD_ONS.forEach((a) => {
    if (!form[a.key]) return;
    lines.push(
      a.perPlayer
        ? { label: `${a.title} (${players} × $${a.price})`, amount: players * a.price }
        : { label: a.title, amount: a.price }
    );
  });

  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
}
