const test = require('tape');
const getMuseumAccess = require('../lib/helpers/json-to-html-data/get-museum-access.js');
const museumAccess = require('../fixtures/museum-access.js');

function institution (identifiers, uid) {
  return {
    summary: { title: 'Some institution' },
    identifier: identifiers,
    '@admin': { uid: uid || 'ap0' },
    '@entity': 'reference'
  };
}

function record (inst) {
  return { type: 'documents', attributes: { institution: inst } };
}

const CODES = {
  'GB 69': 'https://www.sciencemuseum.org.uk/researchers/science-museum-library',
  'GB 756': 'https://www.railwaymuseum.org.uk/research-and-archive/plan-research-visit',
  'GB 422': 'https://www.scienceandindustrymuseum.org.uk/researchers/research-and-study',
  'GB 1706': 'https://www.scienceandmediamuseum.org.uk/researchers/access-to-our-collection'
};

test('Each of the four museums matches by institution code', (t) => {
  Object.keys(CODES).forEach((code) => {
    const access = getMuseumAccess(record([institution([
      { type: 'institution code', value: code }
    ])]));
    t.ok(access, `${code} matches`);
    t.equal(access && access.url, CODES[code], `${code} links to the right page`);
  });
  t.end();
});

test('Matches by priref when the institution code is absent', (t) => {
  const access = getMuseumAccess(record([institution([
    { type: 'priref', value: '18' }
  ], 'ap18')]));
  t.equal(access.museum, 'National Railway Museum', 'priref 18 is NRM');
  t.end();
});

test('Matches the NRM institution block as it comes from the index', (t) => {
  const access = getMuseumAccess(record([{
    summary: { title: 'National Railway Museum, York' },
    identifier: [
      { type: 'reference number', value: 'GB/NNAF/C287078', primary: true },
      { type: 'institution code', value: 'GB 756' },
      { type: 'priref', value: '18' },
      { type: 'guid', value: 'ad22dbc0-b20a-4b7b-adb2-d2e186c4fe76' }
    ],
    '@admin': { uid: 'ap18', id: 'agent-18' },
    '@entity': 'reference'
  }]));
  // Expected wording comes from the fixture, so copy edits don't break this.
  const nrm = museumAccess.find((m) => m.priref === '18');
  const [before, after] = nrm.text.split('{link}');
  t.deepEqual(access, {
    museum: 'National Railway Museum',
    url: 'https://www.railwaymuseum.org.uk/research-and-archive/plan-research-visit',
    linkText: nrm.linkText,
    before,
    after
  }, 'returns the panel data with text split around the link');
  t.end();
});

test('Accepts a single institution object as well as an array', (t) => {
  const access = getMuseumAccess(record(institution([
    { type: 'institution code', value: ' GB 69 ' }
  ])));
  t.equal(access && access.museum, 'Science Museum', 'single object with padded code matches');
  t.end();
});

test('No panel for duplicate or unknown institutions', (t) => {
  t.equal(getMuseumAccess(record([institution([
    { type: 'priref', value: '39473' }
  ], 'ap39473')])), null, 'duplicate SIM record (no code, other priref) does not match');
  t.equal(getMuseumAccess(record([institution([
    { type: 'institution code', value: 'GB 1' },
    { type: 'priref', value: '20005' }
  ])])), null, 'unknown code and priref do not match');
  t.end();
});

test('No panel when there is no usable institution', (t) => {
  t.equal(getMuseumAccess({ type: 'documents', attributes: {} }), null, 'no institution');
  t.equal(getMuseumAccess(record([])), null, 'empty institution array');
  t.equal(getMuseumAccess(record([{ summary: { title: 'National Railway Museum, York' } }])), null, 'no identifiers (name alone is not matched)');
  t.equal(getMuseumAccess(record([institution([null, { type: 'guid' }])])), null, 'junk identifiers');
  t.equal(getMuseumAccess(null), null, 'no data');
  t.end();
});

test('Museum access fixture entries are complete', (t) => {
  t.equal(museumAccess.length, 4, 'four museums');
  museumAccess.forEach((m) => {
    ['museum', 'institutionCode', 'priref', 'text', 'linkText', 'url'].forEach((key) => {
      t.ok(typeof m[key] === 'string' && m[key].trim(), `${m.museum} has ${key}`);
    });
    t.ok(/^https:\/\//.test(m.url), `${m.museum} url is https`);
    t.ok(m.text.includes('{link}'), `${m.museum} text has a {link} placeholder`);
  });
  t.end();
});
