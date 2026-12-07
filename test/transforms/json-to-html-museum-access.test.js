const test = require('tape');
const config = require('../../config');
const buildJSONResponse = require('../../lib/jsonapi-response');
const buildHTMLData = require('../../lib/transforms/json-to-html-data');
const sortRelated = require('../../lib/sort-related-items');

const related = sortRelated([]);

// Minimal archive hit, self-contained so it doesn't depend on the
// gitignored fixtures synced from Elasticsearch.
function archiveHit (institution) {
  const source = {
    '@datatype': { base: 'archive' },
    '@admin': { id: 'archive-110065841', uid: 'aa110065841' },
    summary: { title: 'Test archive record' },
    title: [{ value: 'Test archive record', primary: true }]
  };
  if (institution) source.institution = institution;
  return { _id: 'archive-110065841', _source: source };
}

const NRM = [{
  summary: { title: 'National Railway Museum, York' },
  identifier: [
    { type: 'reference number', value: 'GB/NNAF/C287078', primary: true },
    { type: 'institution code', value: 'GB 756' },
    { type: 'priref', value: '18' },
    { type: 'guid', value: 'ad22dbc0-b20a-4b7b-adb2-d2e186c4fe76' }
  ],
  '@admin': { uid: 'ap18', id: 'agent-18', uuid: '56d0a6af-820c-350c-88a2-1b7c4092e9e2' },
  '@entity': 'reference'
}];

test('Archive record with a known institution gets the ACCESS panel data', (t) => {
  const json = buildJSONResponse(archiveHit(NRM), config, related);
  t.deepEqual(json.data.attributes.institution, NRM, 'institution passes through the JSON API attributes');

  const html = buildHTMLData(json);
  t.equal(html.museumAccess.url, 'https://www.railwaymuseum.org.uk/research-and-archive/plan-research-visit', 'links to the NRM research visit page');
  t.ok(html.museumAccess.linkText, 'has link text');
  t.end();
});

test('Archive record without an institution gets no ACCESS panel', (t) => {
  const html = buildHTMLData(buildJSONResponse(archiveHit(null), config, related));
  t.equal(html.museumAccess, null, 'museumAccess is null');
  t.end();
});
