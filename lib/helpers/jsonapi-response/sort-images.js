const orderBy = require('lodash/orderBy');

/*
* Sort a record's images for its carousel, see #499.
*
* 1. Position ("Order for Collections Online" in iBase), lowest first.
*    Images with no position go last. Staff set this, so nothing below
*    ever moves an image across positions.
* 2. Among images that share a position, when the record's parts are given:
*    images that belong only to this record first, then images also on a
*    part, in part order (nested parts depth-first, each part's images in
*    their own carousel order). iBase holds one position per image and staff
*    often number each part's images from 1, so a whole showing its parts'
*    images can have several images at position 1, one per part.
* 3. Then later in the source list first.
*
* Step 3 keeps the order the site has shown since 2024. It used to read
* `@processed.upload_sort` (newest upload first), but the data has
* `upload_sort` at the top level of each image, so the date was always NaN
* and lodash's comparator reversed each tie instead. Sorting by upload date
* for real would change the lead image on many records, so that is a
* separate decision.
*
* @param {Array} images - multimedia entries (`position.value`)
* @param {Array} [children] - the record's parts, in part order, as built by
*   getChildRecords in lib/jsonapi-response.js (`data.attributes.multimedia`,
*   nested parts in `data.attributes.children`).
*/

module.exports = function sortImages (images, children) {
  if (!Array.isArray(images)) return []; // as lodash orderBy did for undefined
  const partOrder = getPartImageOrder(children);

  const sorted = orderBy(images.map((image, index) => ({ image, index })), [
    ({ image }) => parseInt(image?.position?.value) || 9999,
    ({ image }) => {
      const uid = image?.['@admin']?.uid;
      return partOrder.has(uid) ? partOrder.get(uid) + 1 : 0;
    },
    ({ index }) => index
  ], ['asc', 'asc', 'desc']);

  return sorted.map(({ image }) => image);
};

// Map of media uid -> rank, walking the parts depth-first in part order.
function getPartImageOrder (children) {
  const order = new Map();
  const visit = (parts) => {
    if (!Array.isArray(parts)) return;
    parts.forEach((part) => {
      const record = part?.data?.attributes;
      if (!record) return;
      (record.multimedia || []).forEach((image) => {
        const uid = image?.['@admin']?.uid;
        if (uid && !order.has(uid)) order.set(uid, order.size);
      });
      visit(record.children);
    });
  };
  visit(children);
  return order;
}
