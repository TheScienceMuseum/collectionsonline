'use strict';

const museumAccess = require('../../../fixtures/museum-access');

const LINK_PLACEHOLDER = '{link}';

function getIdentifier (institution, type) {
  if (!Array.isArray(institution.identifier)) return null;
  const match = institution.identifier.find((id) => id && id.type === type);
  return match && match.value != null ? String(match.value).trim() : null;
}

// Returns the ACCESS panel data for an archive record whose institution is
// one of the museums in fixtures/museum-access.js, otherwise null.
module.exports = function getMuseumAccess (data) {
  const institutions = data && data.attributes && data.attributes.institution;
  const institution = [].concat(institutions || [])[0];
  if (!institution || typeof institution !== 'object') return null;

  const code = getIdentifier(institution, 'institution code');
  const priref = getIdentifier(institution, 'priref');
  if (!code && !priref) return null;

  const entry = museumAccess.find((m) =>
    (code && m.institutionCode === code) || (priref && m.priref === priref)
  );
  if (!entry) return null;

  const text = entry.text || '';
  const at = text.indexOf(LINK_PLACEHOLDER);
  // No placeholder: put the link after the sentence.
  const before = at === -1 ? (text ? text.replace(/\s*$/, ' ') : '') : text.slice(0, at);
  const after = at === -1 ? '' : text.slice(at + LINK_PLACEHOLDER.length);

  return {
    museum: entry.museum,
    url: entry.url,
    linkText: entry.linkText,
    before,
    after
  };
};
