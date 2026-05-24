const express = require('express');
const router = express.Router();

const RWANDA_HISTORY = [
  {
    era: 'Pre-Colonial Kingdom',
    period: '11th Century - 1884',
    icon: '👑',
    color: '#f59e0b',
    summary: 'The Kingdom of Rwanda was a highly centralized kingdom established by the Tutsi monarchy. Ruled by a Mwami (king), the kingdom expanded through conquest and alliance. The Abanyiginya clan founded the kingdom, and by the 18th century it had become the dominant state in the region.',
    keyEvents: [
      { year: '1081', title: 'Foundation of the Kingdom', description: 'King Gihanga Ngomijana establishes the Kingdom of Rwanda.' },
      { year: '1700s', title: 'Territorial Expansion', description: 'King Cyilima II Rujugira expands the kingdom through military campaigns.' },
      { year: '1860', title: 'Kigeri IV Rwabugiri', description: 'One of the most powerful kings, he centralized administration and expanded borders.' },
    ]
  },
  {
    era: 'German & Belgian Colonial Rule',
    period: '1884 - 1962',
    icon: '🏛️',
    color: '#3b82f6',
    summary: 'Rwanda became part of German East Africa in 1884, then a Belgian mandate after WWI. Colonial powers enforced ethnic identity cards, exacerbating divisions between Hutu, Tutsi and Twa. Belgian rule favored Tutsi elite initially, then shifted support to Hutu majority before independence.',
    keyEvents: [
      { year: '1884', title: 'Berlin Conference', description: 'Rwanda assigned to German East Africa.' },
      { year: '1916', title: 'Belgian Occupation', description: 'Belgian forces take control during WWI.' },
      { year: '1933', title: 'Ethnic Identity Cards', description: 'Belgians mandate ethnic identification on official documents.' },
      { year: '1959', title: 'Social Revolution', description: 'Hutu uprising against Tutsi monarchy, mass displacements.' },
      { year: '1961', title: 'Republic Declared', description: 'Rwanda becomes a republic, monarchy abolished.' },
    ]
  },
  {
    era: 'Post-Independence',
    period: '1962 - 1990',
    icon: '🇷🇼',
    color: '#22c55e',
    summary: 'Rwanda gained independence from Belgium on July 1, 1962, with Grégoire Kayibanda as president. The First Republic was followed by a coup in 1973 by Juvénal Habyarimana, who established the Second Republic. Periods of relative stability were punctuated by ethnic violence and refugee crises.',
    keyEvents: [
      { year: '1962', title: 'Independence', description: 'Rwanda becomes independent on July 1, with Gregoire Kayibanda as first president.' },
      { year: '1973', title: 'Coup d\'État', description: 'Juvénal Habyarimana seizes power in a bloodless coup.' },
      { year: '1975', title: 'MRND Party', description: 'Habyarimana creates the National Revolutionary Movement for Development.' },
    ]
  },
  {
    era: 'Civil War & Genocide',
    period: '1990 - 1994',
    icon: '🕊️',
    color: '#ef4444',
    summary: 'The Rwandan Patriotic Front (RPF), composed mainly of Tutsi refugees, invaded in 1990, starting the Rwandan Civil War. The Arusha Accords of 1993 aimed at peace but were not fully implemented. The shooting down of President Habyarimana\'s plane on April 6, 1994, triggered the genocide against the Tutsi.',
    keyEvents: [
      { year: '1990', title: 'RPF Invasion', description: 'Rwandan Patriotic Front attacks from Uganda, beginning civil war.' },
      { year: '1993', title: 'Arusha Accords', description: 'Peace agreement signed between Rwandan government and RPF.' },
      { year: '1994-04-06', title: 'Plane Downing', description: 'President Habyarimana\'s plane shot down over Kigali.' },
      { year: '1994-04-07', title: 'Genocide Begins', description: 'Systematic killing of Tutsi begins, lasting 100 days.' },
      { year: '1994-07-04', title: 'RPF Takes Kigali', description: 'RPF captures Kigali, ending genocide. Over 1 million killed.' },
    ]
  },
  {
    era: 'Reconstruction & Reconciliation',
    period: '1994 - 2000',
    icon: '🤝',
    color: '#a855f7',
    summary: 'After the genocide, Rwanda faced the monumental task of rebuilding the nation. The RPF formed a Government of National Unity. The Gacaca courts were established to handle the massive backlog of genocide cases. Rwanda began the journey of healing and reconciliation with the "Ndi Umunyarwanda" (I am Rwandan) identity.',
    keyEvents: [
      { year: '1994-07-19', title: 'Government of National Unity', description: 'New government formed with Pasteur Bizimungu as president, Kagame as VP.' },
      { year: '1996', title: 'Refugee Returns', description: 'Millions of refugees return to Rwanda from neighboring countries.' },
      { year: '2000', title: 'Gacaca Courts', description: 'Traditional community courts established to try genocide suspects.' },
    ]
  },
  {
    era: 'Modern Rwanda — Kagame Era',
    period: '2000 - Present',
    icon: '🚀',
    color: '#06b6d4',
    summary: 'Paul Kagame became President in 2000 and has led Rwanda through remarkable economic growth and development. Known as the "Singapore of Africa", Rwanda has made strides in technology, gender equality (highest female parliamentary representation in the world), healthcare, education, and environmental conservation. The Vision 2020 and Vision 2050 programs drive transformation.',
    keyEvents: [
      { year: '2000', title: 'Kagame Elected President', description: 'Paul Kagame becomes President of Rwanda.' },
      { year: '2003', title: 'New Constitution', description: 'Rwandan constitution adopted by referendum with gender parity mandate.' },
      { year: '2008', title: 'Plastic Bag Ban', description: 'Rwanda becomes one of the first countries to ban plastic bags.' },
      { year: '2012', title: 'Vision 2020 Progress', description: 'Rwanda achieves MDG targets in education and health.' },
      { year: '2016', title: 'Kigali Innovation City', description: 'Launch of Africa\'s first innovation city.' },
      { year: '2020', title: 'COVID-19 Response', description: 'Rwanda praised globally for effective pandemic response.' },
      { year: '2024', title: 'Vision 2050', description: 'Rwanda targets upper-middle income status by 2035, high-income by 2050.' },
    ]
  },
];

const RWANDA_KINGS = [
  { name: 'King Gihanga Ngomijana', reign: '1081-1114', note: 'Founder of the Kingdom of Rwanda' },
  { name: 'King Cyilima II Rujugira', reign: '1768-1792', note: 'Expanded the kingdom through military campaigns' },
  { name: 'King Kigeri IV Rwabugiri', reign: '1860-1895', note: 'Centralized administration, modernized the kingdom' },
  { name: 'King Yuhi V Musinga', reign: '1896-1931', note: 'Ruled during German and Belgian colonial periods' },
  { name: 'King Mutara III Rudahigwa', reign: '1931-1959', note: 'Baptized, abolished Ubuhake, promoted education' },
  { name: 'King Kigeri V Ndahindurwa', reign: '1959-1961', note: 'Last king of Rwanda, went into exile' },
];

router.get('/', async (req, res) => {
  res.json({ eras: RWANDA_HISTORY, kings: RWANDA_KINGS });
});

router.get('/eras', async (req, res) => {
  res.json(RWANDA_HISTORY);
});

module.exports = router;
